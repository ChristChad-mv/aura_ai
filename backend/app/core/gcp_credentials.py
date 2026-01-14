"""
Google Cloud Service Account helper for production deployment.

Gère automatiquement le service account selon l'environnement:
- DEVELOPMENT: Utilise le fichier service-account.json via GOOGLE_APPLICATION_CREDENTIALS
- PRODUCTION: Décode GOOGLE_SERVICE_ACCOUNT_KEY_BASE64 et crée un fichier temporaire

This module handles credential loading for all GCP services including:
- Cloud Storage
- Vertex AI
- Cloud Logging
- Any other GCP service requiring authentication
"""

import os
import base64
import json
import tempfile
import logging
from pathlib import Path
from typing import Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

_temp_credentials_file: Optional[str] = None


def setup_google_credentials() -> Optional[str]:
    """
    Configure les credentials Google Cloud selon l'environnement.
    
    Priority order:
    1. Existing GOOGLE_APPLICATION_CREDENTIALS (file path)
    2. GOOGLE_SERVICE_ACCOUNT_KEY_BASE64 (base64 encoded, for production)
    3. None (no credentials configured)
    
    Returns:
        str: Chemin vers le fichier de credentials (ou None si pas configuré)
    """
    global _temp_credentials_file
    
    # Si déjà configuré, retourner le chemin
    if _temp_credentials_file and os.path.exists(_temp_credentials_file):
        logger.info(f"♻️  Reusing existing credentials configuration: {_temp_credentials_file}")
        return _temp_credentials_file
    
    # CAS 1: Variable d'environnement GOOGLE_APPLICATION_CREDENTIALS existe déjà
    if settings.GOOGLE_APPLICATION_CREDENTIALS:
        credential_path = Path(settings.GOOGLE_APPLICATION_CREDENTIALS)
        
        # Handle relative paths from backend root
        if not credential_path.is_absolute():
            credential_path = settings.backend_root / credential_path
        
        if credential_path.exists():
            logger.info(f"✅ Using GOOGLE_APPLICATION_CREDENTIALS from .env")
            logger.info(f"   Path: {credential_path}")
            logger.info(f"   Environment: {settings.ENVIRONMENT}")
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = str(credential_path)
            return str(credential_path)
        else:
            logger.error(f"❌ GOOGLE_APPLICATION_CREDENTIALS path does not exist: {credential_path}")
            logger.error(f"   Please check your .env file configuration")
    
    # CAS 2: Service account encodé en base64 (PRODUCTION)
    if settings.GOOGLE_SERVICE_ACCOUNT_KEY_BASE64:
        logger.info("🔓 Decoding GOOGLE_SERVICE_ACCOUNT_KEY_BASE64 for production...")
        
        try:
            # Décoder le base64
            decoded_key = base64.b64decode(settings.GOOGLE_SERVICE_ACCOUNT_KEY_BASE64)
            
            # Vérifier que c'est du JSON valide
            service_account_info = json.loads(decoded_key)
            logger.info(f"   Service Account Email: {service_account_info.get('client_email', 'N/A')}")
            
            # Créer un fichier temporaire
            temp_file = tempfile.NamedTemporaryFile(
                mode='w',
                suffix='.json',
                delete=False,
                prefix='gcp-credentials-'
            )
            
            temp_file.write(decoded_key.decode('utf-8'))
            temp_file.close()
            
            _temp_credentials_file = temp_file.name
            
            # Définir la variable d'environnement
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = _temp_credentials_file
            
            logger.info(f"✅ Created temporary credentials file: {_temp_credentials_file}")
            return _temp_credentials_file
            
        except Exception as e:
            logger.error(f"❌ Failed to decode GOOGLE_SERVICE_ACCOUNT_KEY_BASE64: {e}")
            logger.error(f"   Make sure the base64 string is valid")
            return None
    
    # CAS 3: Aucun credential configuré
    logger.warning("⚠️  No Google Cloud credentials configured!")
    logger.warning("   GCS features and Vertex AI will not work.")
    logger.warning("")
    logger.warning("   For DEVELOPMENT, set in .env:")
    logger.warning("   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json")
    logger.warning("")
    logger.warning("   For PRODUCTION, set in .env:")
    logger.warning("   GOOGLE_SERVICE_ACCOUNT_KEY_BASE64=<base64_encoded_service_account>")
    return None


def cleanup_temp_credentials():
    """
    Nettoie le fichier temporaire de credentials à la fermeture de l'app.
    """
    global _temp_credentials_file
    
    if _temp_credentials_file and os.path.exists(_temp_credentials_file):
        try:
            os.remove(_temp_credentials_file)
            logger.info(f"🗑️ Cleaned up temporary credentials file: {_temp_credentials_file}")
            _temp_credentials_file = None
        except Exception as e:
            logger.error(f"❌ Failed to cleanup credentials file: {e}")


def get_credentials_path() -> Optional[str]:
    """
    Retourne le chemin vers le fichier de credentials actif.
    
    Returns:
        str: Chemin vers le fichier de credentials ou None
    """
    return os.environ.get("GOOGLE_APPLICATION_CREDENTIALS") or _temp_credentials_file
