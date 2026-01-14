"""
Search for playlists owned or followed by a user on Spotify.
"""

from typing import Optional
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_search_playlists(
    user_id: str,
    limit: int = 20,
    tool_context: ToolContext = None,
) -> dict:
    """
    Search for playlists owned or followed by a user on Spotify.

    Args:
        user_id: The unique identifier of the user whose playlists are to be retrieved
        limit: The maximum number of playlists to return (default is 20, max 50)

    Returns:
        dict: The result containing:
            - playlists: List of playlists with name, description, tracks count, etc.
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
        
        # Format the response for better readability
        formatted_playlists = []
        for playlist in data.get("items", []):
            formatted_playlists.append({
                "name": playlist.get("name"),
                "description": playlist.get("description"),
                "tracks_total": playlist.get("tracks", {}).get("total"),
                "public": playlist.get("public"),
                "collaborative": playlist.get("collaborative"),
                "id": playlist.get("id"),
                "uri": playlist.get("uri"),
                "external_url": playlist.get("external_urls", {}).get("spotify"),
            })
        
        return {
            "status": "success",
            "total_playlists": data.get("total"),
            "limit": data.get("limit"),
            "playlists": formatted_playlists,
            "message": f"Successfully retrieved {len(formatted_playlists)} playlists for user {user_id}"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error searching for playlists: {str(e)}"
        }
