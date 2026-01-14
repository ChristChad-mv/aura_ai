"""
Get message tool for Gmail integration.
"""

from base64 import urlsafe_b64decode
from typing import Optional
from .gmail_utils import get_gmail_service


def gmail_get_message(
    message_id: str,
    format: str = 'full'
) -> dict:
    """
    Get a specific message from Gmail.

    Args:
        message_id: The ID of the message to retrieve
        format: The format to return the message in ('minimal', 'full', 'raw', 'metadata')

    Returns:
        dict: Message details or error details
    """
    try:
        # Get Gmail service
        service = get_gmail_service()
        if not service:
            return {
                "status": "error",
                "message": "Failed to authenticate with Gmail. Please check credentials.",
            }

        # Get the message
        message = service.users().messages().get(
            userId='me',
            id=message_id,
            format=format
        ).execute()

        # Extract headers
        headers = {}
        if 'payload' in message and 'headers' in message['payload']:
            for header in message['payload']['headers']:
                headers[header['name'].lower()] = header['value']

        # Get message body
        body = {'text': '', 'html': ''}
        if format == 'full':
            parts = [message['payload']]
            while parts:
                part = parts.pop(0)
                if 'parts' in part:
                    parts.extend(part['parts'])
                if 'body' in part and 'data' in part['body']:
                    data = urlsafe_b64decode(part['body']['data'].encode('ASCII')).decode('utf-8')
                    if part['mimeType'] == 'text/plain':
                        body['text'] = data
                    elif part['mimeType'] == 'text/html':
                        body['html'] = data

        # Build response
        return {
            "status": "success",
            "message": "Message retrieved successfully",
            "data": {
                "id": message['id'],
                "threadId": message['threadId'],
                "labelIds": message.get('labelIds', []),
                "snippet": message.get('snippet', ''),
                "historyId": message.get('historyId', ''),
                "from": headers.get('from', ''),
                "to": headers.get('to', ''),
                "subject": headers.get('subject', ''),
                "date": headers.get('date', ''),
                "body": body
            }
        }

    except Exception as e:
        return {"status": "error", "message": f"Error retrieving message: {str(e)}"}