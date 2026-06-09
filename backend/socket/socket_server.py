import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from socketio import AsyncServer
from socketio import ASGIApp
from backend.database import db
from backend.services.personality_service import build_personality_prompt, get_personality_by_user
from backend.services.ollama_service import generate_response
from backend.services.chat_service import save_message, get_conversation_history
from bson import ObjectId
from typing import Optional
import random
from datetime import datetime

sio = AsyncServer(async_mode="asgi", cors_allowed_origins="*")

# create a FastAPI instance for HTTP routes (separate from the final ASGI app)
fastapi_app = FastAPI()
fastapi_app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# simple health check on the FastAPI app
@fastapi_app.get("/health")
async def health():
    return {"status": "ok"}

# create the combined ASGI app that serves both Socket.IO and the FastAPI app
app = ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path="socket.io")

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

@fastapi_app.on_event("startup")
async def startup():
    print("Socket server starting")
    # start demo simulator
    # asyncio.create_task(demo_simulator())


def try_obj_id(val: Optional[str]):
    if not val:
        return None
    try:
        return ObjectId(val)
    except Exception:
        return None

@sio.event
async def connect(sid, environ, auth=None):
    print('=== CLIENT CONNECTED ===', sid)
    origin = environ.get('HTTP_ORIGIN') or environ.get('origin')
    remote = environ.get('REMOTE_ADDR')
    print("connect", sid, "origin=", origin, "remote=", remote)
    # notify the connected client
    try:
        await sio.emit("connected", {"message": "connected"}, room=sid)
        print("emitted 'connected' to", sid)
    except Exception as e:
        print("Error emitting connected event:", e)

@sio.event
async def join(sid, data):
    # data expected: {user_id: "..."} 
    user_id = data.get("user_id") if isinstance(data, dict) else None
    if user_id:
        await sio.save_session(sid, {"user_id": user_id})
        await sio.enter_room(sid, user_id)
        connected_users.setdefault(user_id, set()).add(sid)
        print(f"SID {sid} joined room {user_id}")
        print(f"[SOCKET] user joined room {user_id}")
        # set user online in DB and emit presence_update
        try:
            obj = try_obj_id(user_id)
            if obj:
                await db.users.update_one({"_id": obj}, {"$set": {"online": True}})
            else:
                await db.users.update_one({"_id": user_id}, {"$set": {"online": True}})
        except Exception as e:
            print('Failed to set online in DB', e)
        try:
            await sio.emit('presence_update', {"user_id": user_id, "online": True})
        except Exception as e:
            print('Failed to emit presence_update', e)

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
                # set offline
                try:
                    obj = try_obj_id(user_id)
                    if obj:
                        await db.users.update_one({"_id": obj}, {"$set": {"online": False}})
                    else:
                        await db.users.update_one({"_id": user_id}, {"$set": {"online": False}})
                except Exception as e:
                    print('Failed to set offline in DB', e)
                try:
                    await sio.emit('presence_update', {"user_id": user_id, "online": False})
                except Exception as e:
                    print('Failed to emit presence_update', e)
            else:
                connected_users[user_id] = connected_users[user_id]
    print("disconnect", sid)

@sio.event
async def send_message(sid, data):
    print('=== SEND_MESSAGE EVENT ===')
    print(data)
    print(f"[SOCKET] send_message received: sender={data.get('sender_id')} receiver={data.get('receiver_id')} conversation_id={data.get('conversation_id')}")

    # Ensure timestamp; treat incoming as non-AI unless explicitly marked
    await save_message({**data, "is_ai": data.get("is_ai", False)})

    # emit to room of receiver (client should join a room named by their user id)
    await sio.emit("receive_message", data, room=data.get("receiver_id"))

    # If receiver is a user id, check ai_enabled
    receiver_id = data.get("receiver_id")
    print('[AI] receiver_id =', receiver_id)
    obj_id = try_obj_id(receiver_id)
    user = None
    if obj_id:
        user = await db.users.find_one({"_id": obj_id})
    else:
        # fallback: maybe user lookup by string field 'id'
        user = await db.users.find_one({"_id": receiver_id})

    print('[AI] user found =', user)
    print('[AI] ai_enabled =', user.get('ai_enabled') if user else None)

    # also fetch sender user doc when available
    sender_id = data.get("sender_id")
    sender_obj = try_obj_id(sender_id)
    sender_user = None
    if sender_obj:
        sender_user = await db.users.find_one({"_id": sender_obj})
    else:
        sender_user = await db.users.find_one({"_id": sender_id})

    # If incoming message was AI-generated and the other side is not also AI-enabled, skip to avoid loops
    incoming_is_ai = bool(data.get("is_ai"))
    if incoming_is_ai and not (user and user.get("ai_enabled") and sender_user and sender_user.get("ai_enabled")):
        print('[AI] skipped because incoming message was AI-generated')
        return

    if user and user.get("ai_enabled"):
        try:
            print('[AI] entering generation block')
            # Load personality
            print('[AI] loading personality')
            profile = await get_personality_by_user(receiver_id)
            print('[AI] personality =', profile)

            # Load recent conversation history (newest first)
            history = await get_conversation_history(data.get("conversation_id"), limit=50)
            print('[AI] recent messages loaded, count=', len(history))

            # Count AI messages in history to enforce limit
            ai_count = sum(1 for m in history if m.get('is_ai'))
            print('[AI] ai_count =', ai_count)
            if ai_count >= 6:
                print('[AI] conversation limit reached')
                return

            # If both participants have AI enabled
            both_ai = bool(user.get('ai_enabled')) and bool(sender_user and sender_user.get('ai_enabled'))
            if both_ai:
                print('[AI] both users have ai enabled')

            # Build prompt with personality + rules to make replies short and natural
            name = profile.get('contact_name') if profile else None
            name = profile.get('name') if profile and profile.get('name') else (user.get('name') if user else 'User')
            bio = profile.get('bio') if profile else ''
            goals = profile.get('goals') if profile else ''
            clone_instructions = profile.get('clone_instructions') if profile else ''
            communication_style = profile.get('communication_style') if profile else ''
            decision_style = profile.get('decision_style') if profile else ''

            # gender from user document (small contextual signal)
            gender = user.get('gender') if user else None

            # gather trait keys flexibly
            traits = {}
            for t in ['patience','sarcasm','formality','helpfulness','anger','confidence','kindness','humor']:
                traits[t] = profile.get(t) if profile else None

            recent_text = ''
            for m in history[-50:]:
                sender_name = m.get('sender_name') or ''
                if not sender_name:
                    try:
                        obj = try_obj_id(m.get('sender_id'))
                        usr = await (db.users.find_one({'_id': obj}) if obj else db.users.find_one({'_id': m.get('sender_id')}))
                        sender_name = usr.get('name') if usr else m.get('sender_id')
                    except Exception:
                        sender_name = m.get('sender_id')
                recent_text += f"{sender_name}: {m.get('content')}\n"

            # Compose enhanced prompt
            prompt = f"You are the digital clone of {name}.\n\n"
            if gender:
                prompt += f"Gender: {gender}\n\n"
            prompt += f"User Bio:\n{bio}\n\n" if bio else ''
            prompt += f"Goals:\n{goals}\n\n" if goals else ''
            prompt += f"Communication Style:\n{communication_style}\n\n" if communication_style else ''
            prompt += f"Decision Style:\n{decision_style}\n\n" if decision_style else ''

            prompt += "Personality Traits:\n"
            for k, v in traits.items():
                prompt += f"{k.capitalize()}: {v}\n"
            prompt += "\nClone Instructions:\n" + (clone_instructions or '') + "\n\n"

            prompt += "Recent Conversation:\n" + recent_text + "\n"

            # Rules to enforce human-like short replies and natural endings
            prompt += (
                "Rules:\n"
                "* You are texting like a real person.\n"
                "* Keep replies short (1-3 sentences).\n"
                "* Do not force the conversation to continue.\n"
                "* Do not always ask another question.\n"
                "* If the topic is complete, naturally end the chat with a short closing (e.g., 'Sounds good 👍', 'Alright, talk later.').\n"
                "* Match the user's communication style.\n"
                "* If talking to another AI clone, gradually wrap up the conversation within a few messages.\n"
                "* Prefer short replies and avoid long essays.\n"
                "* Respond exactly as this person would, do not mention being an AI.\n"
                "* Do not rely on stereotypes related to gender. Prioritize actual personality traits, communication style, conversation history, and observed behavior over demographic signals.\n"
            )

            prompt += f"\nIncoming Message:\n{data.get('content')}\n\nGenerate only the reply."

            print('[AI] prompt built')
            print('[AI] calling ollama')
            print('[AI] generating reply')

            # Send to Qwen (Ollama)
            try:
                res = await generate_response(prompt)
                print('[AI] raw response =', res)
            except Exception as e:
                print('[AI] qwen error', e)
                res = None

            ai_text = ''
            if res:
                if isinstance(res, dict):
                    if res.get('response'):
                        ai_text = res.get('response')
                    elif res.get('results'):
                        first = res['results'][0] if isinstance(res.get('results'), list) and res.get('results') else {}
                        ai_text = first.get('content') or first.get('text') or str(res)
                    elif res.get('choices'):
                        ai_text = res.get('choices', [{}])[0].get('text', '')
                    elif res.get('text'):
                        ai_text = res.get('text')
                    else:
                        ai_text = str(res)
                else:
                    ai_text = str(res)

            print('[AI] extracted text =', ai_text)
            if not ai_text:
                print('[AI] EMPTY RESPONSE')
                try:
                    print('[AI] OLLAMA DIAGNOSTIC RES =', res)
                except Exception:
                    pass

            print('[AI] saving response')
            # Save AI message
            ai_msg = {
                "conversation_id": data.get("conversation_id"),
                "sender_id": receiver_id,
                "receiver_id": data.get("sender_id"),
                "content": ai_text,
                "is_ai": True,
                "timestamp": datetime.utcnow()
            }
            saved_ai = await save_message(ai_msg)
            print('[AI] saved message')

            # emit to both rooms so both participants see the AI-generated message
            try:
                await sio.emit("ai_reply", ai_msg, room=data.get("sender_id"))
                await sio.emit("ai_reply", ai_msg, room=receiver_id)
                print('[AI] emitted reply')
            except Exception as e:
                print('[AI] emit error', e)

        except Exception as e:
            print('[AI] processing error', e)

# To run server standalone
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
