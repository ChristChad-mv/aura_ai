from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    APP_NAME: str = "Aura AI Backend"
    API_V1_STR: str = "/api/v1"
    
    # CORS Origins
    # Use a comma-separated string in .env or a list here
    BACKEND_CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    # In the future, you can add more settings like:
    # GEMINI_API_KEY: str = Field(..., env="GEMINI_API_KEY")
    # DATABASE_URL: str

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
