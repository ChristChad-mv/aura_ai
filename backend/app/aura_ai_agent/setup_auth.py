#!/usr/bin/env python3
"""
Google Services Authentication Setup Script

This script helps you set up OAuth 2.0 credentials for Google Calendar and Gmail integration.
Follow the instructions in the console.
"""

import os
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

# Define scopes needed for Google Services
SCOPES = [
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/gmail.modify"
]

# Path for token storage
TOKEN_PATH = Path(os.path.expanduser("~/.credentials/google_token.json"))
CREDENTIALS_PATH = Path("credentials.json")


def setup_oauth():
    """Set up OAuth 2.0 for Google Services"""
    print("\n=== Google Services OAuth Setup ===\n")

    if not CREDENTIALS_PATH.exists():
        print(f"Error: {CREDENTIALS_PATH} not found!")
        print("\nTo set up Google Services integration:")
        print("1. Go to https://console.cloud.google.com/")
        print("2. Create a new project or select an existing one")
        print("3. Enable both Google Calendar API and Gmail API")
        print("4. Create OAuth 2.0 credentials (Desktop application)")
        print("5. Download the credentials and save them as 'credentials.json' in this directory")
        print("\nThen run this script again.")
        return False

    print(f"Found credentials.json. Setting up OAuth flow...")

    try:
        # Run the OAuth flow
        flow = InstalledAppFlow.from_client_secrets_file(CREDENTIALS_PATH, SCOPES)
        creds = flow.run_local_server(port=0)

        # Save the credentials
        TOKEN_PATH.parent.mkdir(parents=True, exist_ok=True)
        TOKEN_PATH.write_text(creds.to_json())

        print(f"\nSuccessfully saved credentials to {TOKEN_PATH}")

        # Test Calendar API connection
        print("\nTesting connection to Google Calendar API...")
        calendar_service = build("calendar", "v3", credentials=creds)
        calendar_list = calendar_service.calendarList().list().execute()
        calendars = calendar_list.get("items", [])

        if calendars:
            print(f"\nCalendar Success! Found {len(calendars)} calendars:")
            for calendar in calendars:
                print(f"- {calendar['summary']}")

        # Test Gmail API connection
        print("\nTesting connection to Gmail API...")
        gmail_service = build("gmail", "v1", credentials=creds)
        profile = gmail_service.users().getProfile(userId='me').execute()
        print(f"Gmail Success! Connected to: {profile['emailAddress']}")

        print("\nOAuth setup complete! You can now use both Calendar and Gmail integration.")
        return True

    except Exception as e:
        print(f"\nError during setup: {str(e)}")
        return False


if __name__ == "__main__":
    setup_oauth()
