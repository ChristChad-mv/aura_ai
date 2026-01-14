"""
Get user's top tracks from Spotify using Spotipy.
"""

from typing import Optional
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_get_user_top_tracks(
    limit: int = 50,
    time_range: str = "medium_term",
    tool_context: ToolContext = None,
) -> dict:
    """
    Get the user's top tracks from Spotify.

    Args:
        limit: The number of top tracks to retrieve (default is 50, max 50)
        time_range: Time period for top tracks:
                   - "short_term": ~4 weeks
                   - "medium_term": ~6 months (default)
                   - "long_term": several years

    Returns:
        dict: The user's top tracks with track details including:
            - items: List of tracks with name, artist, album, popularity, etc.
            - total: Total number of tracks available
            - limit: Number of tracks returned
    """
    try:
        # Get Spotify service (Spotipy client)
        scopes = ["user-top-read"]
        sp = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not sp:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Use Spotipy method - much simpler!
        results = sp.current_user_top_tracks(limit=min(limit, 50), time_range=time_range)
        
        # Format the response for better readability
        formatted_tracks = []
        for item in results.get("items", []):
            formatted_tracks.append({
                "name": item.get("name"),
                "artist": ", ".join([artist.get("name") for artist in item.get("artists", [])]),
                "album": item.get("album", {}).get("name"),
                "popularity": item.get("popularity"),
                "uri": item.get("uri"),
                "id": item.get("id"),
                "external_url": item.get("external_urls", {}).get("spotify"),
            })
        
        return {
            "status": "success",
            "total_tracks": results.get("total"),
            "limit": results.get("limit"),
            "time_range": time_range,
            "tracks": formatted_tracks[:10] if len(formatted_tracks) > 10 else formatted_tracks,  # Return top 10 for brevity
            "message": f"Successfully retrieved {len(formatted_tracks)} top tracks from {time_range}"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error fetching top tracks: {str(e)}"
        }
