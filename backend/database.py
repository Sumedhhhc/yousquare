from motor.motor_asyncio import AsyncIOMotorClient
import os

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)
db = client["you_square_db"]

# Helper to convert ObjectId to str where needed
from bson import ObjectId

def oid_str(obj):
    if isinstance(obj, ObjectId):
        return str(obj)
    return obj
