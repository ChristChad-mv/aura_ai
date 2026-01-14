from pydantic import BaseModel
from typing import Literal

class ChatMessage(BaseModel):
    sender: Literal['user', 'agent']
    text: str
