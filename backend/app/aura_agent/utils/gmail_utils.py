"""
Utility functions for Gmail integration.
"""

import json
import os
from pathlib import Path
from typing import Optional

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