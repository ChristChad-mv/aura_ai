"""Type definitions for the Aura AI agent."""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel


class Feedback(BaseModel):
    """User feedback for agent interactions."""
    
    session_id: str
    timestamp: datetime = datetime.now()
    rating: int
    comment: Optional[str] = None
    metadata: dict[str, Any] = {}