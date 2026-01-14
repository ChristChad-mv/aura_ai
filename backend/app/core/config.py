from typing import List, Union, Optional
from pydantic_settings import BaseSettings
from pydantic import Field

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
    BACKEND_CORS_ORIGINS: Union[List[str], str] = ["http://localhost:3000", "http://localhost:5173", "http://localhost:8080"]
    FRONTEND_URL: str = Field("http://localhost:8080", env="FRONTEND_URL")
    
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
    REASONING_ENGINE_APP_NAME: str = Field("", env="REASONING_ENGINE_APP_NAME")
    USE_VERTEX_AI: bool = Field(False, env="USE_VERTEX_AI")
    
    # Google Cloud Storage settings (pour la Library)
    GCS_BUCKET_NAME: str = Field("", env="GOOGLE_CLOUD_STAGING_BUCKET")
    GCS_PROJECT_ID: str = Field("", env="GCP_PROJECT_ID")
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = Field(None, env="GOOGLE_APPLICATION_CREDENTIALS")
    
    # Supabase settings
    SUPABASE_URL: str = Field("", env="SUPABASE_URL")
    SUPABASE_KEY: str = Field("", env="SUPABASE_KEY")

    # OAuth settings - Modifié pour correspondre aux variables dans .env
    OAUTH_CLIENT_ID_GOOGLE: str = Field("", env="CLIENT_ID_GOOGLE")
    OAUTH_CLIENT_SECRET_GOOGLE: str = Field("", env="CLIENT_SECRET_GOOGLE")
    
    # Service integration settings
    SERVICE_VALIDATION_ENABLED: bool = Field(True, env="SERVICE_VALIDATION_ENABLED")
    SERVICE_VALIDATION_CACHE_TTL: int = Field(300, env="SERVICE_VALIDATION_CACHE_TTL")  # 5 minutes in seconds
    
    # Ajout des variables supplémentaires mentionnées dans l'erreur
    GOOGLE_API_KEY: Optional[str] = None
    GOOGLE_GENAI_USE_VERTEXAI: Optional[bool] = None
    GOOGLE_CLOUD_PROJECT: Optional[str] = None
    GOOGLE_CLOUD_LOCATION: Optional[str] = None
    AGENT_NAME: Optional[str] = None
    # GOOGLE_CLOUD_STAGING_BUCKET déjà défini comme GCS_BUCKET_NAME ligne 42
    DATABASE_URL: Optional[str] = None
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"  # Permettre les variables supplémentaires


settings = Settings()
