from fastapi import APIRouter

from app.api.v1.endpoints.chat import router as chat_router
from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.auth_flow import router as auth_flow_router
from app.api.v1.endpoints.users import router as users_router
from app.api.v1.endpoints.oauth import router as oauth_router
from app.api.v1.endpoints.integration import router as integration_router

api_router = APIRouter()
api_router.include_router(chat_router, prefix="/chat", tags=["chat"])
api_router.include_router(auth_router, prefix="/auth", tags=["auth"])
api_router.include_router(auth_flow_router, prefix="/auth/flow", tags=["auth"])
api_router.include_router(users_router, prefix="/users", tags=["users"])
api_router.include_router(oauth_router, prefix="/oauth", tags=["oauth"])
api_router.include_router(integration_router, prefix="/integration", tags=["integration"])