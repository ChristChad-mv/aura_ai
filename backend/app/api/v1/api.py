from fastapi import APIRouter

from app.api.v1.endpoints.chat import router as chat_router
from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.users import router as users_router
from app.api.v1.endpoints.oauth import router as oauth_router
from app.api.v1.endpoints.integration import router as integration_router
from app.api.v1.endpoints.files import router as files_router
from app.api.v1.endpoints.study import router as study_router

api_router = APIRouter()
api_router.include_router(chat_router, prefix="/chat", tags=["chat"])
api_router.include_router(auth_router, prefix="/auth", tags=["auth"])
api_router.include_router(users_router, prefix="/users", tags=["users"])
api_router.include_router(oauth_router, prefix="/oauth", tags=["oauth"])
api_router.include_router(integration_router, prefix="/integration", tags=["integration"])
api_router.include_router(files_router, tags=["library"])  # Pas de prefix car déjà défini dans files.py
api_router.include_router(study_router, prefix="/study", tags=["study"])