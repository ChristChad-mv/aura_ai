"""
Get track recommendations from Spotify based on various audio features.
"""

from typing import Optional, List
from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


def spotify_get_recommendations(
    seed_tracks: Optional[str] = None,
    seed_artists: Optional[str] = None,
    seed_genres: Optional[str] = None,
    limit: int = 20,
    min_danceability: Optional[float] = None,
    max_danceability: Optional[float] = None,
    min_energy: Optional[float] = None,
    max_energy: Optional[float] = None,
    min_valence: Optional[float] = None,
    max_valence: Optional[float] = None,
    min_tempo: Optional[float] = None,
    max_tempo: Optional[float] = None,
    min_acousticness: Optional[float] = None,
    max_acousticness: Optional[float] = None,
    min_key: Optional[int] = None,
    max_key: Optional[int] = None,
    min_liveness: Optional[float] = None,
    max_liveness: Optional[float] = None,
    min_loudness: Optional[float] = None,
    max_loudness: Optional[float] = None,
    min_speechiness: Optional[float] = None,
    max_speechiness: Optional[float] = None,
    min_instrumentalness: Optional[float] = None,
    max_instrumentalness: Optional[float] = None,
    tool_context: ToolContext = None,
) -> dict:
    """
    Get track recommendations from Spotify based on seeds and audio features.
    
    IMPORTANT: You MUST provide at least ONE of: seed_tracks, seed_artists, or seed_genres
    Total seeds (tracks + artists + genres) must be between 1 and 5.
    
    SEED FORMATS:
    - seed_tracks: Comma-separated track IDs (NOT URIs!)
      Example: "4iV5W9uYEdYUVa79Axb7Rh,1301WleyT98MSxVHPZCA6M"
    - seed_artists: Comma-separated artist IDs
      Example: "4NHQUGzhtTLFvgF5SZesLK"
    - seed_genres: Comma-separated genre names
      Example: "classical,ambient,instrumental,piano"
      
    AVAILABLE GENRES (Spotify valid genres):
    - For focus/coding: "ambient", "classical", "piano", "minimal-techno", "study"
    - For workout: "dance", "hip-hop", "rock", "metal", "pop", "electronic"
    - For relaxation: "acoustic", "jazz", "ambient", "chill", "sleep"
    - For party: "dance", "pop", "disco", "funk", "party"
    
    ⚠️ IMPORTANT LIMITATION:
    - Spotify FREE accounts do NOT have access to recommendations API (returns 404)
    - Genre-only seeds may not work for Free accounts
    - ALWAYS try to use seed_tracks first (from user's top tracks)
    - If 404 error occurs, inform user they need Spotify Premium for this feature
    
    If user doesn't have top tracks or you can't get them, USE GENRES!
    This way you can generate recommendations without needing user's track history.

    Args:
        seed_tracks: (Optional) Comma-separated list of Spotify track IDs
        seed_artists: (Optional) Comma-separated list of Spotify artist IDs  
        seed_genres: (Optional) Comma-separated list of genre names
        limit: Number of recommendations to return (default: 20, max: 100)
        min_danceability: Minimum danceability (0.0 to 1.0)
        max_danceability: Maximum danceability (0.0 to 1.0)
        min_energy: Minimum energy (0.0 to 1.0)
        max_energy: Maximum energy (0.0 to 1.0)
        min_valence: Minimum valence/positivity (0.0 to 1.0)
        max_valence: Maximum valence/positivity (0.0 to 1.0)
        min_tempo: Minimum tempo in BPM
        max_tempo: Maximum tempo in BPM
        min_acousticness: Minimum acousticness (0.0 to 1.0)
        max_acousticness: Maximum acousticness (0.0 to 1.0)
        min_key: Minimum musical key (0 to 11)
        max_key: Maximum musical key (0 to 11)
        min_liveness: Minimum liveness (0.0 to 1.0)
        max_liveness: Maximum liveness (0.0 to 1.0)
        min_loudness: Minimum loudness in dB
        max_loudness: Maximum loudness in dB
        min_speechiness: Minimum speechiness (0.0 to 1.0)
        max_speechiness: Maximum speechiness (0.0 to 1.0)
        min_instrumentalness: Minimum instrumentalness (0.0 to 1.0)
        max_instrumentalness: Maximum instrumentalness (0.0 to 1.0)

    Returns:
        dict: Track recommendations with audio features
    """
    try:
        # Get Spotify service
        scopes = ["user-read-private"]
        service = get_authenticated_service("spotify", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Spotify. Please connect your Spotify account.",
            }

        # Build kwargs for Spotipy recommendations method
        kwargs = {
            "limit": min(limit, 100)
        }
        
        # Add optional audio feature filters
        if min_danceability is not None:
            kwargs["min_danceability"] = min_danceability
        if max_danceability is not None:
            kwargs["max_danceability"] = max_danceability
        if min_energy is not None:
            kwargs["min_energy"] = min_energy
        if max_energy is not None:
            kwargs["max_energy"] = max_energy
        if min_valence is not None:
            kwargs["min_valence"] = min_valence
        if max_valence is not None:
            kwargs["max_valence"] = max_valence
        if min_tempo is not None:
            kwargs["min_tempo"] = min_tempo
        if max_tempo is not None:
            kwargs["max_tempo"] = max_tempo
        if min_acousticness is not None:
            kwargs["min_acousticness"] = min_acousticness
        if max_acousticness is not None:
            kwargs["max_acousticness"] = max_acousticness
        if min_key is not None:
            kwargs["min_key"] = min_key
        if max_key is not None:
            kwargs["max_key"] = max_key
        if min_liveness is not None:
            kwargs["min_liveness"] = min_liveness
        if max_liveness is not None:
            kwargs["max_liveness"] = max_liveness
        if min_loudness is not None:
            kwargs["min_loudness"] = min_loudness
        if max_loudness is not None:
            kwargs["max_loudness"] = max_loudness
        if min_speechiness is not None:
            kwargs["min_speechiness"] = min_speechiness
        if max_speechiness is not None:
            kwargs["max_speechiness"] = max_speechiness
        if min_instrumentalness is not None:
            kwargs["min_instrumentalness"] = min_instrumentalness
        if max_instrumentalness is not None:
            kwargs["max_instrumentalness"] = max_instrumentalness
        
        # Validate that at least one seed is provided
        if not seed_tracks and not seed_artists and not seed_genres:
            return {
                "status": "error",
                "message": "At least one seed (tracks, artists, or genres) must be provided"
            }
        
        # Convert seed strings to lists (if provided)
        seed_track_list = [track.strip() for track in seed_tracks.split(",")] if seed_tracks else None
        seed_artist_list = [artist.strip() for artist in seed_artists.split(",")] if seed_artists else None
        seed_genre_list = [genre.strip() for genre in seed_genres.split(",")] if seed_genres else None
        
        # Call the Spotipy recommendations method
        recommendations = service.recommendations(
            seed_tracks=seed_track_list,
            seed_artists=seed_artist_list,
            seed_genres=seed_genre_list,
            limit=limit,
            **kwargs
        )
        
        tracks = recommendations.get("tracks", [])
        
        return {
            "status": "success",
            "tracks": tracks,
            "total": len(tracks),
            "message": f"Successfully retrieved {len(tracks)} recommendations"
        }

    except Exception as e:
        error_msg = str(e)
        
        # Check if it's a 404 error (likely Free account limitation)
        if "404" in error_msg or "http status: 404" in error_msg:
            return {
                "status": "error",
                "error_code": "PREMIUM_REQUIRED",
                "message": "⚠️ Spotify recommendations require a Premium account. "
                          "Free accounts don't have access to this API endpoint. "
                          "Please upgrade to Spotify Premium to use personalized recommendations, "
                          "or try exploring your existing playlists and liked songs instead!"
            }
        
        return {
            "status": "error",
            "message": f"Error getting recommendations: {error_msg}"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error getting recommendations: {str(e)}"
        }
