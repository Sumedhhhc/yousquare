from fastapi import APIRouter, HTTPException
from backend.models.schemas import PersonalityCreate
from backend.services.personality_service import create_personality, get_personality_by_user

router = APIRouter()

@router.post("/personality")
async def create_personality_route(p: PersonalityCreate):
    doc = p.dict()
    res = await create_personality(doc)
    return {"id": str(res["_id"])}

@router.get("/personality/{user_id}")
async def get_personality(user_id: str):
    doc = await get_personality_by_user(user_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return doc
