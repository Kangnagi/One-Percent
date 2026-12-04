"""API 요청·응답 형식 (Pydantic). 입력값 검사도 여기서 한다."""
import datetime as dt
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# ---------- 인증 ----------
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)

    @field_validator("password")
    @classmethod
    def _bcrypt_limit(cls, v: str) -> str:
        # bcrypt는 72바이트까지만 쓴다 (한글은 글자당 3바이트)
        if len(v.encode("utf-8")) > 72:
            raise ValueError("비밀번호가 너무 깁니다 (72바이트 이하)")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- 기록 ----------
class ActivityIn(BaseModel):
    category: str = Field(min_length=1, max_length=50)
    amount: float = Field(default=0, ge=0)
    unit: str = Field(default="", max_length=20)
    memo: str = Field(default="", max_length=500)

    @field_validator("category", "unit", "memo")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


class ActivityOut(ActivityIn):
    model_config = ConfigDict(from_attributes=True)

    id: int


class EntryIn(BaseModel):
    """PUT /api/entries/{date} 본문. 활동 목록은 통째로 교체된다."""

    diary: str = Field(default="", max_length=20000)
    mood: int | None = Field(default=None, ge=1, le=5)
    tomorrow_task: str = Field(default="", max_length=200)
    activities: list[ActivityIn] = Field(default_factory=list, max_length=30)


class EntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    date: dt.date
    diary: str
    mood: int | None
    tomorrow_task: str
    activities: list[ActivityOut]
    created_at: datetime
    updated_at: datetime


class EntrySummary(BaseModel):
    """캘린더 표시용 요약."""

    date: dt.date
    mood: int | None
    has_diary: bool
    activity_count: int


class CategoryOut(BaseModel):
    """최근에 쓴 카테고리·단위 (입력 화면 빠른 선택 버튼용)."""

    category: str
    unit: str
