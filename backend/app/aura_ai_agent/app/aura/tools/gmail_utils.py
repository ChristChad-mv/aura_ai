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

def get_gmail_service():
    """
    Authenticate and create a Gmail service object.

    Returns:
        A Gmail service object or None if authentication fails
    """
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
                    f"Error: {CREDENTIALS_PATH} not found. Please follow setup instructions."
                )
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