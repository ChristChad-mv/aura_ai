from fastapi import FastAPI, HTTPException, Request, Depends, WebSocket, WebSocketDisconnect, Response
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
from app.services.adk_service import adk_service
# Configure logger
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.APP_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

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
    # Fallback CORS for development
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:8080", "http://localhost:3000", "http://127.0.0.1:8080"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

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
    await adk_service.handle_websocket(websocket, user_id, is_audio)

@app.get("/healthcheck")
async def healthcheck():
    """
    Health check endpoint for monitoring
    """
    return {"status": "healthy"}

@app.get("/api/v1/proxy/pdf")
async def proxy_pdf(request: Request):
    """
    Proxy pour les PDF depuis Google Cloud Storage
    Gère les URLs expirées en régénérant automatiquement une URL signée
    
    IMPORTANT: Ne pas décoder l'URL pour préserver la signature base64 de GCS
    """
    try:
        import httpx
        from urllib.parse import urlparse, parse_qs
        import re
        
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
        # On enlève juste "url=" au début
        url_encoded = query_string[4:]
        
        # Décoder UNIQUEMENT pour httpx (qui accepte les URLs encodées)
        from urllib.parse import unquote
        url = unquote(url_encoded)
        
        print(f"📥 PDF Proxy Request (decoded): {url[:150]}...")
        
        # Vérifier si c'est une URL Google Cloud Storage
        is_gcs_url = "storage.googleapis.com" in url
        
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            # Essayer de récupérer le PDF
            response = await client.get(url)
            
            print(f"📊 GCS Response Status: {response.status_code}")
            
            # Si l'URL a expiré (403 Forbidden) ou si la signature est invalide (400)
            if (response.status_code in [403, 400]) and is_gcs_url:
                print(f"⚠️ URL GCS invalide (status {response.status_code}), tentative de régénération...")
                
                # Extraire le chemin GCS depuis l'URL
                # Format: https://storage.googleapis.com/bucket_name/path/to/file.pdf?...
                parsed_url = urlparse(url)
                path_parts = parsed_url.path.strip('/').split('/', 1)  # ['bucket_name', 'path/to/file.pdf']
                
                if len(path_parts) >= 2:
                    bucket_name = path_parts[0]
                    file_path = path_parts[1]
                    
                    # Reconstruire le chemin GCS complet
                    gcs_path = f"gs://{bucket_name}/{file_path}"
                    
                    print(f"🔄 Régénération de l'URL pour: {gcs_path}")
                    
                    # Utiliser le service GCS pour régénérer l'URL
                    from app.services.gcs_service import GCSService
                    gcs_service = GCSService()
                    
                    try:
                        new_url = await gcs_service.refresh_signed_url(gcs_path)
                        print(f"✅ Nouvelle URL générée: {new_url[:150]}...")
                        
                        # Réessayer avec la nouvelle URL
                        response = await client.get(new_url)
                        print(f"📊 Nouvelle tentative Status: {response.status_code}")
                        
                    except Exception as refresh_error:
                        print(f"❌ Erreur lors de la régénération de l'URL: {refresh_error}")
                        raise HTTPException(
                            status_code=500,
                            detail=f"Impossible de régénérer l'URL: {str(refresh_error)}"
                        )
            
            # Vérifier si la réponse est valide
            if response.status_code != 200:
                error_body = response.text[:500]
                print(f"❌ Erreur GCS: Status {response.status_code}")
                print(f"❌ Body: {error_body}")
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Erreur lors de la récupération du PDF: {error_body}"
                )
            
            # Vérifier que c'est bien un PDF
            content_type = response.headers.get("content-type", "")
            if "application/pdf" not in content_type.lower():
                print(f"⚠️ Content-Type inattendu: {content_type}")
            
            print(f"✅ PDF récupéré avec succès ({len(response.content)} bytes)")
            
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
        print(f"❌ Erreur proxy PDF: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Erreur proxy: {str(e)}"
        )


"""
1. VertexAiMemoryService
2. Before_agent_cool (pour load, les informations intéressantes par rapport à chaque utilisateur
    - son user_id, 
    - les services auxquels cet utilisateur est connecté, (Cela contient, les refresh token pour les appels authentifié)
    - Faire des tools authentifiés (regarder la vidéo youtube sur les tools et implémenter)
)
3. Nettoyer la codebase (2h) - Harcode variables
4. Deployyyyy
5. Enregistrer la demo pour linkedin

"""