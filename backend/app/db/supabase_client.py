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

from fastapi import Cookie, HTTPException
import jwt

load_dotenv()

# Configure logger
logger = logging.getLogger(__name__)

# Singleton instance of the Supabase client
_supabase_client: Optional[Client] = None

def create_supabase_client(anon: bool = False) -> Client:
    """
    Returns a singleton instance of the Supabase client.
    
    Args:
        anon: Whether to create an anonymous client (non-singleton)
    
    Returns:
        A Supabase client instance.
        
    Raises:
        ValueError: If the required environment variables are not set.
    """
    global _supabase_client
    
    # Return cached client for non-anon requests
    if not anon and _supabase_client is not None:
        return _supabase_client
        
    supabase_url: str = os.getenv("SUPABASE_URL")
    supabase_key: str = os.getenv("SUPABASE_KEY")
    
    if not supabase_url or not supabase_key:
        error_msg = "Missing required environment variables for Supabase: SUPABASE_URL, SUPABASE_KEY"
        logger.error(error_msg)
        raise ValueError(error_msg)
    
    try:
        client = create_client(supabase_url, supabase_key)
        
        # Only store as singleton if not anonymous
        if not anon:
            _supabase_client = client
            logger.info("Supabase client initialized successfully")
            
        return client
    except Exception as e:
        error_msg = f"Failed to initialize Supabase client: {str(e)}"
        logger.error(error_msg)
        raise RuntimeError(error_msg) from e

async def get_current_user(
    access_token: str = Cookie(None)
): 
    """
    Get the current authenticated user from access token cookie.
    
    Args:
        access_token: JWT access token from HTTP-only cookie
        
    Returns:
        User object if token is valid
        
    Raises:
        HTTPException: If token is missing or invalid
    """
    if not access_token: 
        raise HTTPException(status_code=401, detail="Not authorized")
    
    # Get Supabase client properly
    supabase_client = create_supabase_client()
    
    try: 
        # Use correct Supabase API with proper parameter
        response = supabase_client.auth.get_user(jwt=access_token)
        
        if response.user is None:
            raise HTTPException(status_code=401, detail="Invalid token")
            
        return response.user
        
    except Exception as e:
        logger.error(f"Error getting current user: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")