Backend for You²

Run:

# create venv
python -m venv .venv; .venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000

Socket server:
uvicorn backend.socket.socket_server:app --reload --port 8001

Environment variables:
MONGO_URL
OLLAMA_URL
OLLAMA_MODEL
