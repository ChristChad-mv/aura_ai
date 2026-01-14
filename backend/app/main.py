from fastapi import FastAPI, HTTPException, Request, Depends, WebSocket, WebSocketDisconnect, Response
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
import asyncio
from fastapi.responses import StreamingResponse
import logging
import httpx

from sqlalchemy.ext.asyncio import AsyncSession
from app.db.database_service import get_db_session
from sqlalchemy import text

from app.api.v1.api import api_router
from app.core.config import settings
from app.core.logging_config import setup_logging, get_logger
from app.core.gcp_credentials import setup_google_credentials, cleanup_temp_credentials
from app.services.adk_service import adk_service

# Setup logging before anything else
setup_logging()

# Get logger for this module
logger = get_logger(__name__)

# Setup Google Cloud credentials (local file or base64 decoded)
setup_google_credentials()

app = FastAPI(
    title=settings.APP_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Cleanup on shutdown
@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup resources on app shutdown"""
    cleanup_temp_credentials()

# Set all CORS enabled origins
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
        max_age=3600,
    )
else:
    # Fallback CORS for development only
    logger.warning("⚠️  BACKEND_CORS_ORIGINS not set. Using default localhost origins for development.")
    logger.warning("⚠️  For production, set BACKEND_CORS_ORIGINS in .env")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:8080", "http://localhost:3000", "http://127.0.0.1:8080"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

# ============================================================================
# EXCEPTION HANDLERS - Gestion globale des erreurs
# ============================================================================

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Handle HTTP exceptions globally"""
    logger.warning(f"HTTP {exc.status_code}: {exc.detail} - Path: {request.url.path}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Handle all uncaught exceptions"""
    logger.error(
        f"Unhandled exception: {type(exc).__name__}: {str(exc)} - "
        f"Path: {request.url.path} - Method: {request.method}",
        exc_info=True
    )
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error" if settings.ENVIRONMENT == "production" else str(exc)
        }
    )

# ============================================================================
# ROUTES
# ============================================================================

@app.get("/")
async def read_root():
    """
    Point d'entrée principal qui retourne les informations sur l'application.
    """

    return {
        "Welcome to": settings.APP_NAME,
        "status": "running",
        "version": "1.0.0"
    }

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    is_audio: bool = False
):
    """
    WebSocket endpoint for real-time AI agent communication.
    
    Located at root level (/ws/) instead of /api/v1/ for simplicity and convention.
    """
    try:
        logger.info(f"WebSocket connection initiated for user: {user_id}, audio: {is_audio}")
        await adk_service.handle_websocket(websocket, user_id, is_audio)
    except Exception as e:
        logger.error(f"WebSocket error for user {user_id}: {str(e)}")

@app.get("/healthcheck")
async def healthcheck(db: AsyncSession = Depends(get_db_session)):
    """
    Health check endpoint for monitoring
    Checks database connectivity and service status
    """
    health_status = {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "checks": {}
    }
    
    try:
        # Test database connectivity
        try:
            result = await db.execute(text("SELECT 1"))
            await db.commit()
            health_status["checks"]["database"] = "connected"
        except Exception as db_error:
            health_status["checks"]["database"] = f"error: {str(db_error)}"
            health_status["status"] = "degraded"
            logger.error(f"Database health check failed: {db_error}")
        
        # Check if critical environment variables are set
        critical_vars = [
            "SUPABASE_URL",
            "SUPABASE_KEY",
            "GCP_PROJECT_ID",
        ]
        
        missing_vars = [var for var in critical_vars if not getattr(settings, var, None)]
        
        if missing_vars:
            health_status["checks"]["config"] = f"missing: {', '.join(missing_vars)}"
            health_status["status"] = "degraded"
        else:
            health_status["checks"]["config"] = "ok"
        
        # ADK Service check (basic)
        try:
            if adk_service:
                health_status["checks"]["adk_service"] = "initialized"
            else:
                health_status["checks"]["adk_service"] = "not_initialized"
        except Exception:
            health_status["checks"]["adk_service"] = "error"
        
        return health_status
        
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return {
            "status": "unhealthy",
            "error": str(e)
        }

# ============================================================================
# PDF PROXY ENDPOINT - Direct under /api/v1/proxy/pdf
# ============================================================================

@app.get("/api/v1/proxy/pdf")
async def proxy_pdf(request: Request):
    """
    Proxy pour les PDF depuis Google Cloud Storage.
    Gère automatiquement les URLs expirées en régénérant une URL signée.
    
    ⚠️ IMPORTANT: Ne pas décoder l'URL pour préserver la signature base64 de GCS
    
    Query params:
        - url: URL signée GCS du PDF à proxifier
    
    Returns:
        Response: Contenu du PDF avec headers appropriés
    """
    import httpx
    from urllib.parse import urlparse, unquote
    from app.services.gcs_service import GCSService
    
    try:
        # Extraire l'URL brute depuis la query string SANS DÉCODAGE
        # FastAPI décode automatiquement, donc on doit récupérer la query string brute
        query_string = str(request.url.query)
        
        # Vérifier que le paramètre url existe
        if not query_string.startswith("url="):
            raise HTTPException(
                status_code=400,
                detail="Paramètre 'url' manquant"
            )
        
        # Récupérer l'URL SANS décoder (garder les %XX intacts pour la signature)
        url_encoded = query_string[4:]
        
        # Décoder UNIQUEMENT pour httpx
        url = unquote(url_encoded)
        
        logger.info(f"📄 PDF Proxy Request: {url[:150]}...")
        
        # Vérifier si c'est une URL Google Cloud Storage
        is_gcs_url = "storage.googleapis.com" in url
        
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            # Essayer de récupérer le PDF
            response = await client.get(url)
            
            logger.info(f"GCS Response Status: {response.status_code}")
            
            # Si l'URL a expiré (403 Forbidden) ou si la signature est invalide (400)
            if (response.status_code in [403, 400]) and is_gcs_url:
                logger.warning(f"URL GCS invalide (status {response.status_code}), tentative de régénération...")
                
                # Extraire le chemin GCS depuis l'URL
                parsed_url = urlparse(url)
                path_parts = parsed_url.path.strip('/').split('/', 1)
                
                if len(path_parts) >= 2:
                    bucket_name = path_parts[0]
                    file_path = path_parts[1]
                    gcs_path = f"gs://{bucket_name}/{file_path}"
                    
                    logger.info(f"Régénération de l'URL pour: {gcs_path}")
                    
                    # Utiliser le service GCS pour régénérer l'URL
                    gcs_service = GCSService()
                    
                    try:
                        new_url = await gcs_service.refresh_signed_url(gcs_path)
                        logger.info(f"Nouvelle URL générée: {new_url[:150]}...")
                        
                        # Réessayer avec la nouvelle URL
                        response = await client.get(new_url)
                        logger.info(f"Nouvelle tentative Status: {response.status_code}")
                        
                    except Exception as refresh_error:
                        logger.error(f"Erreur lors de la régénération de l'URL: {refresh_error}")
                        raise HTTPException(
                            status_code=500,
                            detail=f"Impossible de régénérer l'URL: {str(refresh_error)}"
                        )
            
            # Vérifier si la réponse est valide
            if response.status_code != 200:
                error_body = response.text[:500]
                logger.error(f"Erreur GCS: Status {response.status_code}, Body: {error_body}")
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Erreur lors de la récupération du PDF: {error_body}"
                )
            
            # Vérifier que c'est bien un PDF
            content_type = response.headers.get("content-type", "")
            if "application/pdf" not in content_type.lower():
                logger.warning(f"Content-Type inattendu: {content_type}")
            
            logger.info(f"✅ PDF récupéré avec succès ({len(response.content)} bytes)")
            
            # Retourner le PDF avec les bons headers
            return Response(
                content=response.content,
                media_type="application/pdf",
                headers={
                    "Content-Disposition": "inline",
                    "Cache-Control": "public, max-age=3600",
                    "Access-Control-Allow-Origin": "*",
                }
            )
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Erreur proxy PDF: {type(e).__name__}: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Erreur proxy: {str(e)}"
        )
