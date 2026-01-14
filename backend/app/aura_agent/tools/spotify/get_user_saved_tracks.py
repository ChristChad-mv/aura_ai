"""
Get user's saved tracks from Spotify.
"""

from typing import Optional
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_get_user_saved_tracks(
    limit: int = 50,
    tool_context: ToolContext = None,
) -> dict:
    """
    Get the user's saved tracks (liked songs) from Spotify.

    Args:
        limit: The number of saved tracks to retrieve (default: 50, max: 50)

    Returns:
        dict: The user's saved tracks including:
            - tracks: List of saved tracks with details
            - total: Total number of saved tracks
    """
    try:
        # Get Spotify service
        scopes = ["user-library-read"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Call Spotipy current_user_saved_tracks method
        data = service.current_user_saved_tracks(limit=min(limit, 50))
        
        # Format the response
        formatted_tracks = []
        for item in data.get("items", []):
            track = item.get("track")
            if track:
                formatted_tracks.append({
                    "name": track.get("name"),
                    "artist": ", ".join([artist.get("name") for artist in track.get("artists", [])]),
                    "album": track.get("album", {}).get("name"),
                    "popularity": track.get("popularity"),
                    "duration_ms": track.get("duration_ms"),
                    "uri": track.get("uri"),
                    "id": track.get("id"),
                    "added_at": item.get("added_at"),
                })
        
        return {
            "status": "success",
            "total_saved_tracks": data.get("total"),
            "tracks": formatted_tracks,
            "message": f"Successfully retrieved {len(formatted_tracks)} saved tracks"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error fetching saved tracks: {str(e)}"
        }
