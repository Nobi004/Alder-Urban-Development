"""News articles — bilingual press releases with slug-based public URLs."""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import can_view_drafts, ensure_can_publish, get_client_context, require_scope
from ..schemas import (
    NewsCreate,
    NewsOut,
    NewsPatch,
    NewsUpdateResponse,
    OkResponse,
)
from ...db.base import utcnow
from ...db.models import News, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/news", tags=["news"])

_NEWS_PATHS = ["/en/news", "/ar/news"]


def _out(row: News) -> NewsOut:
    return NewsOut.model_validate(row)


def _get_or_404(db: Session, news_id: str) -> News:
    row = db.get(News, news_id)
    if row is None:
        raise HTTPException(status_code=404, detail="News article not found")
    return row


@router.get("", response_model=list[NewsOut])
def list_news(
    db: Session = Depends(get_db),
    drafts: bool = Depends(can_view_drafts("news")),
) -> list[NewsOut]:
    query = select(News).order_by(
        News.published_at.desc().nullslast(), News.created_at.desc()
    )
    if not drafts:
        query = query.where(News.status == "published")
    rows = db.scalars(query).all()
    return [_out(row) for row in rows]


@router.post("", response_model=NewsOut, status_code=201)
def create_news(
    payload: NewsCreate,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("news", "edit")),
) -> NewsOut:
    existing = db.scalar(select(News).where(News.slug == payload.slug))
    if existing is not None:
        raise HTTPException(status_code=409, detail="Slug already exists")

    if payload.status == "published":
        ensure_can_publish(db, user, "news")
    row = News(**payload.model_dump())
    row.updated_by = user.id
    if row.status == "published":
        row.published_at = utcnow()
    db.add(row)
    db.flush()

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="news",
        entity_id=row.id,
        action="create",
        new_value={"slug": row.slug, "title_en": row.title_en, "status": row.status},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    db.refresh(row)

    if row.status == "published":
        background.add_task(notify_next_revalidate, _NEWS_PATHS)
    return _out(row)


@router.get("/{news_id}", response_model=NewsOut)
def get_news(
    news_id: str,
    db: Session = Depends(get_db),
    drafts: bool = Depends(can_view_drafts("news")),
) -> NewsOut:
    row = _get_or_404(db, news_id)
    if row.status != "published" and not drafts:
        raise HTTPException(status_code=404, detail="News article not found")
    return _out(row)


@router.put("/{news_id}", response_model=NewsUpdateResponse)
def update_news(
    news_id: str,
    payload: NewsPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("news", "edit")),
) -> NewsUpdateResponse:
    row = _get_or_404(db, news_id)
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("status", row.status) != row.status:
        ensure_can_publish(db, user, "news")

    if not changes:
        return NewsUpdateResponse(news=_out(row), updated_fields=[])

    if "slug" in changes:
        existing = db.scalar(select(News).where(News.slug == changes["slug"], News.id != news_id))
        if existing is not None:
            raise HTTPException(status_code=409, detail="Slug already exists")

    ip, user_agent = get_client_context(request)
    updated_fields: list[str] = []
    was_published = row.status == "published"
    for field, new_value in changes.items():
        old_value = getattr(row, field)
        if old_value == new_value:
            continue
        setattr(row, field, new_value)
        updated_fields.append(field)
        if field == "status":
            row.published_at = utcnow() if new_value == "published" else None
            action = "publish" if new_value == "published" else "unpublish"
        else:
            action = "update"
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="news",
            entity_id=row.id,
            action=action,
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    if updated_fields:
        row.updated_by = user.id
        row.updated_at = utcnow()
        db.commit()

    now_published = row.status == "published"
    if updated_fields and (was_published or now_published):
        background.add_task(notify_next_revalidate, _NEWS_PATHS)

    return NewsUpdateResponse(news=_out(row), updated_fields=updated_fields)


@router.delete("/{news_id}", response_model=OkResponse)
def delete_news(
    news_id: str,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("news", "delete")),
) -> OkResponse:
    row = _get_or_404(db, news_id)
    was_published = row.status == "published"

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="news",
        entity_id=row.id,
        action="delete",
        old_value={"slug": row.slug, "title_en": row.title_en},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.delete(row)
    db.commit()
    if was_published:
        background.add_task(notify_next_revalidate, _NEWS_PATHS)
    return OkResponse()
