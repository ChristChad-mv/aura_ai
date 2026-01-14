"""
Redis client utility for Aura AI.

Provides a singleton Redis client with proper error handling and optional mode.
"""

import redis
import logging
from typing import Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

# Singleton instance
_redis_client: Optional[redis.Redis] = None


def get_redis_client() -> Optional[redis.Redis]:
    """
    Returns a singleton Redis client instance.
    
    Returns None if Redis is disabled or unavailable (graceful degradation).
    
    Returns:
        redis.Redis | None: Redis client instance or None
    """
    global _redis_client
    
    # Si Redis est désactivé, retourner None
    if not settings.REDIS_ENABLED:
        logger.warning("Redis is disabled in settings")
        return None
    
    # Retourner le client en cache
    if _redis_client is not None:
        return _redis_client
    
    try:
        # Créer le client Redis
        client_params = {
            'host': settings.REDIS_HOST,
            'port': settings.REDIS_PORT,
            'db': settings.REDIS_DB,
            'decode_responses': True,
            'socket_connect_timeout': 2,  # Timeout rapide pour ne pas bloquer
            'socket_timeout': 2,
        }
        
        # Ajouter le password si configuré
        if settings.REDIS_PASSWORD:
            client_params['password'] = settings.REDIS_PASSWORD
        
        _redis_client = redis.Redis(**client_params)
        
        # Test de connexion
        _redis_client.ping()
        
        logger.info(f"✅ Redis connected: {settings.REDIS_HOST}:{settings.REDIS_PORT}")
        return _redis_client
        
    except redis.ConnectionError as e:
        logger.warning(f"⚠️ Redis connection failed: {e}. Rate limiting will be disabled.")
        return None
    except Exception as e:
        logger.error(f"❌ Redis error: {e}")
        return None


def is_redis_available() -> bool:
    """
    Check if Redis is available.
    
    Returns:
        bool: True if Redis is connected and responsive
    """
    client = get_redis_client()
    if client is None:
        return False
    
    try:
        client.ping()
        return True
    except Exception:
        return False
