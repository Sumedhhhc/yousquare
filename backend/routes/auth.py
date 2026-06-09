from fastapi import APIRouter, HTTPException
from backend.models.schemas import UserCreate, ToggleAI
from backend.services.auth_service import create_user, verify_user, set_ai_enabled, get_user

router = APIRouter()

@router.post("/register")
async def register(u: UserCreate):
    user = await create_user(u.email, u.password, u.name, u.gender)
    return {"id": str(user["_id"]), "email": user["email"], "name": user["name"], "gender": user.get("gender")}

@router.post("/login")
async def login(u: UserCreate):
    user = await verify_user(u.email, u.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"id": str(user["_id"]), "email": user["email"], "name": user["name"], "ai_enabled": user.get("ai_enabled", False), "gender": user.get("gender")}

@router.post("/toggle-ai")
async def toggle_ai(t: ToggleAI):
    await set_ai_enabled(t.user_id, t.enabled)
    return {"ok": True}

@router.get("/user/{user_id}")
async def get_user_route(user_id: str):
    u = await get_user(user_id)
    if not u:
        raise HTTPException(status_code=404, detail="Not found")
    return {"id": str(u["_id"]), "email": u["email"], "name": u["name"], "ai_enabled": u.get("ai_enabled", False), "gender": u.get("gender")}
