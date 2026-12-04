"""DB 테이블 정의: users, entries(하루 기록), activities(자기개발 항목)."""
import datetime as dt
from datetime import datetime, timezone

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    entries: Mapped[list["Entry"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class Entry(Base):
    """하루치 기록. 한 사용자는 날짜마다 하나의 기록만 가진다."""

    __tablename__ = "entries"
    __table_args__ = (UniqueConstraint("user_id", "date", name="uq_entries_user_date"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    date: Mapped[dt.date] = mapped_column(Date, index=True)
    diary: Mapped[str] = mapped_column(Text, default="")            # 있었던 일 + 기분/생각
    mood: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1(나쁨)~5(좋음)
    tomorrow_task: Mapped[str] = mapped_column(String(200), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user: Mapped[User] = relationship(back_populates="entries")
    activities: Mapped[list["Activity"]] = relationship(
        back_populates="entry",
        cascade="all, delete-orphan",
        order_by="Activity.sort_order",
    )


class Activity(Base):
    """자기개발 항목 하나. 못 한 날은 amount=0, memo에 이유를 적는다."""

    __tablename__ = "activities"

    id: Mapped[int] = mapped_column(primary_key=True)
    entry_id: Mapped[int] = mapped_column(ForeignKey("entries.id", ondelete="CASCADE"), index=True)
    category: Mapped[str] = mapped_column(String(50), index=True)  # 공부, 운동, 영어 …
    amount: Mapped[float] = mapped_column(Float, default=0)
    unit: Mapped[str] = mapped_column(String(20), default="")      # 시간, 분, 개, 쪽 …
    memo: Mapped[str] = mapped_column(String(500), default="")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)    # 화면에 보이는 순서

    entry: Mapped[Entry] = relationship(back_populates="activities")
