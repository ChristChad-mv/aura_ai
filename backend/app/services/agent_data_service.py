"""
Agent Data Service for Aura AI.

Ce service fournit une méthode simple pour récupérer les intégrations de l'utilisateur.
"""

import logging
from typing import Dict, List, Any
from fastapi import HTTPException

from app.db.supabase_client import create_supabase_client

# Configure logger
logger = logging.getLogger(__name__)

class AgentDataService:
    """
    Service minimal pour récupérer les intégrations de l'utilisateur.
    """
    
    def __init__(self):
        """
        Initialise le service.
        """
        self.supabase = create_supabase_client()
    
    async def get_user_integrations(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Récupère toutes les intégrations pour l'utilisateur spécifié.
        
        Args:
            user_id: L'ID de l'utilisateur
            
        Returns:
            Liste des intégrations avec leurs détails (service_id, access_token, refresh_token, is_active, etc.)
            
        Raises:
            HTTPException: En cas d'échec de la récupération
        """
        try:
            # Supabase Python client n'est pas asyncio-compatible 
            # donc on n'utilise pas await ici
            response = self.supabase.rpc(
                'get_user_integrations',
                {'p_user_id': user_id}
            ).execute()
            
            # Vérifier le statut de la réponse plutôt que l'attribut error
            if hasattr(response, 'status_code') and response.status_code >= 400:
                logger.error(f"Failed to retrieve user integrations: {response}")
                raise HTTPException(
                    status_code=500, 
                    detail=f"Failed to retrieve integrations"
                )
            
            # Accéder aux données de manière sûre
            if hasattr(response, 'data'):
                return response.data or []
            else:
                # Si response est directement la liste de résultats
                return response or []
            
        except Exception as e:
            logger.error(f"Error in get_user_integrations: {str(e)}")
            raise HTTPException(
                status_code=500, 
                detail="An error occurred while retrieving integrations"
            )

# Create a singleton instance for use across the application
agent_data_service = AgentDataService()