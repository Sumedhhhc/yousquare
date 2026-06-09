from fastapi import APIRouter, HTTPException, Query
from backend.database import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()


def try_obj_id(val):
    try:
        return ObjectId(val)
    except Exception:
        return None

@router.get('/contacts/search')
async def search_users(q: str = Query(...), exclude_user_id: str = None):
    # search users by name or email
    regex = {"$regex": q, "$options": "i"}
    mongo_query = {"$or": [{"name": regex}, {"email": regex}]}

    cursor = db.users.find(mongo_query)
    results = []

    async for u in cursor:
        uid = str(u.get('_id'))
        if exclude_user_id and uid == exclude_user_id:
            continue
        results.append({"id": uid, "name": u.get('name'), "email": u.get('email')})

    return results

@router.get("/contacts/{user_id}")
async def get_contacts(user_id: str):
    docs = []
    cursor = db.contacts.find({"owner_user_id": user_id})
    async for d in cursor:
        # build contact info
        contact_user_id = d.get('contact_user_id')
        # determine online status from users collection
        online = False
        try:
            obj = try_obj_id(contact_user_id)
            user_doc = await (db.users.find_one({"_id": obj}) if obj else db.users.find_one({"_id": contact_user_id}))
            if user_doc and user_doc.get('online'):
                online = True
        except Exception:
            online = False

        # compute conversation id (sorted)
        conv_members = sorted([str(user_id), str(contact_user_id)])
        conv_id = "_".join(conv_members)

        # find latest message for this conversation
        last_msg = await db.messages.find_one({"conversation_id": conv_id}, sort=[("timestamp", -1)])
        last_preview = last_msg.get('content') if last_msg else 'Start a conversation'
        last_ts = last_msg.get('timestamp') if last_msg else None

        docs.append({
            "id": str(d.get('_id')),
            "contact_user_id": contact_user_id,
            "contact_name": d.get('contact_name'),
            "contact_email": d.get('contact_email'),
            "relationship": d.get('relationship'),
            "online": online,
            "last_message": last_preview,
            "last_timestamp": last_ts,
            "created_at": d.get('created_at')
        })

    return docs

@router.post('/contacts')
async def add_contact(payload: dict):
    # expected: { owner_user_id, contact_email (or contact_user_id), relationship }
    owner = payload.get('owner_user_id')
    contact_email = payload.get('contact_email')
    contact_user_id = payload.get('contact_user_id')
    relationship = payload.get('relationship', 'contact')

    if not owner:
        raise HTTPException(status_code=400, detail='owner_user_id required')

    # find target user
    target = None
    if contact_user_id:
        obj = try_obj_id(contact_user_id)
        target = await (db.users.find_one({"_id": obj}) if obj else db.users.find_one({"_id": contact_user_id}))
    elif contact_email:
        target = await db.users.find_one({"email": contact_email})
    else:
        raise HTTPException(status_code=400, detail='contact_email or contact_user_id required')

    if not target:
        raise HTTPException(status_code=404, detail='User not found')

    target_id = str(target.get('_id'))
    if target_id == owner:
        raise HTTPException(status_code=400, detail='Cannot add yourself as contact')

    # prevent duplicates
    exists = await db.contacts.find_one({"owner_user_id": owner, "contact_user_id": target_id})
    if exists:
        return {"id": str(exists.get('_id')), "message": "Already a contact"}

    now = datetime.utcnow()
    doc = {
        "owner_user_id": owner,
        "contact_user_id": target_id,
        "contact_name": target.get('name'),
        "contact_email": target.get('email'),
        "relationship": relationship,
        "online": bool(target.get('online', False)),
        "created_at": now
    }
    res = await db.contacts.insert_one(doc)
    doc['id'] = str(res.inserted_id)

    # Debug printing before serialization
    try:
        print('RETURN DOC:', doc)
        types = {k: type(v) for k, v in doc.items()}
        print('RETURN DOC TYPES:', types)
    except Exception as _:
        pass

    # Build a clean JSON-serializable response
    resp = {
        'id': str(res.inserted_id),
        'owner_user_id': str(doc.get('owner_user_id')),
        'contact_user_id': str(doc.get('contact_user_id')),
        'contact_name': doc.get('contact_name'),
        'contact_email': doc.get('contact_email'),
        'relationship': doc.get('relationship'),
        'online': bool(doc.get('online', False)),
        'created_at': doc.get('created_at').isoformat() if hasattr(doc.get('created_at'), 'isoformat') else str(doc.get('created_at'))
    }
    return resp
