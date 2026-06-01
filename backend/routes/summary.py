from fastapi import APIRouter
from backend.services.ollama_service import generate_response
from backend.database import db
from datetime import datetime, timedelta

router = APIRouter()

@router.get("/summary/{user_id}")
async def get_summary(user_id: str):
    # simplistic summary: messages handled by AI today
    today = datetime.utcnow().date()
    start = datetime.combine(today, datetime.min.time())
    end = datetime.combine(today, datetime.max.time())
    count = await db.messages.count_documents({"receiver_id": user_id, "is_ai": True, "timestamp": {"$gte": start, "$lte": end}})
    contacts = await db.messages.distinct("sender_id", {"receiver_id": user_id})
    summary_prompt = f"Summarize activity for user {user_id} today. Messages handled: {count}. Contacts: {contacts}"
    res = await generate_response(summary_prompt, max_tokens=200)
    return {"messages_handled": count, "contacts": contacts, "summary_ai": res}
