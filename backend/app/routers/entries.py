"""하루 기록(entries)과 자기개발 항목(activities) API.

저장은 날짜 기준 PUT 하나로 처리한다: 기록이 없으면 만들고, 있으면 고치며,
활동 목록은 보낸 내용으로 통째로 교체한다. 화면에서는 "저장" 한 번이면 끝난다.
"""
import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import get_current_user
from app.models import Activity, Entry, User
from app.schemas import CategoryOut, EntryIn, EntryOut, EntrySummary

router = APIRouter(prefix="/api", tags=["entries"])

MAX_RANGE_DAYS = 366


def _get_entry(db: Session, user: User, day: dt.date) -> Entry | None:
    return db.scalar(
        select(Entry)
        .where(Entry.user_id == user.id, Entry.date == day)
        .options(selectinload(Entry.activities))
    )


@router.get("/entries", response_model=list[EntrySummary])
def list_entries(
    from_: dt.date = Query(alias="from"),
    to: dt.date = Query(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """기간 안의 기록 요약 (캘린더용). 기간은 최대 366일."""
    if to < from_:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "to는 from보다 같거나 뒤여야 합니다")
    if (to - from_).days > MAX_RANGE_DAYS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"기간은 최대 {MAX_RANGE_DAYS}일입니다")

    activity_count = (
        select(func.count(Activity.id)).where(Activity.entry_id == Entry.id).scalar_subquery()
    )
    rows = db.execute(
        select(Entry.date, Entry.mood, Entry.diary, activity_count)
        .where(Entry.user_id == user.id, Entry.date >= from_, Entry.date <= to)
        .order_by(Entry.date)
    ).all()
    return [
        EntrySummary(date=d, mood=m, has_diary=bool(diary and diary.strip()), activity_count=c)
        for d, m, diary, c in rows
    ]


@router.get("/entries/{day}", response_model=EntryOut)
def get_entry(day: dt.date, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    entry = _get_entry(db, user, day)
    if entry is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "이 날짜의 기록이 없습니다")
    return entry


@router.put("/entries/{day}", response_model=EntryOut)
def save_entry(
    day: dt.date,
    body: EntryIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _get_entry(db, user, day)
    if entry is None:
        entry = Entry(user_id=user.id, date=day)
        db.add(entry)

    entry.diary = body.diary
    entry.mood = body.mood
    entry.tomorrow_task = body.tomorrow_task.strip()
    # 활동 목록 통째로 교체 (빠진 항목은 delete-orphan으로 삭제됨)
    entry.activities = [
        Activity(category=a.category, amount=a.amount, unit=a.unit, memo=a.memo, sort_order=i)
        for i, a in enumerate(body.activities)
    ]
    # 활동만 바뀐 경우에도 수정 시각이 갱신되도록 직접 넣는다
    entry.updated_at = dt.datetime.now(dt.timezone.utc)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/entries/{day}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(day: dt.date, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    entry = _get_entry(db, user, day)
    if entry is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "이 날짜의 기록이 없습니다")
    db.delete(entry)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/categories", response_model=list[CategoryOut])
def recent_categories(
    limit: int = Query(default=12, ge=1, le=50),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """최근에 쓴 (카테고리, 단위) 조합. 최근에 쓴 것부터."""
    last_used = func.max(Entry.date)
    rows = db.execute(
        select(Activity.category, Activity.unit)
        .join(Entry, Activity.entry_id == Entry.id)
        .where(Entry.user_id == user.id)
        .group_by(Activity.category, Activity.unit)
        .order_by(last_used.desc(), func.count(Activity.id).desc())
        .limit(limit)
    ).all()
    return [CategoryOut(category=c, unit=u) for c, u in rows]
