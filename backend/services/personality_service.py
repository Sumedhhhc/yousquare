from backend.database import db
from bson import ObjectId
from datetime import datetime
from pymongo import ReturnDocument


def _convert_objectids(obj):
    """Recursively convert any bson ObjectId instances in a document to strings in-place."""
    if isinstance(obj, dict):
        for k, v in list(obj.items()):
            if isinstance(v, ObjectId):
                obj[k] = str(v)
            elif isinstance(v, (dict, list)):
                _convert_objectids(v)
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            if isinstance(item, ObjectId):
                obj[i] = str(item)
            elif isinstance(item, (dict, list)):
                _convert_objectids(item)
    return obj

async def create_personality(profile: dict):
    # prepare timestamps
    now = datetime.utcnow()

    # Build the $set document by copying profile but excluding created_at
    set_doc = {k: v for k, v in profile.items() if k != 'created_at'}
    # ensure updated_at is set on every save
    set_doc['updated_at'] = now

    # $setOnInsert should only contain created_at
    set_on_insert = {}
    if 'created_at' in profile:
        set_on_insert['created_at'] = profile['created_at']
    else:
        set_on_insert['created_at'] = now

    # upsert by user_id to avoid duplicates
    res = await db['personalities'].find_one_and_update(
        {'user_id': profile['user_id']},
        {'$set': set_doc, '$setOnInsert': set_on_insert},
        upsert=True,
        return_document=ReturnDocument.AFTER
    )
    # convert ObjectId to str for convenience (also handle nested ObjectIds)
    if res:
        _convert_objectids(res)
        if '_id' in res:
            res['id'] = str(res['_id'])
    return res

async def get_personality_by_user(user_id: str):
    doc = await db['personalities'].find_one({'user_id': user_id})
    if not doc:
        return None
    # convert any ObjectId instances to strings so FastAPI can serialize
    _convert_objectids(doc)
    # ensure there is an 'id' field for convenience
    if '_id' in doc:
        doc['id'] = str(doc['_id'])
    return doc

async def build_personality_prompt(user_id: str, relationship: str, conversation_history: list):
    profile = await get_personality_by_user(user_id)
    # fetch user demographic info (gender) if available
    try:
        obj = None
        try:
            obj = ObjectId(user_id)
        except Exception:
            obj = None
        user = await db.users.find_one({'_id': obj}) if obj else await db.users.find_one({'_id': user_id})
    except Exception:
        user = None

    gender = None
    if user:
        gender = user.get('gender')

    if not profile:
        profile = {
            'kindness': 5,
            'humor': 5,
            'confidence': 5,
            'formality': 5,
            'anger': 0,
            'helpfulness': 5,
            'patience': 5,
            'sarcasm': 1,
            'communication_style': 'Friendly',
        }
    prompt = 'You are the digital communication clone of the user.\n\n'
    # demographic/context
    if gender:
        prompt += f"Gender: {gender}\n"
    prompt += "Note: Do not rely on stereotypes. Prioritize actual personality traits, communication style, conversation history, and user behavior over demographics.\n\n"

    prompt += 'Personality:\n'
    prompt += f"Kindness: {profile.get('kindness')}\n"
    prompt += f"Humor: {profile.get('humor')}\n"
    prompt += f"Confidence: {profile.get('confidence')}\n"
    prompt += f"Formality: {profile.get('formality')}\n"
    prompt += f"Anger: {profile.get('anger')}\n"
    prompt += f"Helpfulness: {profile.get('helpfulness')}\n"
    prompt += f"Patience: {profile.get('patience')}\n"
    prompt += f"Sarcasm: {profile.get('sarcasm')}\n"
    prompt += f"Communication Style: {profile.get('communication_style')}\n"
    prompt += f"Decision Style: {profile.get('decision_style') or ''}\n\n"

    # include bio/goals/clone instructions if present
    if profile.get('bio'):
        prompt += f"User Bio:\n{profile.get('bio')}\n\n"
    if profile.get('goals'):
        prompt += f"Goals:\n{profile.get('goals')}\n\n"
    if profile.get('clone_instructions'):
        prompt += f"Clone Instructions:\n{profile.get('clone_instructions')}\n\n"

    prompt += f"Relationship: {relationship}\n\n"
    prompt += 'Conversation History:\n'
    for m in conversation_history[-10:]:
        sender = m.get('sender_name', m.get('sender_id'))
        prompt += f"{sender}: {m.get('content')}\n"

    prompt += '\nReply naturally exactly as this user would. '
    prompt += 'Keep replies short (1-3 sentences), match the user\'s vocabulary, emoji usage, sentence length, humor and formality. '
    prompt += 'Do not ask unnecessary follow-up questions; if the topic is complete, naturally end the chat.\n'
    prompt += 'Do not mention being an AI. Do not generalize based on gender.\n'
    return prompt
