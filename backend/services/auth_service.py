from passlib.context import CryptContext
from backend.database import db
from bson import ObjectId

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_user(email: str, password: str, name: str):
    password_hash = pwd_context.hash(password)
    user = {"email": email, "password_hash": password_hash, "name": name, "ai_enabled": False}
    res = await db.users.insert_one(user)
    user["_id"] = res.inserted_id
    return user

async def verify_user(email: str, password: str):
    user = await db.users.find_one({"email": email})
    if not user:
        return None
    if not pwd_context.verify(password, user.get("password_hash", "")):
        return None
    user["id"] = str(user["_id"])
    return user

async def set_ai_enabled(user_id: str, enabled: bool):
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"ai_enabled": enabled}})
    return True

async def get_user(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return None
    user["id"] = str(user["_id"])
    return user
