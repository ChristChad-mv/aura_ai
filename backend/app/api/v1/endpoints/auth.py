import logging
from fastapi import Request, APIRouter, HTTPException, Response, Cookie, Depends
from typing import Optional
from app.schemas.token import Token, UserLogin, UserSignUp
from app.db.supabase_client import create_supabase_client
from app.core.config import settings
from app.core.redis_client import get_redis_client
from app.schemas.oauth import LoginSuccessResponse, SignUpSuccessResponse

router = APIRouter()
logger = logging.getLogger(__name__)

# Rate limiting configuration
MAX_ATTEMPTS = 5
BLOCK_TIME = 5 * 60  # 5 minutes

@router.post("/login")
async def login(
    user_credentials: UserLogin,
    response: Response,
    request: Request
):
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
    # Get Supabase client when needed
    supabase = create_supabase_client()
    
    # Get Redis client (may be None if Redis is disabled)
    redis_client = get_redis_client()

    email = user_credentials.email
    ip = request.client.host

    email_key = f"login_attempts:email:{email}"
    ip_key = f"login_attempts:ip:{ip}"

    # Rate limiting checks (only if Redis is available)
    if redis_client:
        if redis_client.exists(f"{email_key}:blocked"):
            raise HTTPException(
                status_code=429, 
                detail="Too many failed login attempts for this email. Please try again later"
            )

        if redis_client.exists(f"{ip_key}:blocked"):
            raise HTTPException(
                status_code=429, 
                detail="Too many failed login attempts for this IP address. Please try again later"
            )
    else:
        # logger.warning("Redis not available - rate limiting disabled for login")
        pass

    try:
        # Authenticate with Supabase
        auth_response = supabase.auth.sign_in_with_password({
            "email": user_credentials.email,
            "password": user_credentials.password
        })

        if hasattr(auth_response, 'error') and auth_response.error:
            raise HTTPException(
                status_code=401,
                detail="Invalid credentials"
            )
        
        session = auth_response.session
        
        # Reset attempts on success (only if Redis is available)
        if redis_client:
            redis_client.delete(email_key)
            redis_client.delete(ip_key)
        
        # Set secure HTTP-only cookie for access token (environment-aware)
        response.set_cookie(
            key="access_token", 
            value=session.access_token,
            httponly=True, 
            secure=settings.cookie_secure,  # Auto: False in dev, True in prod
            samesite=settings.cookie_samesite,  # Auto: lax in dev, none in prod
            max_age=3600
        )
        
        # Set secure HTTP-only cookie for refresh token (environment-aware)
        response.set_cookie(
            key="refresh_token",
            value=session.refresh_token,
            httponly=True,
            secure=settings.cookie_secure,  # Auto: False in dev, True in prod
            samesite=settings.cookie_samesite,  # Auto: lax in dev, none in prod
            max_age=3600 * 24 * 30  # 30 days
        )

        # Return success response (no tokens in response body for security)
        return LoginSuccessResponse(
            message="Successfully logged in", 
            user_id=session.user.id, 
            email=session.user.email
        )

    except HTTPException as e:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        # Rate limiting on failure (only if Redis is available)
        if redis_client:
            email_attempts = redis_client.incr(email_key)
            ip_attempts = redis_client.incr(ip_key)

            if email_attempts == 1:
                redis_client.expire(email_key, BLOCK_TIME)
            if ip_attempts == 1:
                redis_client.expire(ip_key, BLOCK_TIME)

            if email_attempts >= MAX_ATTEMPTS:
                redis_client.set(f"{email_key}:blocked", 1, ex=BLOCK_TIME)
            if ip_attempts >= MAX_ATTEMPTS:
                redis_client.set(f"{ip_key}:blocked", 1, ex=BLOCK_TIME)
        
        logger.warning(f"Failed login attempt for {email} from {ip}")

        raise HTTPException(
            status_code=401,
            detail="Invalid credentials"
        )

@router.post("/signup")
async def signup(
    user_data: UserSignUp,
    response: Response, 
    request: Request
):
    """
    Registers a new user and creates their profile.
    
    Args:
        user_data: User registration data (email, password, name)
        response: FastAPI response object to set cookies
        
    Returns:
        SignUpSuccessResponse: Success message and status
        
    Raises:
        HTTPException: If registration fails
    """
    # Get Supabase client when needed
    supabase = create_supabase_client()
    
    # Get Redis client (may be None if Redis is disabled)
    redis_client = get_redis_client()
    
    ip = request.client.host
    ip_key = f"signup_attempts:ip:{ip}"

    # Rate limiting check (only if Redis is available)
    if redis_client and redis_client.exists(f"{ip_key}:blocked"):
        raise HTTPException(
            status_code=429, 
            detail="Too many sign up attempts for this IP. Please try again later"
        )

    try:
        # 1. Create user in Supabase Auth
        auth_response = supabase.auth.sign_up({
            "email": user_data.email,
            "password": user_data.password
        })

        if hasattr(auth_response, 'error') and auth_response.error:
            raise HTTPException(
                status_code=400,
                detail=str(auth_response.error)
            )

        user = auth_response.user
        session = auth_response.session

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

        if hasattr(profile_response, 'error') and profile_response.error:
            # If profile creation fails, delete the created user
            supabase.auth.admin.delete_user(user.id)
            raise HTTPException(
                status_code=400,
                detail="Unable to create account"
            )
        
        # Set secure HTTP-only cookies (environment-aware)
        response.set_cookie(
            key="access_token",
            value=session.access_token,
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite,
            max_age=3600
        )

        response.set_cookie(
            key="refresh_token",
            value=session.refresh_token,
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite,
            max_age=3600 * 24 * 30  # 30 days
        )

        # Reset attempts on success (only if Redis is available)
        if redis_client:
            redis_client.delete(ip_key)

        # Return success response (no tokens in response body for security)
        return SignUpSuccessResponse(
            message="Successfully signed up", 
            status=True
        )

    except HTTPException as e:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        # Rate limiting on failure (only if Redis is available)
        if redis_client:
            ip_attempts = redis_client.incr(ip_key)
            if ip_attempts == 1:
                redis_client.expire(ip_key, BLOCK_TIME)
            if ip_attempts >= MAX_ATTEMPTS:
                redis_client.set(f"{ip_key}:blocked", 1, ex=BLOCK_TIME)
        
        logger.warning(f"Failed signup attempt from {ip}: {str(e)}")

        raise HTTPException(
            status_code=400,
            detail=f"Unable to create account: {str(e)}"
        )

@router.post("/logout")
async def logout(
    response: Response,
    access_token: Optional[str] = Cookie(None),
    refresh_token: Optional[str] = Cookie(None)
) -> dict:
    """
    Logs out a user by invalidating their session and clearing cookies.
    
    Args:
        response: FastAPI response object to clear cookies
        access_token: The access token stored in HTTP-only cookie
        refresh_token: The refresh token stored in HTTP-only cookie
        
    Returns:
        dict: Status of the logout operation
        
    Raises:
        HTTPException: If logout fails
    """
    try:
        # Get Supabase client when needed
        supabase = create_supabase_client()
        
        if access_token:
            # Invalidate Supabase session using access token
            try:
                supabase.auth.sign_out()
            except:
                # Ignore errors here, we'll clear cookies anyway
                pass
        
        # Clear both cookies
        response.delete_cookie(
            key="access_token",
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite
        )
        
        response.delete_cookie(
            key="refresh_token",
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite
        )
        
        return {"message": "Successfully logged out", "status": "success"}
        
    except Exception as e:
        # Always clear cookies even if there's an error
        response.delete_cookie(key="access_token")
        response.delete_cookie(key="refresh_token")
        
        return {"message": "Logged out but session invalidation failed", "status": "partial_success"}
