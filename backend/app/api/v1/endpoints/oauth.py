from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
import httpx
from ....core.config import settings
from ....core.security import get_current_user
from ....db.supabase_client import supabase
from ....schemas.oauth import OAuthCallback

router = APIRouter()

async def exchange_code_for_tokens(service: str, code: str, redirect_uri: str):
    """Échange le code d'autorisation contre des tokens d'accès"""
    
    # Récupérer les informations du service depuis la base de données
    service_data = await supabase.table('services').select('*').eq('id', service).single()
    if not service_data:
        raise HTTPException(status_code=404, detail="Service not found")

    # Construire la requête pour échanger le code
    token_url = service_data['token_url']
    client_id = getattr(settings, f"OAUTH_CLIENT_ID_{service.upper()}")
    client_secret = getattr(settings, f"OAUTH_CLIENT_SECRET_{service.upper()}")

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

@router.post("/oauth/callback/{service}")
async def oauth_callback(
    service: str,
    callback_data: OAuthCallback,
    current_user = Depends(get_current_user)
):
    """Endpoint pour gérer le callback OAuth"""
    try:
        # Vérifier l'état pour la sécurité
        stored_state = callback_data.stored_state
        if stored_state != callback_data.state:
            raise HTTPException(
                status_code=400,
                detail="Invalid state parameter"
            )

        # Échanger le code contre des tokens
        tokens = await exchange_code_for_tokens(
            service,
            callback_data.code,
            callback_data.redirect_uri
        )

        # Stocker l'intégration dans la base de données
        integration_data = {
            "user_id": current_user.id,
            "service_id": service,
            "access_token": tokens["access_token"],
            "refresh_token": tokens.get("refresh_token"),
            "token_expires_at": tokens.get("expires_in"),  # Convertir en timestamp
            "scopes": tokens.get("scope", "").split(" ") if isinstance(tokens.get("scope"), str) else [],
            "is_active": True
        }

        # Insérer ou mettre à jour l'intégration
        result = await supabase.table('integrations').upsert(
            integration_data,
            on_conflict="user_id,service_id"
        ).execute()

        if "error" in result:
            raise HTTPException(
                status_code=500,
                detail="Failed to save integration"
            )

        return {"status": "success"}

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )