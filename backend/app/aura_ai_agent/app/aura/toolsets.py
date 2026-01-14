"""
Toolsets for Gmail and Calendar operations.
"""

from typing import List, Optional
import asyncio

from google.adk.tools import FunctionTool
from google.adk.tools.base_toolset import BaseToolset
from google.adk.tools import BaseTool
from google.adk.agents.readonly_context import ReadonlyContext

from .tools.send_email import gmail_send_email
from .tools.list_messages import gmail_list_messages
from .tools.get_message import gmail_get_message
from .tools.draft_operations import gmail_create_draft, gmail_list_drafts, gmail_send_draft, gmail_delete_draft
from .tools.message_operations import gmail_delete_messages, gmail_trash_messages, gmail_untrash_messages
from .tools.list_events import calendar_list_events
from .tools.create_event import calendar_create_event
from .tools.edit_event import calendar_edit_event
from .tools.delete_event import calendar_delete_event
from .tools.rag_query import rag_query
from .tools.list_corpora import list_corpora
from .tools.create_corpus import create_corpus
from .tools.add_data import add_data
from .tools.delete_corpus import delete_corpus
from .tools.get_corpus_info import get_corpus_info
from .tools.delete_document import delete_document


class GmailToolset(BaseToolset):
    """Toolset providing Gmail operations."""
    
    def __init__(self, tool_name_prefix: str = "gmail_"):
        self.tool_name_prefix = tool_name_prefix
        # Create FunctionTool instances with proper naming
        self.gmail_send_email = FunctionTool(func=gmail_send_email, name="send_email")
        self.gmail_list_messages = FunctionTool(func=gmail_list_messages, name="list_messages")
        self.gmail_get_message = FunctionTool(func=gmail_get_message, name="get_message")
        self.gmail_create_draft = FunctionTool(func=gmail_create_draft, name="create_draft")
        self.gmail_list_drafts = FunctionTool(func=gmail_list_drafts, name="list_drafts")
        self.gmail_send_draft = FunctionTool(func=gmail_send_draft, name="send_draft")
        self.gmail_delete_draft = FunctionTool(func=gmail_delete_draft, name="delete_draft")
        self.gmail_delete_messages = FunctionTool(func=gmail_delete_messages, name="delete_messages")
        self.gmail_trash_messages = FunctionTool(func=gmail_trash_messages, name="trash_messages")
        self.gmail_untrash_messages = FunctionTool(func=gmail_untrash_messages, name="untrash_messages")

    async def get_tools(self, context: Optional[ReadonlyContext] = None) -> List[BaseTool]:
        """Get all Gmail tools."""
        return [
            self.gmail_send_email,
            self.gmail_list_messages,
            self.gmail_get_message,
            self.gmail_create_draft,
            self.gmail_list_drafts,
            self.gmail_send_draft,
            self.gmail_delete_draft,
            self.gmail_delete_messages,
            self.gmail_trash_messages,
            self.gmail_untrash_messages,
        ]

    async def close(self) -> None:
        """Cleanup any resources."""
        await asyncio.sleep(0)  # No cleanup needed for now


class CalendarToolset(BaseToolset):
    """Toolset providing Calendar operations."""
    
    def __init__(self, tool_name_prefix: str = "calendar_"):
        self.tool_name_prefix = tool_name_prefix
        # Create FunctionTool instances with proper naming
        self.calendar_list_events = FunctionTool(func=calendar_list_events, name="list_events")
        self.calendar_create_event = FunctionTool(func=calendar_create_event, name="create_event")
        self.calendar_edit_event = FunctionTool(func=calendar_edit_event, name="edit_event")
        self.calendar_delete_event = FunctionTool(func=calendar_delete_event, name="delete_event")

    async def get_tools(self, context: Optional[ReadonlyContext] = None) -> List[BaseTool]:
        """Get all Calendar tools."""
        return [
            self.calendar_list_events,
            self.calendar_create_event,
            self.calendar_edit_event,
            self.calendar_delete_event,
        ]

    async def close(self) -> None:
        """Cleanup any resources."""
        await asyncio.sleep(0)  # No cleanup needed for now

class VertexRagToolset(BaseToolset):
    def __init__(self, *, tool_name_prefix: str = "rag_"):
        self.tool_name_prefix = tool_name_prefix

        self._rag_query = FunctionTool(func=rag_query, name="query")
        self._create_corpus = FunctionTool(func=create_corpus, name="create_corpus")
        self._delete_corpus = FunctionTool(func=delete_corpus, name="delete_corpus")
        self._list_corpus = FunctionTool(func=list_corpora, name="list_corpora")
        self._add_document = FunctionTool(func=add_data, name=f"{tool_name_prefix}add_document")
        self._delete_document = FunctionTool(func=delete_document, name="delete_document")
        self._get_corpus_info = FunctionTool(func=get_corpus_info, name="get_corpus_info")

    async def get_tools(self, context: Optional[ReadonlyContext] = None) -> List[BaseTool]:
        return [
            self._add_document, 
            self._create_corpus, 
            self._delete_corpus, 
            self._list_corpus, 
            self._rag_query, 
            self._delete_document, 
            self._get_corpus_info
        ]
    
    async def close(self) -> None:
        """Cleanup any resources."""
        await asyncio.sleep(0)  # No cleanup needed for now