from fastapi import APIRouter, HTTPException, Response, Cookie, Depends
from typing import Optional
import httpx
from urllib.parse import urlencode
from app.core.config import settings
from app.db.supabase_client import get_supabase_client
from app.schemas.token import Token

router = APIRouter()
supabase = get_supabase_client()

FRONTEND_REDIRECT_URL = settings.FRONTEND_URL + "/auth/callback"

@router.get("/authorize/{provider}")
async def oauth_authorize(provider: str):
    """Génère l'URL d'autorisation Supabase pour le provider OAuth spécifié"""
    params = {
        "provider": provider,
        "redirect_to": FRONTEND_REDIRECT_URL,
    }
    url = f"{settings.SUPABASE_URL}/auth/v1/authorize?{urlencode(params)}"
    return {"authorize_url": url}

@router.post("/validate")
async def validate_session(
    response: Response,
    access_token: str,
    refresh_token: Optional[str] = None
) -> Token:
    """Valide le token d'accès avec Supabase et stocke le refresh token dans un cookie"""
    try:
        # Valider le token d'accès avec Supabase
        async with httpx.AsyncClient() as client:
            headers = {
                "Authorization": f"Bearer {access_token}",
                "apikey": settings.SUPABASE_KEY
            }
            r = await client.get(
                f"{settings.SUPABASE_URL}/auth/v1/user",
                headers=headers,
                timeout=10.0
            )

        if r.status_code != 200:
            raise HTTPException(
                status_code=401,
                detail="Invalid access token"
            )

        # Si un refresh token est fourni, le stocker dans un cookie sécurisé
        if refresh_token:
            response.set_cookie(
                key="sb_refresh_token",
                value=refresh_token,
                httponly=True,
                secure=True,
                samesite="lax",
                path="/",
                max_age=3600 * 24 * 30  # 30 jours
            )

        return Token(
            access_token=access_token,
            refresh_token=refresh_token or "",
            token_type="bearer"
        )

    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail=str(e)
        )

@router.post("/refresh")
async def refresh_session(
    response: Response,
    refresh_token: Optional[str] = Cookie(None)
) -> Token:
    """Rafraîchit la session en utilisant le refresh token stocké dans le cookie"""
    if not refresh_token:
        raise HTTPException(
            status_code=401,
            detail="No refresh token provided"
        )

    try:
        async with httpx.AsyncClient() as client:
            headers = {
                "apikey": settings.SUPABASE_KEY,
                "Content-Type": "application/x-www-form-urlencoded"
            }
            data = {
                "grant_type": "refresh_token",
                "refresh_token": refresh_token
            }
            r = await client.post(
                f"{settings.SUPABASE_URL}/auth/v1/token",
                data=data,
                headers=headers,
                timeout=10.0
            )

        if r.status_code != 200:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired refresh token"
            )

        session_data = r.json()
        new_refresh_token = session_data.get("refresh_token")

        if new_refresh_token:
            response.set_cookie(
                key="sb_refresh_token",
                value=new_refresh_token,
                httponly=True,
                secure=True,
                samesite="lax",
                path="/",
                max_age=3600 * 24 * 30
            )

        return Token(
            access_token=session_data["access_token"],
            refresh_token=new_refresh_token or "",
            token_type="bearer"
        )

    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail=str(e)
        )