from fastapi import APIRouter
from backend.services.chat_service import save_message, get_conversation_history
from backend.database import db

router = APIRouter()

@router.post("/messages")
async def post_message(m: dict):
    # expected keys: conversation_id, sender_id, receiver_id, content, is_ai
    saved = await save_message(m)
    # update contact's last message for the receiver's contact list
    try:
        await db.contacts.update_one({"user_id": m.get("receiver_id"), "name": m.get("sender_name")}, {"$set": {"last_message": m.get("content"), "updated_at": saved.get("timestamp")}})
    except Exception:
        # best effort, ignore if structure differs
        pass
    return {"id": str(saved["_id"])}

@router.get("/messages/{conversation_id}")
async def get_messages(conversation_id: str):
    msgs = await get_conversation_history(conversation_id)
    return msgs
