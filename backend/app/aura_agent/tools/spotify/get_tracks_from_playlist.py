"""
Get tracks from a specified Spotify playlist.
"""

from typing import Optional
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_get_tracks_from_playlist(
    playlist_id: str,
    limit: int = 50,
    tool_context: ToolContext = None,
) -> dict:
    """
    Get tracks from a specified Spotify playlist.

    Args:
        playlist_id: The ID of the playlist from which to retrieve tracks
        limit: Maximum number of tracks to return (default: 50, max: 100)

    Returns:
        dict: Information about the playlist tracks including:
            - tracks: List of tracks with details
            - total: Total number of tracks in the playlist
            - playlist_info: Basic playlist information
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

        # Call Spotipy playlist_tracks method
        data = service.playlist_tracks(playlist_id, limit=min(limit, 100))
        
        # Format the response
        formatted_tracks = []
        for item in data.get("items", []):
            track = item.get("track")
            if track:
                formatted_tracks.append({
                    "name": track.get("name"),
                    "artist": ", ".join([artist.get("name") for artist in track.get("artists", [])]),
                    "album": track.get("album", {}).get("name"),
                    "duration_ms": track.get("duration_ms"),
                    "uri": track.get("uri"),
                    "id": track.get("id"),
                    "added_at": item.get("added_at"),
                    "added_by": item.get("added_by", {}).get("id"),
                })
        
        return {
            "status": "success",
            "total_tracks": data.get("total"),
            "tracks": formatted_tracks,
            "message": f"Successfully retrieved {len(formatted_tracks)} tracks from playlist"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error getting tracks from playlist: {str(e)}"
        }
