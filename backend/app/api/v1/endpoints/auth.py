from fastapi import APIRouter, HTTPException, Response, Cookie
from typing import Optional
from app.schemas.token import Token, UserLogin, UserSignUp
from app.db.supabase_client import get_supabase_client

router = APIRouter()
supabase = get_supabase_client()

@router.post("/login")
async def login(
    user_credentials: UserLogin,
    response: Response
) -> Token:
    """
    Authenticates a user with email and password.
    
    Args:
        user_credentials: User's login credentials (email and password)
        response: FastAPI response object to set cookies
        
    Returns:
        Token: Access and refresh tokens for the authenticated session
        
    Raises:
        HTTPException: If authentication fails
    """
    try:
        # Authenticate with Supabase
        auth_response = supabase.auth.sign_in_with_password({
            "email": user_credentials.email,
            "password": user_credentials.password
        })

        if "error" in auth_response:
            raise HTTPException(
                status_code=401,
                detail="Invalid credentials"
            )
        
        # Set secure HTTP-only cookie for refresh token
        response.set_cookie(
            key="refresh_token",
            value=auth_response.session.refresh_token,
            httponly=True,
            secure=True,
            samesite="lax",
            max_age=3600 * 24 * 30  # 30 days
        )

        # Return tokens to the client
        return Token(
            access_token=auth_response.session.access_token,
            refresh_token=auth_response.session.refresh_token,
            token_type="bearer"
        )

    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail=str(e)
        )

@router.post("/signup")
async def signup(
    user_data: UserSignUp,
    response: Response
) -> Token:
    """
    Registers a new user and creates their profile.
    
    Args:
        user_data: User registration data (email, password, name)
        response: FastAPI response object to set cookies
        
    Returns:
        Token: Access and refresh tokens for the authenticated session
        
    Raises:
        HTTPException: If registration fails
    """
    try:
        # 1. Create user in Supabase Auth
        auth_response = supabase.auth.sign_up({
            "email": user_data.email,
            "password": user_data.password
        })

        if "error" in auth_response:
            raise HTTPException(
                status_code=400,
                detail=auth_response["error"]["message"]
            )

        user = auth_response.user

        # 2. Create user profile with RPC function
        profile_response = supabase.rpc(
            'upsert_user',
            {
                "p_id": user.id,
                "p_email": user_data.email,
                "p_first_name": user_data.first_name,
                "p_last_name": user_data.last_name,
                "p_phone_number": None,
                "p_display_name": None,
                "p_avatar_url": None,
                "p_preferences": {}
            }
        ).execute()

        if "error" in profile_response:
            # If profile creation fails, delete the created user
            await supabase.auth.admin.delete_user(user.id)
            raise HTTPException(
                status_code=400,
                detail="Failed to create user profile"
            )
        
        # Set secure HTTP-only cookie for refresh token
        response.set_cookie(
            key="refresh_token",
            value=auth_response.session.refresh_token,
            httponly=True,
            secure=True,
            samesite="lax",
            max_age=3600 * 24 * 30  # 30 days
        )

        # Return tokens to the client
        return Token(
            access_token=auth_response.session.access_token,
            refresh_token=auth_response.session.refresh_token,
            token_type="bearer"
        )

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

@router.post("/logout")
async def logout(
    response: Response,
    refresh_token: Optional[str] = Cookie(None)
) -> dict:
    """
    Logs out a user by invalidating their session and clearing cookies.
    
    Args:
        response: FastAPI response object to clear cookies
        refresh_token: The refresh token stored in HTTP-only cookie
        
    Returns:
        dict: Status of the logout operation
        
    Raises:
        HTTPException: If logout fails
    """
    try:
        if refresh_token:
            # Invalidate Supabase session
            await supabase.auth.sign_out()
        
        # Delete refresh_token cookie
        response.delete_cookie(
            key="refresh_token",
            httponly=True,
            secure=True,
            samesite="lax"
        )
        
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )