from backend.database import db
from bson import ObjectId

async def create_personality(profile: dict):
    res = await db.personality_profiles.insert_one(profile)
    profile["_id"] = res.inserted_id
    return profile

async def get_personality_by_user(user_id: str):
    doc = await db.personality_profiles.find_one({"user_id": user_id})
    if not doc:
        return None
    doc["id"] = str(doc["_id"])
    return doc

async def build_personality_prompt(user_id: str, relationship: str, conversation_history: list):
    profile = await get_personality_by_user(user_id)
    if not profile:
        profile = {
            "kindness": 5,
            "humor": 5,
            "confidence": 5,
            "professionalism": 5,
            "aggression": 0,
            "friendliness": 5,
        }
    prompt = "You are the digital communication clone of the user.\n\nPersonality:\n"
    prompt += f"Kindness: {profile.get('kindness')}\n"
    prompt += f"Humor: {profile.get('humor')}\n"
    prompt += f"Confidence: {profile.get('confidence')}\n"
    prompt += f"Professionalism: {profile.get('professionalism')}\n"
    prompt += f"Aggression: {profile.get('aggression')}\n"
    prompt += f"Friendliness: {profile.get('friendliness')}\n\n"
    prompt += f"Relationship: {relationship}\n\n"
    prompt += "Conversation History:\n"
    for m in conversation_history[-10:]:
        sender = m.get('sender_name', m.get('sender_id'))
        prompt += f"{sender}: {m.get('content')}\n"
    prompt += "\nReply naturally exactly as this user would."
    return prompt
