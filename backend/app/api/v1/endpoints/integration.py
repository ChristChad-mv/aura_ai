from fastapi import APIRouter, Path, Depends, HTTPException, Query
from supabase_auth import User
from app.db.supabase_client import create_supabase_client, get_current_user
import httpx
from typing import Optional
import json

router = APIRouter()

@router.delete("/integration/{integration_id}")
async def delete_integration(
  integration_id: str = Path(...),
  state: Optional[str] = Query(None),
):

  user_id = None
  if state:
    try:
      # Essayer de décoder le state comme JSON
      state_data = json.loads(state)
      user_id = state_data.get('user_id')
    except json.JSONDecodeError:
      # Si ce n'est pas du JSON valide, utiliser le state directement comme user_id
      user_id = state

  if not user_id:
    raise HTTPException(status_code=401, detail="User ID not provided in state parameter")

  supabase = create_supabase_client()
  
  # Récupération de l'intégration pour obtenir le refresh_token
  integration_response = await supabase.rpc(
    'get_user_integration', 
    {
      "p_integration_id": integration_id, 
      "p_user_id": user_id
    }
  ).execute()
  
  if not integration_response.data:
    raise HTTPException(
      status_code=404, 
      detail="Integration not found"
    )
  
  # Révocation du token Google si présent
  refresh_token = integration_response.data[0].get('refresh_token')
  if refresh_token:
    await revoke_google_token(refresh_token)

  # Suppression de l'intégration
  delete_response = await supabase.rpc(
    'delete_integration_by_id', 
    {
      "p_integration_id": integration_id
    }
  ).execute()
  
  if delete_response.error or not delete_response.data: 
    raise HTTPException(
      status_code=500, 
      detail="Failed to delete the integration"
    )
  
  return {
    "status": "success", 
    "message": "Integration deleted and access token successfully revoked" 
  }

async def revoke_google_token(token: str):
  revoke_url = "https://oauth2.googleapis.com/revoke"

  async with httpx.AsyncClient() as client: 
    response = await client.post(
      revoke_url, 
      data={"token": token}, 
      headers={"Content-Type": "application/x-www-form-urlencoded"}
    )

    if response.status_code != 200:
      # print(f"Error when revoking {response.text}")
      pass

    return {"message": "Integration disconnected successfully"}