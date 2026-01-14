"""
Add songs to a Spotify playlist.
"""

from typing import List
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_add_songs_to_playlist(
    playlist_id: str,
    track_uris: List[str],
    tool_context: ToolContext = None,
) -> dict:
    """
    Add songs to a specified Spotify playlist.

    Args:
        playlist_id: The ID of the playlist to which songs will be added
        track_uris: A list of track URIs to be added to the playlist
                   (e.g., ["spotify:track:4iV5W9uYEdYUVa79Axb7Rh"])

    Returns:
        dict: Information about the operation including:
            - snapshot_id: The new snapshot ID of the playlist
            - tracks_added: Number of tracks added
    """
    try:
        # Get Spotify service
        scopes = ["playlist-modify-public", "playlist-modify-private"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Call Spotipy playlist_add_items method
        data = service.playlist_add_items(playlist_id=playlist_id, items=track_uris)
        
        return {
            "status": "success",
            "snapshot_id": data.get("snapshot_id"),
            "tracks_added": len(track_uris),
            "message": f"Successfully added {len(track_uris)} track(s) to playlist"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error adding songs to playlist: {str(e)}"
        }
