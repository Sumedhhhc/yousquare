from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    gender: Optional[str] = None

class UserOut(BaseModel):
    id: str
    email: EmailStr
    name: str
    gender: Optional[str] = None

class PersonalityCreate(BaseModel):
    user_id: str
    kindness: int = Field(ge=1, le=10)
    patience: int = Field(ge=1, le=10)
    humor: int = Field(ge=1, le=10)
    sarcasm: int = Field(ge=1, le=10)
    formality: int = Field(ge=1, le=10)
    confidence: int = Field(ge=1, le=10)
    helpfulness: int = Field(ge=1, le=10)
    anger: int = Field(ge=1, le=10)

    communication_style: Optional[str] = None
    decision_style: Optional[str] = None

    bio: Optional[str] = None
    goals: Optional[str] = None
    clone_instructions: Optional[str] = None

class PersonalityOut(PersonalityCreate):
    id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class ContactCreate(BaseModel):
    user_id: str
    name: str
    relationship: str
    online: bool = False

class ContactOut(ContactCreate):
    id: str
    last_message: Optional[str] = None
    updated_at: Optional[datetime] = None

class MessageCreate(BaseModel):
    conversation_id: str
    sender_id: str
    receiver_id: str
    content: str
    is_ai: bool = False
    timestamp: Optional[datetime] = None

class MessageOut(MessageCreate):
    id: str

class ToggleAI(BaseModel):
    user_id: str
    enabled: bool

class SummaryRequest(BaseModel):
    user_id: str
    date: Optional[datetime] = None

class ActivityLog(BaseModel):
    user_id: str
    action: str
    detail: Optional[str] = None
    timestamp: Optional[datetime] = None
