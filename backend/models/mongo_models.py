from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional, List

class UserModel(BaseModel):
    email: str
    password_hash: str
    name: str
    ai_enabled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

class PersonalityModel(BaseModel):
    user_id: str
    kindness: int
    humor: int
    confidence: int
    professionalism: int
    aggression: int
    friendliness: int
    created_at: datetime = Field(default_factory=datetime.utcnow)

class ContactModel(BaseModel):
    user_id: str
    name: str
    relationship: str
    online: bool = False
    last_message: Optional[str] = None
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class MessageModel(BaseModel):
    conversation_id: str
    sender_id: str
    receiver_id: str
    content: str
    is_ai: bool = False
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ActivityLogModel(BaseModel):
    user_id: str
    action: str
    detail: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class DailySummaryModel(BaseModel):
    user_id: str
    date: datetime
    messages_handled: int
    contacts: List[str]
    decisions: List[str] = []
    total_conversations: int
    timeline: List[dict] = []
