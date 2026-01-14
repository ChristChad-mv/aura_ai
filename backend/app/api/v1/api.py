from fastapi import APIRouter

from app.api.v1.endpoints.chat import router as chat_router
from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.auth_flow import router as auth_flow_router
from app.api.v1.endpoints.users import router as users_router
from app.api.v1.endpoints.services import router as services_router

api_router = APIRouter()
api_router.include_router(chat_router, prefix="/chat", tags=["chat"])
api_router.include_router(auth_router, prefix="/auth", tags=["auth"])
api_router.include_router(auth_flow_router, prefix="/auth/flow", tags=["auth"])
api_router.include_router(users_router, prefix="/users", tags=["users"])
api_router.include_router(services_router, prefix="/services", tags=["services"])