from fastapi import APIRouter, Depends
from app.db.supabase_client import get_current_user
from supabase_auth import User
from typing import Dict, Any

router = APIRouter()

@router.get("/me")
async def read_users_me(
  current_user: User = Depends(get_current_user)
): 
  """
  Endpoint pour récupérer les informations basiques de l'utilisateur connecté.
  """
  return {
    "id": current_user.id,
    "email": current_user.email,
    "aud": current_user.aud
  }