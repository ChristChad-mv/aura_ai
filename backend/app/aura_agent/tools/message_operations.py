"""
Message management tool for Gmail integration (delete, trash, etc.).
"""

from typing import List
from google.adk.tools import ToolContext
from ..auth import get_authenticated_service


def gmail_delete_messages(message_ids: List[str], tool_context: ToolContext) -> dict:
    """
    Permanently delete messages.

    Args:
        message_ids: List of message IDs to delete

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

        # Delete each message
        for message_id in message_ids:
            service.users().messages().delete(
                userId='me',
                id=message_id
            ).execute()

        return {
            "status": "success",
            "message": f"Successfully deleted {len(message_ids)} messages"
        }

    except Exception as e:
        return {"status": "error", "message": f"Error deleting messages: {str(e)}"}


def gmail_trash_messages(message_ids: List[str], tool_context: ToolContext) -> dict:
    """
    Move messages to trash.

    Args:
        message_ids: List of message IDs to move to trash

    Returns:
        dict: Status of the trash operation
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

        # Move each message to trash
        trashed_messages = []
        for message_id in message_ids:
            result = service.users().messages().trash(
                userId='me',
                id=message_id
            ).execute()
            trashed_messages.append(result['id'])

        return {
            "status": "success",
            "message": f"Successfully moved {len(trashed_messages)} messages to trash",
            "trashed_messages": trashed_messages
        }

    except Exception as e:
        return {"status": "error", "message": f"Error moving messages to trash: {str(e)}"}


def gmail_untrash_messages(message_ids: List[str], tool_context: ToolContext) -> dict:
    """
    Restore messages from trash.

    Args:
        message_ids: List of message IDs to restore from trash

    Returns:
        dict: Status of the untrash operation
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

        # Restore each message from trash
        restored_messages = []
        for message_id in message_ids:
            result = service.users().messages().untrash(
                userId='me',
                id=message_id
            ).execute()
            restored_messages.append(result['id'])

        return {
            "status": "success",
            "message": f"Successfully restored {len(restored_messages)} messages from trash",
            "restored_messages": restored_messages
        }

    except Exception as e:
        return {"status": "error", "message": f"Error restoring messages from trash: {str(e)}"}