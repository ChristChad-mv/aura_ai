"""
List messages tool for Gmail integration.
"""

from typing import Optional, List
from google.adk.tools import ToolContext
from ..auth import get_authenticated_service


def gmail_list_messages(
    query: str,
    max_results: int,
    label_ids: Optional[List[str]],
    tool_context: ToolContext,
) -> dict:
    """
    List messages from Gmail inbox.

    Args:
        query: Search query (same format as Gmail search box). Use empty string "" for no query.
        max_results: Maximum number of messages to return. Default to 10 if not specified.
        label_ids: List of label IDs to filter messages by. Use None for no filtering.

    Returns:
        dict: List of messages or error details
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

        # Prepare the list request
        request = service.users().messages().list(
            userId='me',
            q=query,
            maxResults=max_results,
            labelIds=label_ids
        )

        # Get messages list
        messages_list = request.execute()

        # If no messages found
        if 'messages' not in messages_list:
            return {
                "status": "success",
                "message": "No messages found",
                "messages": []
            }

        # Get full message details for each message
        messages = []
        for msg in messages_list['messages']:
            message = service.users().messages().get(
                userId='me',
                id=msg['id'],
                format='metadata',
                metadataHeaders=['From', 'To', 'Subject', 'Date']
            ).execute()

            # Extract headers
            headers = {}
            for header in message['payload']['headers']:
                headers[header['name']] = header['value']

            # Add message details
            messages.append({
                'id': message['id'],
                'threadId': message['threadId'],
                'snippet': message.get('snippet', ''),
                'from': headers.get('From', ''),
                'to': headers.get('To', ''),
                'subject': headers.get('Subject', ''),
                'date': headers.get('Date', ''),
                'labelIds': message.get('labelIds', [])
            })

        return {
            "status": "success",
            "message": f"Found {len(messages)} messages",
            "messages": messages
        }

    except Exception as e:
        return {"status": "error", "message": f"Error listing messages: {str(e)}"}