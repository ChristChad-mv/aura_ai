"""
Draft management tool for Gmail integration.
"""

from typing import Optional, List
from google.adk.tools import ToolContext
from ..auth import get_authenticated_service
from ..utils.gmail_utils import create_message


def gmail_create_draft(
    to: str,
    subject: str,
    message: str,
    tool_context: ToolContext,
    html: Optional[str] = None
) -> dict:
    """
    Create a draft email.

    Args:
        to: Email address of the receiver
        subject: The subject of the email
        message: The text content of the email
        html: Optional HTML version of the message

    Returns:
        dict: Information about the created draft or error details
    """
    try:
        # Get Gmail service
        scopes = ["https://www.googleapis.com/auth/gmail.modify"]
        service = get_authenticated_service("gmail", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Gmail. Please check credentials.",
            }

        # Get user's email (sender)
        user_profile = service.users().getProfile(userId='me').execute()
        sender = user_profile['emailAddress']

        # Create the email message
        email = create_message(sender, to, subject, message, html)

        # Create the draft
        draft = service.users().drafts().create(
            userId='me',
            body={'message': email}
        ).execute()

        return {
            "status": "success",
            "message": "Draft created successfully",
            "draft_id": draft['id'],
            "message_id": draft['message']['id']
        }

    except Exception as e:
        return {"status": "error", "message": f"Error creating draft: {str(e)}"}


def gmail_list_drafts(tool_context: ToolContext, max_results: int = 10) -> dict:
    """
    List email drafts.

    Args:
        max_results: Maximum number of drafts to return

    Returns:
        dict: List of drafts or error details
    """
    try:
        # Get Gmail service
        scopes = ["https://www.googleapis.com/auth/gmail.modify"]
        service = get_authenticated_service("gmail", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Gmail. Please check credentials.",
            }

        # List drafts
        drafts = service.users().drafts().list(
            userId='me',
            maxResults=max_results
        ).execute()

        # If no drafts found
        if 'drafts' not in drafts:
            return {
                "status": "success",
                "message": "No drafts found",
                "drafts": []
            }

        # Get full draft details
        draft_list = []
        for draft in drafts['drafts']:
            draft_detail = service.users().drafts().get(
                userId='me',
                id=draft['id']
            ).execute()

            # Extract headers
            headers = {}
            for header in draft_detail['message']['payload']['headers']:
                headers[header['name']] = header['value']

            draft_list.append({
                'id': draft_detail['id'],
                'message_id': draft_detail['message']['id'],
                'snippet': draft_detail['message'].get('snippet', ''),
                'to': headers.get('To', ''),
                'subject': headers.get('Subject', '')
            })

        return {
            "status": "success",
            "message": f"Found {len(draft_list)} drafts",
            "drafts": draft_list
        }

    except Exception as e:
        return {"status": "error", "message": f"Error listing drafts: {str(e)}"}


def gmail_send_draft(draft_id: str, tool_context: ToolContext) -> dict:
    """
    Send an existing draft email.

    Args:
        draft_id: The ID of the draft to send

    Returns:
        dict: Information about the sent draft or error details
    """
    try:
        # Get Gmail service
        scopes = ["https://www.googleapis.com/auth/gmail.modify"]
        service = get_authenticated_service("gmail", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Gmail. Please check credentials.",
            }

        # Send the draft
        sent_message = service.users().drafts().send(
            userId='me',
            body={'id': draft_id}
        ).execute()

        return {
            "status": "success",
            "message": "Draft sent successfully",
            "message_id": sent_message['id'],
            "thread_id": sent_message.get('threadId')
        }

    except Exception as e:
        return {"status": "error", "message": f"Error sending draft: {str(e)}"}


def gmail_delete_draft(draft_id: str, tool_context: ToolContext) -> dict:
    """
    Delete a draft email.

    Args:
        draft_id: The ID of the draft to delete

    Returns:
        dict: Status of the deletion operation
    """
    try:
        # Get Gmail service
        scopes = ["https://www.googleapis.com/auth/gmail.modify"]
        service = get_authenticated_service("gmail", "v1", scopes, tool_context)
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Gmail. Please check credentials.",
            }

        # Delete the draft
        service.users().drafts().delete(
            userId='me',
            id=draft_id
        ).execute()

        return {
            "status": "success",
            "message": "Draft deleted successfully"
        }

    except Exception as e:
        return {"status": "error", "message": f"Error deleting draft: {str(e)}"}