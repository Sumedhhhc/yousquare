from fastapi import APIRouter
from backend.services.ollama_service import generate_response
from backend.database import db
from backend.services.personality_service import get_personality_by_user
from datetime import datetime, timedelta
from bson import ObjectId
from typing import Optional

router = APIRouter()


def try_obj_id(val: Optional[str]):
    if not val:
        return None
    try:
        return ObjectId(val)
    except Exception:
        return None


@router.get("/summary/{user_id}")
async def get_summary(user_id: str):
    # time window: today UTC
    today = datetime.utcnow().date()
    start = datetime.combine(today, datetime.min.time())
    end = datetime.combine(today, datetime.max.time())

    # fetch user
    user = None
    obj = try_obj_id(user_id)
    if obj:
        user = await db.users.find_one({"_id": obj})
    else:
        user = await db.users.find_one({"_id": user_id})

    name = (user.get('name') if user else None) or 'User'
    email = user.get('email') if user else None

    # fetch personality/profile
    profile = await get_personality_by_user(user_id)
    bio = profile.get('bio') if profile else ''
    goals = profile.get('goals') if profile else ''
    clone_instructions = profile.get('clone_instructions') if profile else ''
    communication_style = profile.get('communication_style') if profile else ''
    decision_style = profile.get('decision_style') if profile else ''

    # fetch today's messages involving the user
    cursor = db.messages.find({
        "timestamp": {"$gte": start, "$lte": end},
        "$or": [{"sender_id": user_id}, {"receiver_id": user_id}]
    }).sort("timestamp", 1)
    messages = await cursor.to_list(length=None)

    # group by conversation_id
    convs = {}
    for m in messages:
        cid = m.get('conversation_id') or 'unknown'
        convs.setdefault(cid, []).append(m)

    # helper to resolve a user id to display name (cache)
    name_cache = {}

    async def resolve_name(uid):
        if not uid:
            return uid
        if uid in name_cache:
            return name_cache[uid]
        # try to use sender_name if available elsewhere; otherwise query users
        try:
            obj = try_obj_id(uid)
            doc = await (db.users.find_one({'_id': obj}) if obj else db.users.find_one({'_id': uid}))
            disp = doc.get('name') if doc else uid
        except Exception:
            disp = uid
        name_cache[uid] = disp
        return disp

    # build conversation text
    conversation_text_parts = []
    for cid, msgs in convs.items():
        # try to infer contact name: the other participant
        other = None
        if msgs:
            for m in msgs:
                sid = m.get('sender_id')
                rid = m.get('receiver_id')
                if sid != user_id:
                    other = sid
                    break
                if rid != user_id:
                    other = rid
                    break
        other_name = await resolve_name(other) if other else 'Contact'
        conversation_text_parts.append(f"Conversation with {other_name}:\n")
        for m in msgs:
            sender = m.get('sender_name') or (await resolve_name(m.get('sender_id')))
            content = m.get('content') or ''
            conversation_text_parts.append(f"{sender}: {content}\n")
        conversation_text_parts.append("\n")

    conversation_text = "\n".join(conversation_text_parts).strip()

    # build prompt for daily summary in required format
    prompt = f"You are a concise assistant that produces a daily activity report for the user's digital clone platform.\n"
    prompt += f"User Name: {name}\n"
    if email:
        prompt += f"Email: {email}\n"
    if bio:
        prompt += f"Bio: {bio}\n"
    if goals:
        prompt += f"Goals: {goals}\n"
    if communication_style:
        prompt += f"Communication Style: {communication_style}\n"
    if decision_style:
        prompt += f"Decision Style: {decision_style}\n"
    if clone_instructions:
        prompt += f"Clone Instructions: {clone_instructions}\n"

    prompt += "\nConversation Data (today):\n"
    prompt += conversation_text or "No conversations today."
    prompt += "\n\nProduce a report in the exact format below (do not include any additional text):\n\n## Daily Summary\n\n### Main Topics Discussed\n\n* List the major topics and conversations.\n\n### Important Decisions\n\n* Mention any plans made, decisions taken, commitments given, meetings scheduled, purchases discussed, etc.\n\n### Relationship Updates\n\n* Mention meaningful interactions with friends, family, coworkers, or contacts.\n\n### Tasks & Follow-ups\n\n* Mention anything the user should remember or follow up on later.\n\n### Mood & Communication Style\n\n* Briefly describe the user's overall mood, attitude, and communication style throughout the conversations.\n\n### One Paragraph Executive Summary\n\n* Write a natural paragraph summarizing the day.\n\nRules:\n* Do not mention message counts.\n* Do not mention contact IDs.\n* Use names instead of IDs whenever possible.\n* Ignore greetings and small talk unless they led to something meaningful.\n* Focus on information that would help the user remember their day.\n* Keep the report under 300 words.\n\nOutput only the report."

    # call model
    res = await generate_response(prompt, max_tokens=400)

    # extract text from model response
    summary_text = ''
    if res:
        if isinstance(res, dict):
            if res.get('response'):
                summary_text = res.get('response')
            elif res.get('results'):
                first = res['results'][0] if isinstance(res.get('results'), list) and res.get('results') else {}
                summary_text = first.get('content') or first.get('text') or str(res)
            elif res.get('choices'):
                summary_text = res.get('choices', [{}])[0].get('text', '')
            elif res.get('text'):
                summary_text = res.get('text')
            else:
                summary_text = str(res)
        else:
            summary_text = str(res)

    summary_text = summary_text.strip()
    if not summary_text:
        summary_text = 'No summary generated.'

    # return only the formatted summary
    return {"summary": summary_text}
