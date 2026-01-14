"""
Get user's playlists from Spotify.
"""

from typing import Optional
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_get_user_playlists(
    user_id: str,
    limit: int = 20,
    tool_context: ToolContext = None,
) -> dict:
    """
    Get the user's playlists from Spotify.

    Args:
        user_id: The Spotify user ID for whom to retrieve playlists
        limit: The maximum number of playlists to return (default: 20, max: 50)

    Returns:
        dict: Information about the user's playlists including:
            - playlists: List of playlists with details
            - total: Total number of playlists available
    """
    try:
        # Get Spotify service
        scopes = ["playlist-read-private", "playlist-read-collaborative"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Call Spotipy user_playlists method
        data = service.user_playlists(user_id, limit=min(limit, 50))
        
        # Format the response
        formatted_playlists = []
        for playlist in data.get("items", []):
            formatted_playlists.append({
                "name": playlist.get("name"),
                "id": playlist.get("id"),
                "uri": playlist.get("uri"),
                "description": playlist.get("description"),
                "tracks_total": playlist.get("tracks", {}).get("total"),
                "public": playlist.get("public"),
                "collaborative": playlist.get("collaborative"),
                "external_url": playlist.get("external_urls", {}).get("spotify"),
                "owner": playlist.get("owner", {}).get("display_name"),
            })
        
        return {
            "status": "success",
            "total_playlists": data.get("total"),
            "playlists": formatted_playlists,
            "message": f"Successfully retrieved {len(formatted_playlists)} playlists"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error retrieving playlists: {str(e)}"
        }
