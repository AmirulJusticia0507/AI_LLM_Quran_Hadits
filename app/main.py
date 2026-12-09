from contextlib import asynccontextmanager
import time
from collections import defaultdict
from fastapi import FastAPI, HTTPException, Request, Depends, Path, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
import json
import os
import re

from app.models.schemas import ChatRequest, QuranVerseRequest, HadithRequest, ProviderSwitch, HadithSearchRequest
from app.api.quran import QuranAPI
from app.api.hadith import HadithAPI
from app.api.reference_store import ReferenceStore, resolve_mode
from app.api.matan import MatanAPI, BookId
from app.api.chat_store import ChatStore
from app.api.visits import router as visits_router
from app.llm.factory import get_llm
from app.llm.guardrails import evaluate_response_guardrails, safe_refusal_message

load_dotenv()

llm = None
llm_provider = os.getenv("LLM_PROVIDER", "ollama")


@asynccontextmanager
async def lifespan(app: FastAPI):
    global llm
    try:
        llm = get_llm()
    except Exception as e:
        print(f"Warning: LLM tidak tersedia: {e}")
    yield


app = FastAPI(
    title="AI LLM Qur'an & Hadits",
    description="Sistem Integrasi LLM dengan API Al-Qur'an dan Hadits",
    version="1.1.0",
    lifespan=lifespan,
)

allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
app.include_router(visits_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SessionManager:
    """In-memory session store with TTL auto-cleanup."""

    def __init__(self, ttl_seconds: int = 1800):
        self.sessions: dict[str, list[dict]] = defaultdict(list)
        self.last_active: dict[str, float] = {}
        self.ttl = ttl_seconds

    def get_history(self, session_id: str) -> list[dict]:
        self._cleanup()
        self.last_active[session_id] = time.time()
        return self.sessions[session_id]

    def add_message(self, session_id: str, message: dict):
        self.sessions[session_id].append(message)
        self.last_active[session_id] = time.time()

    def clear(self, session_id: str):
        self.sessions.pop(session_id, None)
        self.last_active.pop(session_id, None)

    def _cleanup(self):
        now = time.time()
        expired = [sid for sid, ts in self.last_active.items() if now - ts > self.ttl]
        for sid in expired:
            self.sessions.pop(sid, None)
            self.last_active.pop(sid, None)


session_mgr = SessionManager()
reference_store = ReferenceStore()
quran_api = QuranAPI(store=reference_store)
hadith_api = HadithAPI(store=reference_store)
matan_api = MatanAPI()
chat_store = ChatStore(os.getenv("CHAT_DB_PATH", "data/chat.sqlite3"))


@app.get("/api/matan/{kitab}")
async def browse_matan(kitab: BookId, q: str = Query("", max_length=150),
                       bab: int | None = Query(None, ge=1, le=16),
                       page: int = Query(1, ge=1, le=1000)):
    try:
        return await matan_api.browse(kitab, q, bab, page)
    except Exception:
        raise HTTPException(status_code=502, detail="Teks kitab belum dapat dimuat dari sumber. Silakan coba lagi.")

# --- Rate limiting sederhana (sliding window in-memory, per IP) ---
RATE_LIMIT = int(os.getenv("CHAT_RATE_LIMIT", "30"))
RATE_WINDOW = 60


async def rate_limit(request: Request):
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    if not chat_store.allow_rate(f"chat:{ip}", now, RATE_WINDOW, RATE_LIMIT):
        raise HTTPException(
            status_code=429,
            detail="Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
        )


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "llm_configured": llm is not None,
        "llm_provider": llm_provider,
        "llm_model": getattr(llm, "model_name", getattr(llm, "model", None)),
        "reference_mode": resolve_mode(),
        "reference_db_present": reference_store.exists,
    }


@app.get("/api/reference/status")
async def reference_status():
    return {"mode": resolve_mode(), **reference_store.stats()}


@app.get("/")
async def root():
    return {
        "message": "AI LLM Qur'an & Hadits API",
        "version": "1.1.0",
        "docs": "/docs",
    }


@app.post("/api/chat", dependencies=[Depends(rate_limit)])
async def chat(req: ChatRequest):
    if not llm:
        raise HTTPException(
            status_code=503,
            detail="LLM belum dikonfigurasi. Silakan atur API key GripHub/Gemini di backend atau jalankan Ollama.",
        )
    try:
        history = session_mgr.get_history(req.session_id)
        response = await llm.chat(req.message, history=history, session_id=req.session_id, language=req.language)
        sources = getattr(llm, "last_sources", None)
        guardrail = evaluate_response_guardrails(response, sources=sources, language=req.language)
        if not guardrail.passed:
            response = safe_refusal_message(req.language)
        return {
            "status": "success",
            "response": response,
            "session_id": req.session_id,
            "guardrail": guardrail.to_dict(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat/stream", dependencies=[Depends(rate_limit)])
async def chat_stream(req: ChatRequest):
    if not llm:
        raise HTTPException(
            status_code=503,
            detail="LLM belum dikonfigurasi. Silakan atur API key GripHub/Gemini di backend atau jalankan Ollama.",
        )
    if not hasattr(llm, "chat_stream"):
        raise HTTPException(
            status_code=501,
            detail="Streaming tidak didukung oleh provider LLM saat ini.",
        )

    async def event_generator():
        current_llm = llm
        kwargs = {"session_id": req.session_id, "language": req.language}
        if llm_provider == "griphub":
            kwargs["history"] = session_mgr.get_history(req.session_id)
        chat_store.add_message(req.session_id, "user", req.message)
        answer = ""
        sources = []
        buffered = []
        async for chunk in current_llm.chat_stream(req.message, **kwargs):
            try:
                event = json.loads(chunk)
                if event.get("type") == "token":
                    answer += event.get("text", "")
                elif event.get("type") == "sources":
                    sources.extend(event.get("sources", []))
            except (TypeError, json.JSONDecodeError):
                pass
            buffered.append(chunk)
        # A provider may write a citation-looking claim without ever opening a
        # source or may mix verified sources with fabricated citations.
        guardrail = evaluate_response_guardrails(answer, sources=sources, language=req.language)
        if not guardrail.passed:
            answer = safe_refusal_message(req.language)
            buffered = [
                json.dumps({"type": "token", "text": answer}),
                json.dumps({"type": "guardrail", **guardrail.to_dict()}),
                json.dumps({"type": "done"}),
            ]
        else:
            done_event = json.dumps({"type": "done"})
            guardrail_event = json.dumps({"type": "guardrail", **guardrail.to_dict()})
            if buffered and buffered[-1] == done_event:
                buffered.insert(-1, guardrail_event)
            else:
                buffered.append(guardrail_event)
        for chunk in buffered:
            yield f"data: {chunk}\n\n"
        if answer:
            chat_store.add_message(req.session_id, "assistant", answer, sources)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/chat/sessions/{session_id}/share")
async def share_chat(session_id: str):
    slug = chat_store.share(session_id)
    if not slug:
        raise HTTPException(status_code=404, detail="Sesi chat tidak ditemukan.")
    return {"slug": slug}


@app.delete("/api/chat/sessions/{session_id}/share")
async def unshare_chat(session_id: str):
    if not chat_store.unshare(session_id):
        raise HTTPException(status_code=404, detail="Sesi chat tidak ditemukan.")
    return {"status": "success"}


@app.get("/api/chat/shared/{slug}")
async def get_shared_chat(slug: str):
    shared = chat_store.public_chat(slug)
    if not shared:
        raise HTTPException(status_code=404, detail="Tautan chat tidak ditemukan atau tidak bersifat publik.")
    return shared


@app.get("/api/chat/explore")
async def explore_shared_chats(limit: int = Query(20, ge=1, le=50)):
    return {"chats": chat_store.explore(limit)}


@app.get("/api/chat/sessions")
async def list_chat_sessions(limit: int = Query(50, ge=1, le=100)):
    return {"sessions": chat_store.sessions(limit)}


@app.get("/api/chat/sessions/{session_id}")
async def get_chat_session(session_id: str):
    session = chat_store.session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Sesi chat tidak ditemukan.")
    return session


@app.post("/api/quran/verse")
async def get_quran_verse(req: QuranVerseRequest):
    result = await quran_api.get_verse(surah=req.surah, ayat=req.ayat)
    if result["status"] == "error":
        raise HTTPException(status_code=404, detail=result["message"])
    return result


@app.get("/api/quran/surah/{surah}")
async def get_surah(surah: int = Path(..., ge=1, le=114)):
    result = await quran_api.get_surah(surah)
    if result["status"] == "error":
        raise HTTPException(status_code=502, detail=result["message"])
    return result


def _gemini_available() -> bool:
    key = os.getenv("GEMINI_API_KEY", "")
    return bool(key) and key != "your_api_key_here"


@app.get("/api/llm/providers")
async def list_providers():
    return {
        "active": llm_provider,
        "configured": llm is not None,
        "providers": [
            {"id": "ollama", "name": "Ollama (Lokal)", "available": True},
            {"id": "gemini", "name": "Gemini (Cloud)", "available": _gemini_available()},
            {"id": "griphub", "name": f"GripHub Router ({os.getenv('GRIPHUB_MODEL', 'model belum dipilih')})", "available": bool(os.getenv("GRIPHUB_API_KEY", "").strip()) and bool(os.getenv("GRIPHUB_MODEL", "").strip())},
        ],
    }


@app.post("/api/llm/provider")
async def switch_provider(req: ProviderSwitch):
    global llm, llm_provider
    if req.provider == "gemini" and not _gemini_available():
        raise HTTPException(status_code=400, detail="GEMINI_API_KEY belum diisi di .env")
    prev = os.getenv("LLM_PROVIDER")
    os.environ["LLM_PROVIDER"] = req.provider
    try:
        new_llm = get_llm()
    except Exception as e:
        if prev is None:
            os.environ.pop("LLM_PROVIDER", None)
        else:
            os.environ["LLM_PROVIDER"] = prev
        raise HTTPException(status_code=400, detail=str(e))
    llm = new_llm
    llm_provider = req.provider
    return {"status": "success", "active": req.provider}


@app.post("/api/quran/tafsir")
async def get_quran_tafsir(req: QuranVerseRequest):
    result = await quran_api.get_tafsir(surah=req.surah, ayat=req.ayat)
    if result["status"] == "error":
        raise HTTPException(status_code=404, detail=result["message"])
    return result


@app.post("/api/quran/asbabun-nuzul")
async def get_quran_asbabun_nuzul(req: QuranVerseRequest):
    result = await quran_api.get_asbabun_nuzul(surah=req.surah, ayat=req.ayat)
    if result["status"] == "error":
        raise HTTPException(status_code=404, detail=result["message"])
    return result


@app.get("/api/quran/search")
async def search_quran(q: str):
    result = await quran_api.search_verse(q)
    return result


@app.post("/api/hadith")
async def get_hadith(req: HadithRequest):
    result = await hadith_api.get_hadith(kitab=req.kitab, nomor=req.nomor)
    if result["status"] == "error":
        raise HTTPException(status_code=404, detail=result["message"])
    return result


@app.post("/api/hadith/search", dependencies=[Depends(rate_limit)])
async def search_hadith(req: HadithSearchRequest):
    result = await hadith_api.search_hadith(
        kitab=req.kitab, keyword=req.keyword, max_pages=req.max_pages
    )
    if result["status"] == "error":
        raise HTTPException(status_code=404, detail=result["message"])
    return result


@app.get("/api/doa")
async def get_all_doa():
    import json
    from pathlib import Path
    p = Path("data/hisnul-muslim.json")
    if p.is_file():
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return []


@app.get("/api/doa/{doa_id}")
async def get_doa_by_id(doa_id: int):
    import json
    from pathlib import Path
    p = Path("data/hisnul-muslim.json")
    if p.is_file():
        with open(p, "r", encoding="utf-8") as f:
            items = json.load(f)
            for item in items:
                if item.get("id") == doa_id:
                    return {"status": "success", "data": item}
    raise HTTPException(status_code=404, detail="Doa tidak ditemukan")

