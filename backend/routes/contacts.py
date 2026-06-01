from fastapi import APIRouter
from backend.database import db
from bson import ObjectId

router = APIRouter()

@router.get("/contacts/{user_id}")
async def get_contacts(user_id: str):
    docs = []
    cursor = db.contacts.find({"user_id": user_id})
    async for d in cursor:
        d["id"] = str(d["_id"])
        docs.append(d)
    # If no contacts, create demo ones
    if len(docs) == 0:
        demo = [
            {"user_id": user_id, "name": "Rahul", "relationship": "Best Friend", "online": True},
            {"user_id": user_id, "name": "Sneha", "relationship": "Friend", "online": False},
            {"user_id": user_id, "name": "Boss", "relationship": "Professional", "online": False},
            {"user_id": user_id, "name": "Mom", "relationship": "Family", "online": True},
        ]
        await db.contacts.insert_many(demo)
        cursor = db.contacts.find({"user_id": user_id})
        docs = []
        async for d in cursor:
            d["id"] = str(d["_id"])
            docs.append(d)
    return docs
