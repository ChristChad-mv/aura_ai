"""
Centralized authentication module for Google Services and Spotify using Google ADK.
"""

import json
from typing import List, Optional, Union
from datetime import datetime, timezone
import spotipy
from spotipy.oauth2 import SpotifyOAuth
import requests
import base64

from google.adk.tools import ToolContext
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build, Resource

from app.core.config import settings
from app.core.logging_config import get_logger

logger = get_logger(__name__)


# ============================================================================
# SPOTIFY CLIENT - Using Spotipy Library with Auto Token Refresh
# ============================================================================

class SpotifyClient:
    """
    Wrapper around Spotipy for Spotify API with automatic token refresh.
    
    This client checks token expiration before each API call and automatically
    refreshes the token if it's expired or about to expire.
    
    Spotipy handles:
    - Automatic token refresh
    - Rate limiting
    - Retry logic
    - Better error handling
    """
    
    def __init__(
        self, 
        access_token: str, 
        refresh_token: str, 
        client_id: str, 
        client_secret: str,
        expires_at: Optional[str] = None,
        tool_context: Optional[ToolContext] = None,
        user_id: Optional[str] = None
    ):
        """
        Initialize Spotify client using Spotipy with auto token refresh.
        
        Args:
            access_token: Current OAuth access token
            refresh_token: OAuth refresh token
            client_id: Spotify OAuth client ID
            client_secret: Spotify OAuth client secret
            expires_at: ISO format datetime string when token expires
            tool_context: ADK ToolContext for updating state
            user_id: User ID for updating token in database
        """
        # Store credentials for token refresh
        self.access_token = access_token
        self.refresh_token = refresh_token
        self.client_id = client_id
        self.client_secret = client_secret
        self.expires_at = expires_at
        self.tool_context = tool_context
        self.user_id = user_id
        
        # Check if token needs refresh on initialization
        if self._token_needs_refresh():
            logger.info("🔄 Token expired or expiring soon, refreshing...")
            self._refresh_token()
        
        # Create Spotipy client with current access token
        self.sp = spotipy.Spotify(auth=self.access_token)
        
        logger.info("✅ Spotipy client initialized with access token")
    
    def _token_needs_refresh(self) -> bool:
        """
        Check if the token is expired or will expire soon (within 5 minutes).
        
        Returns:
            True if token needs refresh, False otherwise
        """
        if not self.expires_at:
            # No expiration info, assume it might be expired
            logger.warning("⚠️ No expiration time available, will attempt refresh")
            return True
        
        try:
            # Parse the expiration datetime
            # Format: '2025-10-18T06:14:21.840635+00:00'
            expires_dt = datetime.fromisoformat(self.expires_at.replace('Z', '+00:00'))
            
            # Get current time in UTC
            now = datetime.now(timezone.utc)
            
            # Add 5 minute buffer - refresh if less than 5 min remaining
            buffer_seconds = 300  # 5 minutes
            time_until_expiry = (expires_dt - now).total_seconds()
            
            if time_until_expiry <= buffer_seconds:
                logger.info(f"⏰ Token expires in {time_until_expiry/60:.1f} minutes, refreshing...")
                return True
            
            logger.debug(f"✅ Token still valid for {time_until_expiry/60:.1f} minutes")
            return False
            
        except Exception as e:
            logger.error(f"❌ Error parsing expiration time: {e}")
            # On error, assume refresh needed
            return True
    
    def _refresh_token(self):
        """
        Refresh the Spotify access token using the refresh token.
        
        Updates:
        - self.access_token
        - self.sp (recreates Spotipy client with new token)
        - tool_context.state (if available)
        - Database (via update callback if user_id available)
        """
        try:
            logger.info("🔄 Refreshing Spotify token...")
            
            # Prepare authentication header (Basic Auth)
            auth_str = f'{self.client_id}:{self.client_secret}'
            auth_bytes = auth_str.encode('ascii')
            auth_base64 = base64.b64encode(auth_bytes).decode('ascii')
            
            # Make token refresh request
            response = requests.post(
                'https://accounts.spotify.com/api/token',
                data={
                    'grant_type': 'refresh_token',
                    'refresh_token': self.refresh_token
                },
                headers={
                    'Authorization': f'Basic {auth_base64}',
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            )
            
            if response.status_code != 200:
                logger.error(f"❌ Token refresh failed: {response.status_code}")
                logger.error(f"Response: {response.text}")
                raise Exception(f"Token refresh failed: {response.text}")
            
            token_data = response.json()
            new_access_token = token_data['access_token']
            expires_in = token_data.get('expires_in', 3600)  # Default 1 hour
            
            # Calculate new expiration time
            new_expires_at = datetime.now(timezone.utc).timestamp() + expires_in
            new_expires_at_iso = datetime.fromtimestamp(new_expires_at, timezone.utc).isoformat()
            
            # Update instance variables
            self.access_token = new_access_token
            self.expires_at = new_expires_at_iso
            
            # Recreate Spotipy client with new token
            self.sp = spotipy.Spotify(auth=new_access_token)
            
            logger.info(f"✅ Token refreshed successfully (expires in {expires_in/60:.1f} min)")
            
            # Update tool_context state if available
            if self.tool_context:
                user_creds = self.tool_context.state.get("user_credentials", {})
                if "spotify" in user_creds:
                    user_creds["spotify"]["access_token"] = new_access_token
                    user_creds["spotify"]["token_expires_at"] = new_expires_at_iso
                    logger.debug("✅ Updated token in tool_context state")
            
            # Update token in database if user_id available
            if self.user_id:
                try:
                    # Import here to avoid circular dependency
                    from app.services.agent_data_service import AgentDataService
                    import asyncio
                    
                    # Create service and update token
                    agent_data_service = AgentDataService()
                    
                    # Run async update in sync context
                    loop = asyncio.get_event_loop()
                    if loop.is_running():
                        # If event loop is running, schedule the update
                        asyncio.create_task(
                            agent_data_service.update_spotify_token(
                                user_id=self.user_id,
                                access_token=new_access_token,
                                expires_at=new_expires_at_iso
                            )
                        )
                    else:
                        # If no loop running, run it synchronously
                        loop.run_until_complete(
                            agent_data_service.update_spotify_token(
                                user_id=self.user_id,
                                access_token=new_access_token,
                                expires_at=new_expires_at_iso
                            )
                        )
                    logger.info("✅ Token updated in database")
                except Exception as db_error:
                    logger.warning(f"⚠️ Could not update token in database: {db_error}")
                    # Don't raise - token refresh succeeded, DB update is optional
            
        except Exception as e:
            logger.error(f"❌ Error refreshing token: {e}")
            raise
    
    def _ensure_valid_token(self):
        """
        Ensure we have a valid token before making API calls.
        Refreshes the token if needed.
        """
        if self._token_needs_refresh():
            self._refresh_token()
    
    # ========================================================================
    # SPOTIFY API METHODS - All check token validity first
    # ========================================================================
    
    def current_user(self):
        """Get current user profile."""
        self._ensure_valid_token()
        return self.sp.me()
    
    def current_user_top_tracks(self, limit=20, time_range='medium_term'):
        """Get user's top tracks."""
        self._ensure_valid_token()
        return self.sp.current_user_top_tracks(limit=limit, time_range=time_range)
    
    def current_user_playlists(self, limit=20):
        """Get user's playlists."""
        self._ensure_valid_token()
        return self.sp.current_user_playlists(limit=limit)
    
    def user_playlists(self, user_id, limit=20):
        """Get specific user's playlists."""
        self._ensure_valid_token()
        return self.sp.user_playlists(user_id, limit=limit)
    
    def user_playlist_create(self, user_id, name, public=True, description=''):
        """Create a new playlist."""
        self._ensure_valid_token()
        return self.sp.user_playlist_create(user_id, name, public=public, description=description)
    
    def playlist_add_items(self, playlist_id, items):
        """Add items to a playlist."""
        self._ensure_valid_token()
        return self.sp.playlist_add_items(playlist_id, items)
    
    def playlist_tracks(self, playlist_id, limit=100):
        """Get tracks from a playlist."""
        self._ensure_valid_token()
        return self.sp.playlist_tracks(playlist_id, limit=limit)
    
    def playlist(self, playlist_id):
        """Get full playlist details."""
        self._ensure_valid_token()
        return self.sp.playlist(playlist_id)
    
    def current_user_saved_tracks(self, limit=20):
        """Get user's saved/liked tracks."""
        self._ensure_valid_token()
        return self.sp.current_user_saved_tracks(limit=limit)
    
    def recommendations(self, seed_tracks=None, seed_artists=None, seed_genres=None, limit=20, **kwargs):
        """Get recommendations based on seeds and audio features."""
        self._ensure_valid_token()
        return self.sp.recommendations(
            seed_tracks=seed_tracks,
            seed_artists=seed_artists,
            seed_genres=seed_genres,
            limit=limit,
            **kwargs
        )
    
    def recommendation_genre_seeds(self):
        """Get available genre seeds for recommendations."""
        self._ensure_valid_token()
        return self.sp.recommendation_genre_seeds()
    
    def search(self, q, limit=10, type='track'):
        """Search for tracks, artists, albums, or playlists."""
        self._ensure_valid_token()
        return self.sp.search(q, limit=limit, type=type)


# ============================================================================
# MAIN AUTHENTICATION FUNCTION - Supports Google Services & Spotify
# ============================================================================

def get_authenticated_service(
    service_name: str,
    service_version: str,
    scopes: List[str],
    tool_context: ToolContext,
) -> Optional[Union[Resource, SpotifyClient]]:
    """
    Handles OAuth 2.0 authentication and returns an authenticated service client.

    This function supports:
    - Google Services (Gmail, Calendar) → Returns googleapiclient.discovery.Resource
    - Spotify API → Returns SpotifyHTTPClient
    
    This function implements a refresh-first strategy, assuming a refresh token
    is available for the user.

    Args:
        service_name: The name of the service (e.g., 'gmail', 'calendar', 'spotify').
        service_version: The version of the service API (e.g., 'v1', 'v3').
        scopes: A list of required OAuth scopes.
        tool_context: The ADK ToolContext, providing access to state.

    Returns:
        - For Google services: An authenticated googleapiclient.discovery.Resource object
        - For Spotify: A SpotifyClient object (wrapper around Spotipy)
        - None on failure
    """
    # Load credentials from session state (populated by before_agent_callback)
    user_credentials = tool_context.state.get("user_credentials", {})
    
    # ========================================================================
    # SPOTIFY AUTHENTICATION - REST API with httpx
    # ========================================================================
    if service_name.lower() == "spotify":
        logger.info("🎵 Authenticating Spotify service...")
        
        # Get Spotify credentials
        spotify_creds = user_credentials.get("spotify", {})
        
        # Extract tokens and expiration
        refresh_token = spotify_creds.get("refresh_token")
        access_token = spotify_creds.get("access_token")
        expires_at = spotify_creds.get("token_expires_at")
        
        # Get user_id from tool_context for potential database updates
        user_id = tool_context.state.get("user_id")
        
        # Get Spotify OAuth credentials from settings
        client_id = settings.OAUTH_CLIENT_ID_SPOTIFY
        client_secret = settings.OAUTH_CLIENT_SECRET_SPOTIFY
        
        if not refresh_token:
            logger.error(f"❌ No refresh token available for Spotify.")
            logger.info(f"   Available services in state: {list(user_credentials.keys())}")
            return None
        
        if not client_id or not client_secret:
            logger.error("❌ Spotify OAuth client credentials not found in settings.")
            logger.info("   Please set OAUTH_CLIENT_ID_SPOTIFY and OAUTH_CLIENT_SECRET_SPOTIFY")
            return None
        
        try:
            # Create and return Spotify client with auto token refresh
            spotify_client = SpotifyClient(
                access_token=access_token,
                refresh_token=refresh_token,
                client_id=client_id,
                client_secret=client_secret,
                expires_at=expires_at,
                tool_context=tool_context,
                user_id=user_id
            )
            logger.info("✅ Spotify client created successfully with auto-refresh")
            return spotify_client
            
        except Exception as e:
            logger.error(f"❌ Error creating Spotify client: {e}")
            return None
    
    # ========================================================================
    # GOOGLE SERVICES AUTHENTICATION - Using googleapiclient
    # ========================================================================
    else:
        logger.info(f"🔐 Authenticating Google service: {service_name}...")
        
        # Determine which service credentials to use based on service_name
        service_key = "gmail" if service_name == "gmail" else "google_calendar"
        service_creds = user_credentials.get(service_key, {})
        
        # Extract tokens
        refresh_token = service_creds.get("refresh_token")
        access_token = service_creds.get("access_token")
        
        # Extract OAuth client credentials (loaded from environment via settings)
        client_id = settings.OAUTH_CLIENT_ID_GOOGLE
        client_secret = settings.OAUTH_CLIENT_SECRET_GOOGLE
        token_uri = settings.GOOGLE_TOKEN_URI

        if not refresh_token:
            logger.error(f"❌ No refresh token available for service '{service_key}'.")
            logger.info(f"   Available services in state: {list(user_credentials.keys())}")
            return None
        
        if not client_id or not client_secret:
            logger.error("❌ OAuth client credentials not found in session state.")
            return None

        try:
            # Create a Credentials object from the available information.
            # We include the current access_token, but will refresh it anyway for safety.
            creds = Credentials(
                token=access_token,
                refresh_token=refresh_token,
                token_uri=token_uri,
                client_id=client_id,
                client_secret=client_secret,
                scopes=scopes,
            )

            # Always refresh the token to get a new, valid access token.
            logger.info("🔄 Refreshing Google token...")
            creds.refresh(Request())
            logger.info("✅ Google token refreshed successfully.")

            # Build and return the authenticated service client.
            service = build(service_name, service_version, credentials=creds)
            return service

        except Exception as e:
            logger.error(f"❌ Error during Google authentication or service build: {e}")
            return None
