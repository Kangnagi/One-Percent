"""FastAPI 앱 진입점.

실행: (backend 폴더에서) uvicorn app.main:app --reload
API 문서: http://localhost:8000/docs
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, entries

app = FastAPI(title="하루 기록 API", version="0.1.0")

# 앱 화면(Capacitor: https://localhost, Electron, 개발 서버 등)에서 API를 부를 수 있게 허용.
# 인증은 쿠키가 아니라 Authorization 헤더라서 allow_credentials는 필요 없다.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(entries.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}
