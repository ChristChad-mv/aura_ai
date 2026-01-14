"""
Search for tracks, artists, albums, or playlists on Spotify.

This tool works for ALL Spotify account types (Free & Premium).
Use this as an alternative to recommendations for Free accounts.
"""

from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_search(
    query: str,
    search_type: str = "track",
    limit: int = 20,
    tool_context: ToolContext = None,
) -> dict:
    """
    Search for music on Spotify.
    
    This is available for ALL account types (Free & Premium) and can be used
    as an alternative to recommendations for creating playlists.
    
    Args:
        query: Search query (e.g., "coding music", "The Weeknd", "chill vibes")
        search_type: Type of search - "track", "artist", "album", or "playlist"
        limit: Maximum number of results (1-50, default 20)
        tool_context: The tool context containing authentication
    
    Returns:
        dict: Search results with tracks/artists/albums/playlists
    
    Examples:
        - spotify_search("lo-fi beats", "track", 10) → Find lo-fi tracks
        - spotify_search("workout", "playlist", 5) → Find workout playlists  
        - spotify_search("Daft Punk", "artist", 1) → Find artist
    """
    try:
        # Validate search_type
        valid_types = ["track", "artist", "album", "playlist"]
        if search_type not in valid_types:
            return {
                "status": "error",
                "message": f"Invalid search_type '{search_type}'. Must be one of: {', '.join(valid_types)}"
            }
        
        # Validate limit
        if not 1 <= limit <= 50:
            return {
                "status": "error",
                "message": "Limit must be between 1 and 50"
            }
        
        # Get Spotify service
        scopes = ["user-read-private"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Call Spotipy search method
        results = service.search(q=query, type=search_type, limit=limit)
        
        # Extract the relevant data based on search type
        key = f"{search_type}s"  # "tracks", "artists", "albums", "playlists"
        items = results.get(key, {}).get("items", [])
        
        # Format response based on type
        if search_type == "track":
            formatted_items = []
            for track in items:
                formatted_items.append({
                    "id": track.get("id"),
                    "name": track.get("name"),
                    "artists": [{"name": a.get("name"), "id": a.get("id")} for a in track.get("artists", [])],
                    "album": {
                        "name": track.get("album", {}).get("name"),
                        "id": track.get("album", {}).get("id")
                    },
                    "uri": track.get("uri"),
                    "duration_ms": track.get("duration_ms"),
                    "explicit": track.get("explicit", False),
                    "preview_url": track.get("preview_url"),
                    "external_url": track.get("external_urls", {}).get("spotify")
                })
        elif search_type == "artist":
            formatted_items = []
            for artist in items:
                formatted_items.append({
                    "id": artist.get("id"),
                    "name": artist.get("name"),
                    "genres": artist.get("genres", []),
                    "popularity": artist.get("popularity"),
                    "uri": artist.get("uri"),
                    "external_url": artist.get("external_urls", {}).get("spotify"),
                    "followers": artist.get("followers", {}).get("total")
                })
        elif search_type == "album":
            formatted_items = []
            for album in items:
                formatted_items.append({
                    "id": album.get("id"),
                    "name": album.get("name"),
                    "artists": [{"name": a.get("name"), "id": a.get("id")} for a in album.get("artists", [])],
                    "release_date": album.get("release_date"),
                    "total_tracks": album.get("total_tracks"),
                    "uri": album.get("uri"),
                    "external_url": album.get("external_urls", {}).get("spotify")
                })
        else:  # playlist
            formatted_items = []
            for playlist in items:
                formatted_items.append({
                    "id": playlist.get("id"),
                    "name": playlist.get("name"),
                    "description": playlist.get("description"),
                    "owner": playlist.get("owner", {}).get("display_name"),
                    "tracks_total": playlist.get("tracks", {}).get("total"),
                    "uri": playlist.get("uri"),
                    "external_url": playlist.get("external_urls", {}).get("spotify"),
                    "public": playlist.get("public")
                })
        
        return {
            "status": "success",
            "search_type": search_type,
            "query": query,
            "total": len(formatted_items),
            "items": formatted_items,
            "message": f"Found {len(formatted_items)} {search_type}(s) for '{query}'"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error searching Spotify: {str(e)}"
        }
