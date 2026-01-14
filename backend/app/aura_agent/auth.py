"""
Centralized authentication module for Google Services using Google ADK.
"""

import json
from typing import List, Optional

from google.adk.tools import ToolContext
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build, Resource

from app.core.config import settings

def get_authenticated_service(
    service_name: str,
    service_version: str,
    scopes: List[str],
    tool_context: ToolContext,
) -> Optional[Resource]:
    """
    Handles OAuth 2.0 authentication and returns an authenticated Google API service.

    This function implements a refresh-first strategy, assuming a refresh token
    is available for the user.

    Args:
        service_name: The name of the Google service (e.g., 'gmail', 'calendar').
        service_version: The version of the service API (e.g., 'v1', 'v3').
        scopes: A list of required OAuth scopes.
        tool_context: The ADK ToolContext, providing access to state.

    Returns:
        An authenticated googleapiclient.discovery.Resource object, or None on failure.
    """
    # Load credentials from session state (populated by before_agent_callback)
    user_credentials = tool_context.state.get("user_credentials", {})
    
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
        print(f"❌ Error: No refresh token available for service '{service_key}'.")
        print(f"   Available services in state: {list(user_credentials.keys())}")
        # Here you could call tool_context.request_credential() to start the auth flow.
        return None
    
    if not client_id or not client_secret:
        print("❌ Error: OAuth client credentials not found in session state.")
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
        print("🔄 Refreshing token...")
        creds.refresh(Request())
        print("✅ Token refreshed successfully.")

        # Build and return the authenticated service client.
        service = build(service_name, service_version, credentials=creds)
        return service

    except Exception as e:
        print(f"❌ Error during authentication or service build: {e}")
        # In a real scenario, you might want to clear cached credentials
        # and re-trigger the authentication flow.
        return None
