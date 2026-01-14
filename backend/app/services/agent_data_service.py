"""
Agent Data Service for Aura AI.

Ce service fournit des méthodes pour récupérer et mettre à jour le contexte de l'utilisateur.
"""

import logging
from typing import Dict, List, Any, Optional
from datetime import datetime
from fastapi import HTTPException

from app.db.supabase_client import create_supabase_client

# Configure logger
logger = logging.getLogger(__name__)

class AgentDataService:
    """
    Service pour récupérer le contexte complet de l'utilisateur en UNE SEULE requête.
    """
    
    def __init__(self):
        """
        Initialise le service.
        """
        self.supabase = create_supabase_client()
    
    async def get_user_complete_context(self, user_id: str) -> Dict[str, Any]:
        """
        Récupère le contexte complet de l'utilisateur en une seule requête :
        - user_info : Informations de base (email, nom, etc.)
        - knowledge_base : Préférences et informations personnelles
        - integrations : Liste complète des intégrations avec détails
        - connected_services : Liste des service_id actifs
        
        Args:
            user_id: L'ID de l'utilisateur
            
        Returns:
            Dictionnaire contenant tout le contexte utilisateur.
            Structure :
            {
                'user_id': str,
                'user_info': {...},
                'knowledge_base': {...} ou None,
                'integrations': [...],
                'connected_services': [...]
            }
            
        Raises:
            HTTPException: En cas d'échec de la récupération
        """
        try:
            response = self.supabase.rpc(
                'get_user_complete_context',
                {'p_user_id': user_id}
            ).execute()
            
            # Vérifier le statut de la réponse
            if hasattr(response, 'status_code') and response.status_code >= 400:
                # logger.error(f"Failed to retrieve user complete context: {response}")
                raise HTTPException(
                    status_code=500, 
                    detail="Failed to retrieve user context"
                )
            
            # Accéder aux données de manière sûre
            context = response.data if hasattr(response, 'data') else response
            
            if not context:
                context = {
                    'user_id': user_id,
                    'user_info': {},
                    'knowledge_base': None,
                    'integrations': []
                }
            
            # Extraire la liste des service_id actifs
            integrations = context.get('integrations', [])
            connected_services = [
                integration.get('service_id')
                for integration in integrations
                if integration.get('is_active', False) and integration.get('service_id')
            ]
            
            # Ajouter connected_services au contexte
            context['connected_services'] = connected_services
            
            return context
            
        except Exception as e:
            # logger.error(f"Error in get_user_complete_context: {str(e)}")
            # Retourner un contexte vide en cas d'erreur
            return {
                'user_id': user_id,
                'user_info': {},
                'knowledge_base': None,
                'integrations': [],
                'connected_services': []
            }
    
    async def update_spotify_token(
        self, 
        user_id: str, 
        access_token: str, 
        expires_at: str,
        refresh_token: Optional[str] = None
    ) -> bool:
        """
        Met à jour le token Spotify dans la base de données.
        
        Args:
            user_id: L'ID de l'utilisateur
            access_token: Nouveau access token
            expires_at: Date d'expiration au format ISO (string)
            refresh_token: Nouveau refresh token (optionnel, seulement si fourni par Spotify)
            
        Returns:
            True si la mise à jour a réussi, False sinon
        """
        try:
            # Prépare les données à mettre à jour
            update_data = {
                'access_token': access_token,
                'token_expires_at': expires_at,
                'updated_at': datetime.utcnow().isoformat()
            }
            
            # Ajoute le refresh_token seulement s'il est fourni
            if refresh_token:
                update_data['refresh_token'] = refresh_token
            
            # Met à jour dans Supabase
            response = self.supabase.table('integrations').update(
                update_data
            ).eq('user_id', user_id).eq('service_id', 'spotify').execute()
            
            if response.data:
                logger.info(f"✅ Spotify token updated for user {user_id[:8]}...")
                return True
            else:
                logger.warning(f"⚠️ No Spotify integration found for user {user_id[:8]}...")
                return False
                
        except Exception as e:
            logger.error(f"❌ Error updating Spotify token: {str(e)}")
            return False

# Create a singleton instance for use across the application
agent_data_service = AgentDataService()