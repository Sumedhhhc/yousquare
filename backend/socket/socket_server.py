import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from socketio import AsyncServer
from socketio import ASGIApp
from backend.database import db
from backend.services.personality_service import build_personality_prompt
from backend.services.ollama_service import generate_response
from backend.services.chat_service import save_message, get_conversation_history
from bson import ObjectId
from typing import Optional
import random

sio = AsyncServer(async_mode="asgi", cors_allowed_origins="*")
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

asgi_app = ASGIApp(sio)

connected_users = {}  # user_id -> set of sids

async def demo_simulator():
    while True:
        try:
            # iterate users
            for user_id, sids in list(connected_users.items()):
                # if only the user is connected (no external), simulate an incoming message
                if len(sids) <= 1:
                    # choose a demo contact name
                    contact = random.choice(["Rahul", "Sneha", "Boss", "Mom"])
                    conversation_id = f"{user_id}_{contact}"
                    content = random.choice([
                        "Hey, how's it going?",
                        "Can you review the doc I sent?",
                        "Call me when you're free.",
                        "Did you see the news today?"
                    ])
                    msg = {"conversation_id": conversation_id, "sender_id": contact, "receiver_id": user_id, "content": content, "is_ai": False}
                    await save_message(msg)
                    # emit to user's room
                    await sio.emit("receive_message", msg, room=user_id)
                    # If user has AI enabled, trigger AI reply
                    obj_id = try_obj_id(user_id)
                    user = None
                    if obj_id:
                        user = await db.users.find_one({"_id": obj_id})
                    else:
                        user = await db.users.find_one({"_id": user_id})
                    if user and user.get("ai_enabled"):
                        history = await get_conversation_history(conversation_id)
                        prompt = await build_personality_prompt(user_id, "Friend", history)
                        res = await generate_response(prompt)
                        ai_text = ""
                        if isinstance(res, dict):
                            if res.get("results"):
                                ai_text = res["results"][0].get("content") or str(res)
                            elif res.get("choices"):
                                ai_text = res.get("choices", [{}])[0].get("text", "")
                            else:
                                ai_text = str(res)
                        else:
                            ai_text = str(res)
                        ai_msg = {"conversation_id": conversation_id, "sender_id": user_id, "receiver_id": contact, "content": ai_text, "is_ai": True}
                        await save_message(ai_msg)
                        await sio.emit("ai_reply", ai_msg, room=user_id)
            await asyncio.sleep(random.randint(20, 40))
        except asyncio.CancelledError:
            break
        except Exception as e:
            print('Demo simulator error', e)
            await asyncio.sleep(5)

@app.on_event("startup")
async def startup():
    print("Socket server starting")
    # start demo simulator
    asyncio.create_task(demo_simulator())

# Mount socket app on /ws
app.mount("/ws", asgi_app)

def try_obj_id(val: Optional[str]):
    if not val:
        return None
    try:
        return ObjectId(val)
    except Exception:
        return None

@sio.event
async def connect(sid, environ, auth=None):
    print("connect", sid)

@sio.event
async def join(sid, data):
    # data expected: {user_id: "..."} 
    user_id = data.get("user_id") if isinstance(data, dict) else None
    if user_id:
        await sio.save_session(sid, {"user_id": user_id})
        await sio.enter_room(sid, user_id)
        connected_users.setdefault(user_id, set()).add(sid)
        print(f"SID {sid} joined room {user_id}")

@sio.event
async def disconnect(sid):
    # try to remove from room
    sess = await sio.get_session(sid)
    if sess:
        user_id = sess.get("user_id")
        if user_id and user_id in connected_users:
            connected_users[user_id].discard(sid)
            if len(connected_users[user_id]) == 0:
                del connected_users[user_id]
            else:
                connected_users[user_id] = connected_users[user_id]
    print("disconnect", sid)

@sio.event
async def send_message(sid, data):
    # data: {conversation_id, sender_id, receiver_id, content}
    # Ensure timestamp
    await save_message({**data, "is_ai": False})

    # emit to room of receiver (client should join a room named by their user id)
    await sio.emit("receive_message", data, room=data.get("receiver_id"))

    # If receiver is a user id, check ai_enabled
    receiver_id = data.get("receiver_id")
    obj_id = try_obj_id(receiver_id)
    user = None
    if obj_id:
        user = await db.users.find_one({"_id": obj_id})
    else:
        # fallback: maybe user lookup by string field 'id'
        user = await db.users.find_one({"_id": receiver_id})

    if user and user.get("ai_enabled"):
        # fetch conversation history
        history = await get_conversation_history(data.get("conversation_id"))
        prompt = await build_personality_prompt(receiver_id, data.get("relationship", "Friend"), history)
        res = await generate_response(prompt)
        # Ollama response parsing (adjust if your Ollama returns different shape)
        ai_text = ""
        if isinstance(res, dict):
            # Ollama's response might be in 'results' or 'choices' depending on version
            if res.get("results"):
                # common Ollama structure
                ai_text = res["results"][0].get("content") or str(res)
            elif res.get("choices"):
                ai_text = res.get("choices", [{}])[0].get("text", "")
            else:
                ai_text = str(res)
        else:
            ai_text = str(res)

        ai_msg = {"conversation_id": data.get("conversation_id"), "sender_id": receiver_id, "receiver_id": data.get("sender_id"), "content": ai_text, "is_ai": True}
        saved_ai = await save_message(ai_msg)
        # record activity log
        try:
            await db.activity_logs.insert_one({"user_id": receiver_id, "action": "ai_reply", "detail": ai_text, "timestamp": saved_ai.get("timestamp")})
        except Exception:
            pass
        # emit to both rooms so both participants see the AI-generated message
        await sio.emit("ai_reply", ai_msg, room=data.get("sender_id"))
        await sio.emit("ai_reply", ai_msg, room=receiver_id)

# To run server standalone
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
