"""
Supabase client utility for Aura AI.

This module provides a singleton Supabase client for interacting with the Supabase database.
"""

import os
import logging
from typing import Optional
from dotenv import load_dotenv
from pathlib import Path
from supabase import create_client, Client

# Load environment variables from .env file
env_path = Path(__file__).parents[2] / ".env"
load_dotenv(dotenv_path=env_path)

# Configure logger
logger = logging.getLogger(__name__)

# Singleton instance of the Supabase client
_supabase_client: Optional[Client] = None

def get_supabase_client() -> Client:
    """
    Returns a singleton instance of the Supabase client.
    
    This function initializes the Supabase client if it hasn't been initialized yet,
    or returns the existing instance if it has.
    
    Returns:
        A Supabase client instance.
        
    Raises:
        ValueError: If the required environment variables are not set.
    """
    global _supabase_client
    
    if _supabase_client is not None:
        return _supabase_client
        
    supabase_url: str = os.getenv("SUPABASE_URL")
    supabase_key: str = os.getenv("SUPABASE_KEY")
    
    if not supabase_url or not supabase_key:
        error_msg = "Missing required environment variables for Supabase: SUPABASE_URL, SUPABASE_KEY"
        logger.error(error_msg)
        raise ValueError(error_msg)
    
    try:
        _supabase_client = create_client(supabase_url, supabase_key)
        logger.info("Supabase client initialized successfully")
    except Exception as e:
        error_msg = f"Failed to initialize Supabase client: {str(e)}"
        logger.error(error_msg)
        raise RuntimeError(error_msg) from e
        
    return _supabase_client