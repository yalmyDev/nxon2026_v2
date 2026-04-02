from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import openai
import os

from rag import build_rag_context, is_rag_ready

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── AI 클라이언트 ──────────────────────────────────────
# [현재] OpenAI API
# client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
# MODEL  = "gpt-3.5-turbo"

# [Ollama 교체 시]
# client = openai.OpenAI(base_url="http://192.168.0.74:8000/rag/ask", api_key="ollama")
# MODEL  = "codellama"

# [remote qwen호출]
client = openai.OpenAI(
    api_key="YOUR_API_KEY",  # 로컬 호스팅일 경우 아무 값이나 넣어도 무방
    base_url="http://192.168.0.74:8000/rag/ask",  # vLLM 또는 Ollama의 API 주소
)


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    system_message: str = ""
    history: list[Message] = []


@app.get("/")
def health_check():
    return {"status": "ok", "model": MODEL, "rag_ready": is_rag_ready()}


@app.post("/api/chat")
async def chat(req: ChatRequest):
    base_system = req.system_message.strip() or (
        "당신은 사내 코드베이스를 잘 아는 AI 코딩 어시스턴트입니다. "
        "JavaScript, TypeScript, Python 코드에 대한 질문에 친절하고 정확하게 답변해주세요."
    )

    # RAG 컨텍스트 붙이기
    rag_context = build_rag_context(req.message)
    system_content = (
        (base_system + "\n\n" + rag_context) if rag_context else base_system
    )

    messages = [{"role": "system", "content": system_content}]
    for msg in req.history[-10:]:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": req.message})

    response = client.chat.completions.create(
        model=MODEL,
        messages=messages,
        max_tokens=1500,
        temperature=0.7,
    )
    return {
        "answer": response.choices[0].message.content,
        "rag_used": bool(rag_context),
    }


@app.get("/api/rag/status")
def rag_status():
    ready = is_rag_ready()
    return {
        "ready": ready,
        "message": "RAG 준비 완료" if ready else "ingest.py를 먼저 실행해주세요",
    }
