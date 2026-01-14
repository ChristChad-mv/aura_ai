from typing import List, Union, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
from pathlib import Path
from dotenv import load_dotenv

# CRITIQUE: Charger le .env AVANT de définir la classe Settings
env_path = Path(__file__).parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path, override=True)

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
    USE_VERTEX_AI: bool = Field(False, env="USE_VERTEX_AI")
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

    # OAuth settings - Modifié pour correspondre aux variables dans .env  
    OAUTH_CLIENT_ID_GOOGLE: str = Field("", validation_alias="CLIENT_ID_GOOGLE")
    OAUTH_CLIENT_SECRET_GOOGLE: str = Field("", validation_alias="CLIENT_SECRET_GOOGLE")
    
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
    
    model_config = SettingsConfigDict(
        case_sensitive=True,
        extra='ignore'
    )


settings = Settings()
