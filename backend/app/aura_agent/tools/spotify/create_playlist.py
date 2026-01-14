"""
Create a new playlist on Spotify.
"""

from typing import Optional
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_create_playlist(
    name: str,
    description: str = "",
    public: bool = True,
    tool_context: ToolContext = None,
) -> dict:
    """
    Create a new playlist on Spotify.
    
    This tool automatically retrieves the current user's Spotify ID, so you don't need to ask for it.
    Simply provide the playlist name and optional description.

    Args:
        name: The name of the new playlist
        description: Optional description for the playlist
        public: Whether the playlist should be public (default: True)

    Returns:
        dict: Information about the created playlist including:
            - id: The playlist ID
            - name: The playlist name
            - uri: The Spotify URI
            - external_url: The web URL to the playlist
    """
    try:
        # Get Spotify service
        scopes = ["playlist-modify-public", "playlist-modify-private", "user-read-private"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Automatically get the current user's Spotify ID
        try:
            current_user = service.current_user()
            spotify_id = current_user.get("id")
            if not spotify_id:
                return {
                    "status": "error",
                    "message": "Failed to retrieve Spotify user ID from current user.",
                }
        except Exception as e:
            return {
                "status": "error",
                "message": f"Failed to get current Spotify user: {str(e)}",
            }

        # Call Spotipy user_playlist_create method
        data = service.user_playlist_create(
            user_id=spotify_id,
            name=name,
            public=public,
            description=description
        )
        
        return {
            "status": "success",
            "playlist": {
                "id": data.get("id"),
                "name": data.get("name"),
                "description": data.get("description"),
                "uri": data.get("uri"),
                "external_url": data.get("external_urls", {}).get("spotify"),
                "public": data.get("public"),
                "collaborative": data.get("collaborative"),
                "tracks_total": data.get("tracks", {}).get("total", 0),
            },
            "message": f"Successfully created playlist '{name}'"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error creating playlist: {str(e)}"
        }
