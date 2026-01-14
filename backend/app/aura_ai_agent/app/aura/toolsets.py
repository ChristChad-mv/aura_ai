"""
Toolsets for Gmail and Calendar operations.
"""

from typing import List, Optional
import asyncio

from google.adk.tools import FunctionTool
from google.adk.tools.base_toolset import BaseToolset
from google.adk.tools import FunctionTool, BaseTool
from google.adk.agents.readonly_context import ReadonlyContext

from .tools.send_email import send_email
from .tools.list_messages import list_messages
from .tools.get_message import get_message
from .tools.draft_operations import create_draft, list_drafts, send_draft, delete_draft
from .tools.message_operations import delete_messages, trash_messages, untrash_messages
from .tools.list_events import list_events
from .tools.create_event import create_event
from .tools.edit_event import edit_event
from .tools.delete_event import delete_event


class GmailToolset(BaseToolset):
    """Toolset providing Gmail operations."""
    
    def __init__(self, tool_name_prefix: str = "gmail_"):
        self.tool_name_prefix = tool_name_prefix
        # Create FunctionTool instances
        self._send_email = FunctionTool(func=send_email)
        self._list_messages = FunctionTool(func=list_messages)
        self._get_message = FunctionTool(func=get_message)
        self._create_draft = FunctionTool(func=create_draft)
        self._list_drafts = FunctionTool(func=list_drafts)
        self._send_draft = FunctionTool(func=send_draft)
        self._delete_draft = FunctionTool(func=delete_draft)
        self._delete_messages = FunctionTool(func=delete_messages)
        self._trash_messages = FunctionTool(func=trash_messages)
        self._untrash_messages = FunctionTool(func=untrash_messages)

    async def get_tools(self, context: Optional[ReadonlyContext] = None) -> List[BaseTool]:
        """Get all Gmail tools."""
        return [
            self._send_email,
            self._list_messages,
            self._get_message,
            self._create_draft,
            self._list_drafts,
            self._send_draft,
            self._delete_draft,
            self._delete_messages,
            self._trash_messages,
            self._untrash_messages,
        ]

    async def close(self) -> None:
        """Cleanup any resources."""
        await asyncio.sleep(0)  # No cleanup needed for now


class CalendarToolset(BaseToolset):
    """Toolset providing Calendar operations."""
    
    def __init__(self, tool_name_prefix: str = "calendar_"):
        self.tool_name_prefix = tool_name_prefix
        # Create FunctionTool instances
        self._list_events = FunctionTool(func=list_events)
        self._create_event = FunctionTool(func=create_event)
        self._edit_event = FunctionTool(func=edit_event)
        self._delete_event = FunctionTool(func=delete_event)

    async def get_tools(self, context: Optional[ReadonlyContext] = None) -> List[BaseTool]:
        """Get all Calendar tools."""
        return [
            self._list_events,
            self._create_event,
            self._edit_event,
            self._delete_event,
        ]

    async def close(self) -> None:
        """Cleanup any resources."""
        await asyncio.sleep(0)  # No cleanup needed for now