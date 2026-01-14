"""
Utility functions for Gmail integration.
"""

import json
import os
from pathlib import Path
from typing import Optional

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

# Define scopes needed for Gmail and Calendar (combined scopes)
SCOPES = [
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/calendar"
]

# Path for token storage (using common token)
TOKEN_PATH = Path(os.path.expanduser("~/.credentials/google_token.json"))
CREDENTIALS_PATH = Path("credentials.json")

# Check if Gmail/Calendar tools are enabled via environment variable
GMAIL_CALENDAR_ENABLED = os.environ.get("GMAIL_CALENDAR_ENABLED", "false").lower() == "true"

def get_gmail_service():
    """
    Authenticate and create a Gmail service object.
    
    NOTE: This function requires OAuth Desktop App credentials (credentials.json)
    which are not available in production Cloud Run environment.
    
    In production, set GMAIL_CALENDAR_ENABLED=false to disable these tools
    until we migrate to Web App OAuth flow with database token storage.

    Returns:
        A Gmail service object or None if authentication fails or tools are disabled
    """
    # Check if Gmail/Calendar tools are enabled
    if not GMAIL_CALENDAR_ENABLED:
        print("ℹ️  Gmail/Calendar tools are disabled. Set GMAIL_CALENDAR_ENABLED=true to enable.")
        print("⚠️  Note: Requires credentials.json (Desktop OAuth) - not available in Cloud Run")
        return None
    
    creds = None

    # Check if token exists and is valid
    if TOKEN_PATH.exists():
        creds = Credentials.from_authorized_user_info(
            json.loads(TOKEN_PATH.read_text()), SCOPES
        )

    # If credentials don't exist or are invalid, refresh or get new ones
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            # If credentials.json doesn't exist, we can't proceed with OAuth flow
            if not CREDENTIALS_PATH.exists():
                print(
                    f"❌ Error: {CREDENTIALS_PATH} not found."
                )
                print(f"   This file is required for Desktop OAuth flow but not available in production.")
                print(f"   Set GMAIL_CALENDAR_ENABLED=false or implement Web App OAuth flow.")
                return None

            flow = InstalledAppFlow.from_client_secrets_file(CREDENTIALS_PATH, SCOPES)
            creds = flow.run_local_server(port=0)

        # Save the credentials for the next run
        TOKEN_PATH.parent.mkdir(parents=True, exist_ok=True)
        TOKEN_PATH.write_text(creds.to_json())

    # Create and return the Gmail service
    return build("gmail", "v1", credentials=creds)

def create_message(sender: str, to: str, subject: str, message_text: str, html: Optional[str] = None) -> dict:
    """Create a message for an email.

    Args:
        sender: Email address of the sender.
        to: Email address of the receiver.
        subject: The subject of the email message.
        message_text: The text of the email message.
        html: Optional HTML version of the message.

    Returns:
        A dict containing the message body.
    """
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart
    import base64

    message = MIMEMultipart('alternative')
    message['to'] = to
    message['from'] = sender
    message['subject'] = subject

    # Add text part
    part1 = MIMEText(message_text, 'plain')
    message.attach(part1)

    # Add HTML part if provided
    if html:
        part2 = MIMEText(html, 'html')
        message.attach(part2)

    # Encode the message
    encoded_message = base64.urlsafe_b64encode(message.as_bytes()).decode()
    
    return {'raw': encoded_message}