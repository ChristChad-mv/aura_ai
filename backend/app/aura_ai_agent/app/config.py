"""
Configuration for ADK Agent Engine Deployment

This file handles all configuration needed to deploy your agent to Google Cloud.
IMPORTANT: All environment variables are loaded from the backend's main config.
"""

import os
from dataclasses import dataclass
from pathlib import Path

import google.auth
import vertexai

# =============================================================================
# IMPORTANT: Import settings from backend's main config
# This ensures all environment variables are loaded from the same source
# =============================================================================
try:
    from app.core.config import settings
    
    # Use backend's settings for Google Cloud configuration
    PROJECT_ID = settings.GOOGLE_CLOUD_PROJECT or settings.GCP_PROJECT_ID
    LOCATION = settings.GOOGLE_CLOUD_LOCATION or settings.GCP_LOCATION
    RAG_LOCATION = LOCATION  # Use same location for RAG
    
    print(f"✅ Loaded configuration from backend settings")
    print(f"   PROJECT_ID: {PROJECT_ID}")
    print(f"   LOCATION: {LOCATION}")
    
except ImportError as e:
    # Fallback pour développement local si le backend n'est pas disponible
    print(f"⚠️  Could not import backend settings: {e}")
    print(f"ℹ️  Using fallback configuration")
    PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", "voice-agent-471312")
    LOCATION = os.environ.get("GOOGLE_CLOUD_LOCATION", "europe-west4")
    RAG_LOCATION = LOCATION

# GCS Storage Settings
GCS_DEFAULT_STORAGE_CLASS = "STANDARD"
GCS_DEFAULT_LOCATION = "US"
GCS_LIST_BUCKETS_MAX_RESULTS = 50
GCS_LIST_BLOBS_MAX_RESULTS = 100
GCS_DEFAULT_CONTENT_TYPE = "application/pdf"
LOG_FORMAT = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"

# RAG Corpus Settings
RAG_DEFAULT_EMBEDDING_MODEL = "text-embedding-004"
RAG_DEFAULT_TOP_K = 10  # Default number of results for single corpus query
RAG_DEFAULT_SEARCH_TOP_K = 5  # Default number of results per corpus for search_all
RAG_DEFAULT_VECTOR_DISTANCE_THRESHOLD = 0.5
RAG_DEFAULT_PAGE_SIZE = 50

# Logging Settings
LOG_LEVEL = "INFO" 