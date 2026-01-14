from fastapi import APIRouter, HTTPException, Depends, Query, Request, Response
from fastapi.responses import RedirectResponse
from typing import Optional
import httpx, json, logging
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.config import settings
from ....db.supabase_client import get_current_user, create_supabase_client
from ....db.database_service import get_db_session
from ....schemas.oauth import OAuthCallback

router = APIRouter()
logger = logging.getLogger(__name__)

async def exchange_code_for_tokens(service: str, code: str, redirect_uri: str, db: AsyncSession):
    """Échange le code d'autorisation contre des tokens d'accès"""
    
    # Utiliser SQLAlchemy au lieu de Supabase pour récupérer les informations du service
    query = text("""
        SELECT * FROM services WHERE id = :service_id
    """)
    result = await db.execute(query, {"service_id": service})
    service_data = result.mappings().first()
    
    # Vérifier si la réponse contient des données
    if not service_data:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # Construire la requête pour échanger le code
    token_url = service_data['token_url']
    
    # Déterminer les identifiants OAuth à utiliser
    # Pour les services Google (gmail, google_calendar, google_drive), utiliser les mêmes identifiants
    # ✅ SÉCURITÉ : Toujours utiliser les variables d'environnement
    if service in ["gmail", "google_calendar", "google_drive"]:
        # Tous les services Google utilisent les mêmes credentials OAuth
        client_id = settings.OAUTH_CLIENT_ID_GOOGLE
        client_secret = settings.OAUTH_CLIENT_SECRET_GOOGLE
    else:
        # Pour les autres services, utiliser le format dynamique
        try:
            client_id = getattr(settings, f"OAUTH_CLIENT_ID_{service.upper()}")
            client_secret = getattr(settings, f"OAUTH_CLIENT_SECRET_{service.upper()}")
        except AttributeError:
            raise HTTPException(
                status_code=500,
                detail=f"OAuth credentials not configured for service: {service}"
            )
    
    # Vérifier que les credentials sont bien configurés
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=500,
            detail=f"OAuth credentials missing for service: {service}. Please check environment variables."
        )

    data = {
        "client_id": client_id,
        "client_secret": client_secret,
        "code": code,
        "redirect_uri": redirect_uri,
        "grant_type": "authorization_code"
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(token_url, data=data)
        if response.status_code != 200:
            raise HTTPException(
                status_code=400,
                detail=f"Token exchange failed: {response.text}"
            )
        
        tokens = response.json()
        return tokens

# Version simplifiée de l'endpoint OAuth qui utilise le paramètre state pour stocker l'ID utilisateur
@router.get("/callback/{service}")
async def oauth_callback_get(
    service: str,
    code: str = Query(...),
    state: Optional[str] = Query(None),
    scope: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db_session)
):
    """Endpoint GET pour gérer le callback OAuth avec l'ID utilisateur dans le paramètre state"""
    try:
        # Décoder l'ID utilisateur depuis le paramètre state
        user_id = None
        if state:
            try:
                # Essayer de décoder le state comme JSON
                state_data = json.loads(state)
                user_id = state_data.get('user_id')
            except json.JSONDecodeError:
                # Si ce n'est pas du JSON valide, utiliser le state directement comme user_id
                user_id = state

        if not user_id:
            raise HTTPException(status_code=401, detail="User ID not provided in state parameter")

        # Utiliser SQLAlchemy au lieu de Supabase pour vérifier si l'utilisateur existe
        query = text("""
            SELECT id FROM users WHERE id = :user_id
        """)
        result = await db.execute(query, {"user_id": user_id})
        user_data = result.mappings().first()
        
        if not user_data:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Créer un objet utilisateur simplifié avec juste l'ID
        user_to_use = type('User', (), {'id': user_id})
        
        # Construire le redirect_uri - Spotify nécessite 127.0.0.1 au lieu de localhost
        if service == "spotify":
            base_url = settings.API_BASE_URL.replace("localhost", "127.0.0.1")
            redirect_uri = f"{base_url}{settings.API_V1_STR}/oauth/callback/{service}"
        else:
            redirect_uri = f"{settings.API_BASE_URL}{settings.API_V1_STR}/oauth/callback/{service}"
        
        # Créer un objet OAuthCallback à partir des paramètres de requête
        callback_data = OAuthCallback(
            code=code,
            state=state or "",
            stored_state=state or "",
            redirect_uri=redirect_uri
        )
        
        return await process_oauth_callback(service, callback_data, user_to_use, db)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

async def process_oauth_callback(service: str, callback_data: OAuthCallback, current_user, db: AsyncSession):
    """Fonction commune pour traiter les callbacks OAuth"""
    from fastapi.responses import RedirectResponse
    
    try:
        # Vérifier l'état pour la sécurité seulement si le state est présent
        if callback_data.state and callback_data.stored_state:
            if callback_data.stored_state != callback_data.state:
                # Rediriger vers l'erreur au lieu de lever une exception
                frontend_url = settings.FRONTEND_URL or "http://localhost:8080"
                error_url = f"{frontend_url}/auth/error?message=Invalid+state+parameter"
                return RedirectResponse(url=error_url)

        # Échanger le code contre des tokens
        tokens = await exchange_code_for_tokens(
            service,
            callback_data.code,
            callback_data.redirect_uri,
            db
        )

        import datetime

        expires_in_seconds = tokens.get("expires_in")
        token_expires_at = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=expires_in_seconds)

        # Stocker l'intégration dans la base de données en utilisant SQLAlchemy
        # Convertir les champs en format attendu par PostgreSQL
        access_token = tokens["access_token"]
        refresh_token = tokens.get("refresh_token")
        scopes = tokens.get("scope", "").split(" ") if isinstance(tokens.get("scope"), str) else []
        
        # Utiliser upsert avec SQLAlchemy
        upsert_query = text("""
            INSERT INTO integrations 
            (user_id, service_id, access_token, refresh_token, token_expires_at, scopes, is_active, created_at, updated_at)
            VALUES 
            (:user_id, :service_id, :access_token, :refresh_token, :token_expires_at, :scopes, :is_active, NOW(), NOW())
            ON CONFLICT (user_id, service_id) DO UPDATE SET
            access_token = :access_token,
            refresh_token = :refresh_token,
            token_expires_at = :token_expires_at,
            scopes = :scopes,
            is_active = :is_active,
            updated_at = NOW()
            RETURNING id
        """)
        
        result = await db.execute(
            upsert_query, 
            {
                "user_id": current_user.id,
                "service_id": service,
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_expires_at": token_expires_at,
                "scopes": scopes,
                "is_active": True
            }
        )
        
        await db.commit()
        
        # Rediriger vers le frontend avec un message de succès
        # Assumons que le frontend a une route /auth/success pour gérer cela
        frontend_url = settings.FRONTEND_URL or "http://localhost:8080"
        success_url = f"{frontend_url}/auth/success?service={service}"
        
        return RedirectResponse(url=success_url)

    except Exception as e:
        await db.rollback()
        # En cas d'erreur, rediriger vers une page d'erreur
        frontend_url = settings.FRONTEND_URL or "http://localhost:8080"
        error_url = f"{frontend_url}/auth/error?message={str(e)}"
        
        return RedirectResponse(url=error_url)

async def revoke_google_token(token: str):
  revoke_url = "https://oauth2.googleapis.com/revoke"

  async with httpx.AsyncClient() as client: 
    response = await client.post(
      revoke_url, 
      data={"token": token}, 
      headers={"Content-Type": "application/x-www-form-urlencoded"}
    )

    if response.status_code >= 400:
      # logger.warning(f"Error when revoking token: {response.text}")
      pass

    return True