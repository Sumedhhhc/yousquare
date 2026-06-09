import httpx
import os
from typing import Dict, Any

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")

async def generate_response(prompt: str, max_tokens: int = 256) -> Dict[str, Any]:
    payload = {
        "model": MODEL,
        "prompt": prompt,
        "max_tokens": max_tokens,
        "temperature": 0.6,
        "stream": False
    }
    print('[OLLAMA] sending request')
    print('[OLLAMA] model =', MODEL)
    async with httpx.AsyncClient(timeout=60) as client:
        r = await client.post(OLLAMA_URL, json=payload)
        r.raise_for_status()
        try:
            res = r.json()
            print('=== OLLAMA RAW RESPONSE ===')
            print(res)
            return res
        except Exception as e:
            text = await r.text()
            print('[OLLAMA] failed to parse json, text=', text)
            raise
