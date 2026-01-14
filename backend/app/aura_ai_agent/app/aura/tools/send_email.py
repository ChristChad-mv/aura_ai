"""
Send email tool for Gmail integration.
"""

from typing import Optional
from .gmail_utils import get_gmail_service, create_message


def gmail_send_email(
    to: str,
    subject: str,
    message: str,
    html: str,  # Changé en paramètre requis, utiliser "" pour pas de HTML
) -> dict:
    """
    Send an email using Gmail.

    Args:
        to: Email address of the receiver
        subject: The subject of the email
        message: The text content of the email
        html: HTML version of the message. Use empty string "" if no HTML content.

    Returns:
        dict: Information about the sent email or error details
    """
    try:
        # Get Gmail service
        service = get_gmail_service()
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Gmail. Please check credentials.",
            }

        # Get user's email (sender)
        user_profile = service.users().getProfile(userId='me').execute()
        sender = user_profile['emailAddress']

        # Create the email message (pass None if html is empty string)
        html_content = None if html == "" else html
        email = create_message(sender, to, subject, message, html_content)

        # Send the email
        sent_message = service.users().messages().send(
            userId='me',
            body=email
        ).execute()

        return {
            "status": "success",
            "message": "Email sent successfully",
            "message_id": sent_message['id'],
            "thread_id": sent_message['threadId']
        }

    except Exception as e:
        return {"status": "error", "message": f"Error sending email: {str(e)}"}