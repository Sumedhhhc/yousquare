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
    print('[MESSAGES] GET conversation_id=', conversation_id)
    mongo_q = {"conversation_id": conversation_id}
    print('[MESSAGES] mongo query=', mongo_q)
    cursor = db.messages.find(mongo_q).sort('timestamp', -1)
    docs = []
    async for d in cursor:
        docs.append(d)
    print('[MESSAGES] found count=', len(docs))
    if len(docs) > 0:
        print('[MESSAGES] first doc=', docs[0])
    # reuse get_conversation_history behavior (it returns reversed list)
    msgs = await get_conversation_history(conversation_id)
    return msgs
