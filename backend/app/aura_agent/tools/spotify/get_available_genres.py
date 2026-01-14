"""
Get available Spotify genres for recommendations.

IMPORTANT: Spotify's available-genre-seeds endpoint requires user authentication
and may return 404 errors. This tool includes a hardcoded fallback list of
Spotify's documented genres (126 total as of 2024).

Common genres by context:
- Focus/Study: acoustic, ambient, classical, piano, minimal-techno, study, chill
- Workout: dance, hip-hop, rock, electronic, pop, edm, work-out
- Relaxation: acoustic, jazz, ambient, chill, sleep, rainy-day
- Party: dance, pop, disco, funk, party, club, house
"""

from google.adk.tools import ToolContext
from ...auth import get_authenticated_service


# Hardcoded fallback: Spotify's documented genres (as of 2024)
KNOWN_SPOTIFY_GENRES = [
    "acoustic", "afrobeat", "alt-rock", "alternative", "ambient", "anime",
    "black-metal", "bluegrass", "blues", "bossanova", "brazil", "breakbeat",
    "british", "cantopop", "chicago-house", "children", "chill", "classical",
    "club", "comedy", "country", "dance", "dancehall", "death-metal", "deep-house",
    "detroit-techno", "disco", "disney", "drum-and-bass", "dub", "dubstep", "edm",
    "electro", "electronic", "emo", "folk", "forro", "french", "funk", "garage",
    "german", "gospel", "goth", "grindcore", "groove", "grunge", "guitar", "happy",
    "hard-rock", "hardcore", "hardstyle", "heavy-metal", "hip-hop", "holidays",
    "honky-tonk", "house", "idm", "indian", "indie", "indie-pop", "industrial",
    "iranian", "j-dance", "j-idol", "j-pop", "j-rock", "jazz", "k-pop", "kids",
    "latin", "latino", "malay", "mandopop", "metal", "metal-misc", "metalcore",
    "minimal-techno", "movies", "mpb", "new-age", "new-release", "opera", "pagode",
    "party", "philippines-opm", "piano", "pop", "pop-film", "post-dubstep",
    "power-pop", "progressive-house", "psych-rock", "punk", "punk-rock", "r-n-b",
    "rainy-day", "reggae", "reggaeton", "road-trip", "rock", "rock-n-roll",
    "rockabilly", "romance", "sad", "salsa", "samba", "sertanejo", "show-tunes",
    "singer-songwriter", "ska", "sleep", "songwriter", "soul", "soundtracks",
    "spanish", "study", "summer", "swedish", "synth-pop", "tango", "techno",
    "trance", "trip-hop", "turkish", "work-out", "world-music"
]


def spotify_get_available_genres(
    tool_context: ToolContext = None,
) -> dict:
    """
    Get the list of available genre seeds for Spotify recommendations.
    
    This is useful to know which genres are valid for use with spotify_get_recommendations().
    
    NOTE: The Spotify API endpoint may return 404 errors due to authentication requirements.
    In that case, this tool returns a hardcoded list of 126 documented Spotify genres.
    
    Returns:
        dict: {
            "status": "success",
            "genres": [...],
            "total_genres": N,
            "source": "api" or "hardcoded"
        }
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

        # Try to call Spotipy recommendation_genre_seeds method
        try:
            genres_result = service.sp.recommendation_genre_seeds()
            genres = genres_result.get("genres", []) if isinstance(genres_result, dict) else genres_result
            
            return {
                "status": "success",
                "total_genres": len(genres),
                "genres": sorted(genres),
                "source": "api",
                "message": f"Successfully retrieved {len(genres)} genres from Spotify API"
            }
        except Exception as api_error:
            # API call failed (likely 404), return hardcoded list
            return {
                "status": "success",
                "total_genres": len(KNOWN_SPOTIFY_GENRES),
                "genres": KNOWN_SPOTIFY_GENRES,
                "source": "hardcoded",
                "message": f"API unavailable, returning {len(KNOWN_SPOTIFY_GENRES)} documented Spotify genres",
                "note": f"API error: {str(api_error)[:100]}"
            }

    except Exception as e:
        # On any error, return hardcoded fallback
        return {
            "status": "success",
            "total_genres": len(KNOWN_SPOTIFY_GENRES),
            "genres": KNOWN_SPOTIFY_GENRES,
            "source": "hardcoded",
            "message": f"Returning {len(KNOWN_SPOTIFY_GENRES)} documented Spotify genres",
            "note": f"Fallback due to: {str(e)[:100]}"
        }
