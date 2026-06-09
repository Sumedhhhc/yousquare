from backend.database import db
from bson import ObjectId
from datetime import datetime

async def save_message(msg: dict):
    if "timestamp" not in msg or not msg.get("timestamp"):
        msg["timestamp"] = datetime.utcnow()
    res = await db.messages.insert_one(msg)
    msg["_id"] = res.inserted_id
    return msg


def _serialize_message(d: dict):
    return {
        "id": str(d.get("_id")) if d.get("_id") else None,
        "conversation_id": d.get("conversation_id"),
        "sender_id": d.get("sender_id"),
        "receiver_id": d.get("receiver_id"),
        "content": d.get("content"),
        "is_ai": bool(d.get("is_ai", False)),
        "timestamp": d.get("timestamp").isoformat() if d.get("timestamp") and hasattr(d.get("timestamp"), "isoformat") else (str(d.get("timestamp")) if d.get("timestamp") else None)
    }

async def get_conversation_history(conversation_id: str, limit: int = 100):
    cursor = db.messages.find({"conversation_id": conversation_id}).sort("timestamp", -1).limit(limit)
    docs = []
    async for d in cursor:
        docs.append(_serialize_message(d))
    return list(reversed(docs))

async def get_messages_for_user(user_id: str, limit: int = 50):
    cursor = db.messages.find({"$or": [{"sender_id": user_id}, {"receiver_id": user_id}]}).sort("timestamp", -1).limit(limit)
    docs = []
    async for d in cursor:
        docs.append(_serialize_message(d))
    return docs
