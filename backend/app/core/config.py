from typing import List, Union, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
from pathlib import Path
from dotenv import load_dotenv
import os

# =============================================================================
# ENVIRONMENT LOADING - Load .env file BEFORE defining Settings class
# =============================================================================
# Get the backend root directory (where .env file is located)
BACKEND_ROOT = Path(__file__).parent.parent.parent
env_path = BACKEND_ROOT / ".env"

# Load .env file with override to ensure latest values are used
if env_path.exists():
    load_dotenv(dotenv_path=env_path, override=True)
    print(f"✅ Loaded environment variables from: {env_path}")
else:
    print(f"⚠️  Warning: .env file not found at {env_path}")
    print(f"ℹ️  Using system environment variables only")

class Settings(BaseSettings):
    """
    Application settings.
    
    These settings are loaded from environment variables and the .env file.
    """
    # Basic application settings
    APP_NAME: str = "Aura AI Assistant"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = Field(False, env="DEBUG")
    API_BASE_URL: str = "http://localhost:8000"
    
    # Environment detection
    ENVIRONMENT: str = Field("development", env="ENVIRONMENT")  # development, staging, production
    
    # CORS settings
    BACKEND_CORS_ORIGINS: Union[List[str], str] = Field(
        default=["http://localhost:3000", "http://localhost:5173", "http://localhost:8080"],
        env="BACKEND_CORS_ORIGINS"
    )
    FRONTEND_URL: str = Field("http://localhost:8080", env="FRONTEND_URL")
    
    def parse_cors_origins(self) -> List[str]:
        """Parse CORS origins from string or list"""
        if isinstance(self.BACKEND_CORS_ORIGINS, str):
            # Split by comma and strip whitespace
            return [origin.strip() for origin in self.BACKEND_CORS_ORIGINS.split(",") if origin.strip()]
        return self.BACKEND_CORS_ORIGINS
    
    # Cookie security settings (auto-detected based on environment)
    @property
    def cookie_secure(self) -> bool:
        """Return True if cookies should be secure (HTTPS only)"""
        return self.ENVIRONMENT == "production"
    
    @property
    def cookie_samesite(self) -> str:
        """Return appropriate SameSite setting based on environment"""
        return "none" if self.ENVIRONMENT == "production" else "lax"
    
    # Google Cloud settings
    GCP_PROJECT_ID: str = Field("", env="GCP_PROJECT_ID")
    GCP_LOCATION: str = Field("us-central1", env="GCP_LOCATION")
    GOOGLE_CLOUD_PROJECT: str = Field("", env="GOOGLE_CLOUD_PROJECT")  # Alias pour compatibilité
    GOOGLE_CLOUD_LOCATION: str = Field("us-central1", env="GOOGLE_CLOUD_LOCATION")
    
    REASONING_ENGINE_APP_NAME: str = Field("", env="REASONING_ENGINE_APP_NAME")
    USE_VERTEX_AI: bool = Field(True, env="USE_VERTEX_AI")
    AGENT_NAME: str = Field("aura", env="AGENT_NAME")
    
    # Google Cloud Storage settings (pour la Library)
    GOOGLE_CLOUD_STAGING_BUCKET: str = Field("", env="GOOGLE_CLOUD_STAGING_BUCKET")
    GCS_BUCKET_NAME: str = Field("", env="GOOGLE_CLOUD_STAGING_BUCKET")  # Alias
    GCS_PROJECT_ID: str = Field("", env="GCP_PROJECT_ID")
    GCS_SERVICE_ACCOUNT_EMAIL: str = Field("", env="GCS_SERVICE_ACCOUNT_EMAIL")
    
    # Service Account - Gestion locale vs production
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = Field(None, env="GOOGLE_APPLICATION_CREDENTIALS")
    GOOGLE_SERVICE_ACCOUNT_KEY_BASE64: Optional[str] = Field(None, env="GOOGLE_SERVICE_ACCOUNT_KEY_BASE64")
    
    # Supabase settings
    SUPABASE_URL: str = Field("", env="SUPABASE_URL")
    SUPABASE_KEY: str = Field("", env="SUPABASE_KEY")

    # OAuth settings - Google Services
    OAUTH_CLIENT_ID_GOOGLE: str = Field("", env="OAUTH_CLIENT_ID_GOOGLE")
    OAUTH_CLIENT_SECRET_GOOGLE: str = Field("", env="OAUTH_CLIENT_SECRET_GOOGLE")

    GOOGLE_TOKEN_URI: str = Field("https://oauth2.googleapis.com/token", env="GOOGLE_TOKEN_URI")
    
    # OAuth settings - Spotify
    OAUTH_CLIENT_ID_SPOTIFY: Optional[str] = Field(None, env="OAUTH_CLIENT_ID_SPOTIFY")
    OAUTH_CLIENT_SECRET_SPOTIFY: Optional[str] = Field(None, env="OAUTH_CLIENT_SECRET_SPOTIFY")
    SPOTIFY_TOKEN_URI: str = Field("https://accounts.spotify.com/api/token", env="SPOTIFY_TOKEN_URI")
    
    # Service integration settings
    SERVICE_VALIDATION_ENABLED: bool = Field(True, env="SERVICE_VALIDATION_ENABLED")
    SERVICE_VALIDATION_CACHE_TTL: int = Field(300, env="SERVICE_VALIDATION_CACHE_TTL")  # 5 minutes in seconds
    
    # Redis settings (pour rate limiting et caching)
    REDIS_HOST: str = Field("localhost", env="REDIS_HOST")
    REDIS_PORT: int = Field(6379, env="REDIS_PORT")
    REDIS_DB: int = Field(0, env="REDIS_DB")
    REDIS_PASSWORD: Optional[str] = Field(None, env="REDIS_PASSWORD")
    REDIS_ENABLED: bool = Field(True, env="REDIS_ENABLED")  # Permet de désactiver Redis en dev/test
    
    # Google AI settings
    GOOGLE_API_KEY: Optional[str] = Field(None, env="GOOGLE_API_KEY")
    GOOGLE_GENAI_USE_VERTEXAI: bool = Field(False, env="GOOGLE_GENAI_USE_VERTEXAI")
    
    # Gmail/Calendar tools settings
    # NOTE: These tools require Desktop OAuth credentials (credentials.json) which are not available in production
    # Set to false in production until migrated to Web App OAuth flow with database token storage
    GMAIL_CALENDAR_ENABLED: bool = Field(False, env="GMAIL_CALENDAR_ENABLED")
    
    # Database URL (direct PostgreSQL si besoin)
    DATABASE_URL: Optional[str] = Field(None, env="DATABASE_URL")
    
    # Agent Engine endpoints (pour production)
    AGENT_ENGINE_ENDPOINT: Optional[str] = Field(None, env="AGENT_ENGINE_ENDPOINT")

    # Vertex AI RAG settings
    EMBEDDING_MODEL: str = Field("publishers/google/models/text-embedding-005", env="EMBEDDING_MODEL")
    MODEL_ID: str = Field("gemini-2.0-flash-exp", env="MODEL_ID")
    
    # =============================================================================
    # HELPER PROPERTIES - Path resolution and convenience methods
    # =============================================================================
    
    @property
    def backend_root(self) -> Path:
        """Get the backend root directory"""
        return BACKEND_ROOT
    
    @property
    def credentials_json_path(self) -> Path:
        """
        Get the path to credentials.json for Gmail/Calendar OAuth.
        This is the Desktop OAuth credentials file used for Gmail/Calendar tools.
        Located in the aura_ai_agent folder at project root.
        """
        # credentials.json is in /aura_ai_agent/ at project root, not in backend/
        return self.backend_root.parent / "aura_ai_agent" / "credentials.json"
    
    @property
    def service_account_path(self) -> Optional[Path]:
        """
        Get the path to service-account.json for GCP services.
        Returns None if not configured.
        """
        if self.GOOGLE_APPLICATION_CREDENTIALS:
            path = Path(self.GOOGLE_APPLICATION_CREDENTIALS)
            # If relative path, make it absolute from backend root
            if not path.is_absolute():
                path = self.backend_root / path
            return path if path.exists() else None
        return None
    
    def validate_credentials(self) -> dict:
        """
        Validate all credential files and return status.
        Useful for debugging configuration issues.
        """
        status = {
            "environment": self.ENVIRONMENT,
            "service_account": {
                "configured": bool(self.GOOGLE_APPLICATION_CREDENTIALS or self.GOOGLE_SERVICE_ACCOUNT_KEY_BASE64),
                "file_exists": self.service_account_path.exists() if self.service_account_path else False,
                "path": str(self.service_account_path) if self.service_account_path else None,
            },
            "gmail_calendar_credentials": {
                "enabled": self.GMAIL_CALENDAR_ENABLED,
                "file_exists": self.credentials_json_path.exists(),
                "path": str(self.credentials_json_path),
            },
            "supabase": {
                "configured": bool(self.SUPABASE_URL and self.SUPABASE_KEY),
            },
            "gcp_project": {
                "configured": bool(self.GCP_PROJECT_ID or self.GOOGLE_CLOUD_PROJECT),
                "project_id": self.GCP_PROJECT_ID or self.GOOGLE_CLOUD_PROJECT,
            }
        }
        return status
    
    model_config = SettingsConfigDict(
        case_sensitive=True,
        extra='ignore'
    )


settings = Settings()
