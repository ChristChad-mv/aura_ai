#!/usr/bin/env python3
"""
Configuration Checker for Aura AI Backend

This script validates that all environment variables and credential files
are properly configured for development or production.

Usage:
    python check_config.py
"""

import sys
from pathlib import Path

# Add backend to Python path
sys.path.insert(0, str(Path(__file__).parent))

from app.core.config import settings
from app.core.gcp_credentials import setup_google_credentials


def print_header(text: str, char: str = "="):
    """Print a header line"""
    print(f"\n{char * 80}")
    print(f"  {text}")
    print(f"{char * 80}\n")


def main():
    """Main configuration checker"""
    print_header("🔍 Aura AI Backend - Configuration Checker", "=")
    
    print(f"Environment:     {settings.ENVIRONMENT}")
    print(f"Backend Root:    {settings.backend_root}")
    print(f"API Base URL:    {settings.API_BASE_URL}")
    print(f"Frontend URL:    {settings.FRONTEND_URL}")
    
    # Get validation status
    status = settings.validate_credentials()
    
    print_header("📁 Credential Files", "-")
    
    # Service Account
    sa_status = status["service_account"]
    sa_icon = "✅" if sa_status["file_exists"] else "❌"
    print(f"{sa_icon} Service Account (GCP):")
    print(f"   Configured: {sa_status['configured']}")
    print(f"   File Exists: {sa_status['file_exists']}")
    print(f"   Path: {sa_status['path'] or 'Not set'}")
    print()
    
    # Gmail/Calendar Credentials
    gc_status = status["gmail_calendar_credentials"]
    gc_icon = "✅" if gc_status["file_exists"] else "❌"
    print(f"{gc_icon} Gmail/Calendar OAuth:")
    print(f"   Enabled: {gc_status['enabled']}")
    print(f"   File Exists: {gc_status['file_exists']}")
    print(f"   Path: {gc_status['path']}")
    print()
    
    print_header("🔧 Service Configuration", "-")
    
    # Supabase
    sb_status = status["supabase"]
    sb_icon = "✅" if sb_status["configured"] else "❌"
    print(f"{sb_icon} Supabase:")
    print(f"   Configured: {sb_status['configured']}")
    if sb_status['configured']:
        print(f"   URL: {settings.SUPABASE_URL}")
    else:
        print(f"   Status: Missing URL/KEY in .env")
    print()
    
    # GCP Project
    gcp_status = status["gcp_project"]
    gcp_icon = "✅" if gcp_status["configured"] else "❌"
    print(f"{gcp_icon} GCP Project:")
    print(f"   Configured: {gcp_status['configured']}")
    print(f"   Project ID: {gcp_status['project_id'] or 'Not set'}")
    print(f"   Location: {settings.GCP_LOCATION}")
    print(f"   Bucket: {settings.GOOGLE_CLOUD_STAGING_BUCKET or 'Not set'}")
    print()
    
    # Redis
    redis_icon = "✅" if settings.REDIS_ENABLED else "⏸️ "
    print(f"{redis_icon} Redis Cache:")
    print(f"   Enabled: {settings.REDIS_ENABLED}")
    print(f"   Host: {settings.REDIS_HOST}:{settings.REDIS_PORT}")
    print()
    
    # Gmail/Calendar
    gmail_icon = "✅" if settings.GMAIL_CALENDAR_ENABLED else "⏸️ "
    print(f"{gmail_icon} Gmail/Calendar Tools:")
    print(f"   Enabled: {settings.GMAIL_CALENDAR_ENABLED}")
    print(f"   Credentials: {'Found' if gc_status['file_exists'] else 'Missing'}")
    print()
    
    print_header("🧪 Testing Credential Loading", "-")
    
    cred_path = setup_google_credentials()
    
    if cred_path:
        print(f"✅ GCP credentials loaded successfully")
        print(f"   Path: {cred_path}")
    else:
        print("⚠️  GCP credentials not loaded")
        print("   (This is OK if not using GCS/Vertex AI features)")
    
    print()
    
    # Summary
    all_good = (
        sa_status["configured"] and
        sb_status["configured"] and
        gcp_status["configured"]
    )
    
    print_header("📊 Summary", "=")
    
    if all_good:
        print("✅ All essential configurations are valid!")
        print("   You can start the backend server.")
        print()
        print("   Start with: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000")
    else:
        print("⚠️  Some configurations are missing")
        print("   Check the details above.")
        print("   The server may still run but some features will be disabled.")
    
    print()
    print("📝 Configuration Tips:")
    print("  • Edit backend/.env to update configuration")
    print("  • Service account: Required for GCS and Vertex AI features")
    print("  • Gmail/Calendar: Optional, for calendar/email integration")
    print()
    
    return 0 if all_good else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
