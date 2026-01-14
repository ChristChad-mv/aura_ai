"""
Get the current authenticated Spotify user's information.
"""

from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_get_current_user(
    tool_context: ToolContext = None,
) -> dict:
    """
    Get the current authenticated Spotify user's information.
    
    This tool retrieves the Spotify user ID, display name, email, and profile information
    for the currently authenticated user. Use this tool whenever you need the user's 
    Spotify ID (e.g., before creating a playlist).
    
    IMPORTANT: ALWAYS call this tool before creating playlists or performing actions
    that require the user's Spotify ID. NEVER ask the user for their Spotify ID.

    Returns:
        dict: Information about the current Spotify user including:
            - id: The Spotify user ID (use this for creating playlists)
            - display_name: The user's display name
            - email: The user's email address
            - external_url: Link to the user's Spotify profile
            - followers: Number of followers
            - images: Profile images (if available)
            - product: Subscription level (free, premium, etc.)
    """
    try:
        # Get Spotify service
        scopes = ["user-read-private", "user-read-email"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Call Spotipy current_user method
        user_data = service.current_user()
        
        return {
            "status": "success",
            "user": {
                "id": user_data.get("id"),
                "display_name": user_data.get("display_name"),
                "email": user_data.get("email"),
                "external_url": user_data.get("external_urls", {}).get("spotify"),
                "followers": user_data.get("followers", {}).get("total", 0),
                "images": user_data.get("images", []),
                "product": user_data.get("product", "unknown"),
                "country": user_data.get("country"),
            },
            "message": f"Retrieved Spotify user information for {user_data.get('display_name', 'user')}"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to retrieve Spotify user information: {str(e)}",
        }
