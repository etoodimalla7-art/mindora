"""Public website endpoints for verified reviews, analytics events & newsletter waitlist."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select

from app.api.deps import CurrentUserId, SessionDep
from app.models.site_engagement import NewsletterSubscriber, Review, SiteEvent
from app.services.event_bus import event_bus

router = APIRouter()


class PublicReviewOut(BaseModel):
    id: uuid.UUID
    author_name: str
    track: str
    rating: int
    comment: str
    created_at: datetime


class PublicReviewsListOut(BaseModel):
    items: list[PublicReviewOut]
    total: int
    average_rating: float | None = None


class ReviewSubmitRequest(BaseModel):
    author_name: str = Field(min_length=2, max_length=120)
    track: str = Field(min_length=2, max_length=120)
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=2000)


class ReviewSubmitOut(BaseModel):
    id: uuid.UUID
    status: str
    message: str


class SiteEventCreate(BaseModel):
    event_type: str = Field(
        min_length=2,
        max_length=64,
        pattern=r"^(page_view|apk_download|cta_click|ios_waitlist|social_click|review_submit)$",
    )
    page: str = Field(default="/", min_length=1, max_length=255)
    referrer: str | None = Field(default=None, max_length=512)
    locale: str = Field(default="fr", max_length=16)
    metadata: dict[str, Any] = Field(default_factory=dict)


class SiteEventOut(BaseModel):
    id: uuid.UUID
    ok: bool = True


class NewsletterSubscribeRequest(BaseModel):
    email: EmailStr
    source: str = Field(
        default="footer",
        pattern=r"^(footer|ios_waitlist|download_section)$",
    )
    locale: str = Field(default="fr", max_length=16)


class NewsletterSubscribeOut(BaseModel):
    id: uuid.UUID
    email: str
    source: str
    status: str
    message: str


@router.get("/reviews/public", response_model=PublicReviewsListOut)
async def list_public_reviews(session: SessionDep) -> PublicReviewsListOut:
    """Return ONLY approved reviews for the public website (empty list when none)."""
    stmt = (
        select(Review)
        .where(Review.status == "approved")
        .order_by(Review.created_at.desc())
        .limit(50)
    )
    rows = (await session.execute(stmt)).scalars().all()
    avg_rating = None
    if rows:
        avg_val = (
            await session.execute(
                select(func.avg(Review.rating)).where(Review.status == "approved")
            )
        ).scalar_one_or_none()
        if avg_val is not None:
            avg_rating = round(float(avg_val), 2)
    return PublicReviewsListOut(
        items=[
            PublicReviewOut(
                id=r.id,
                author_name=r.author_name,
                track=r.track,
                rating=r.rating,
                comment=r.comment,
                created_at=r.created_at,
            )
            for r in rows
        ],
        total=len(rows),
        average_rating=avg_rating,
    )


async def _create_review(
    *,
    session: SessionDep,
    payload: ReviewSubmitRequest,
    user_id: uuid.UUID | None,
) -> ReviewSubmitOut:
    row = Review(
        user_id=user_id,
        author_name=payload.author_name.strip(),
        track=payload.track.strip(),
        rating=payload.rating,
        comment=payload.comment.strip(),
        status="pending",
    )
    session.add(row)
    await session.commit()
    await session.refresh(row)
    await event_bus.publish(
        "site.review_submitted",
        {"review_id": str(row.id), "rating": row.rating, "track": row.track},
    )
    return ReviewSubmitOut(
        id=row.id,
        status=row.status,
        message="Avis reçu et envoyé en modération avant publication.",
    )


@router.post("/reviews/public", response_model=ReviewSubmitOut, status_code=201)
async def submit_public_review(
    payload: ReviewSubmitRequest, session: SessionDep
) -> ReviewSubmitOut:
    """Submit a student/visitor review from the public site (queued as pending)."""
    return await _create_review(session=session, payload=payload, user_id=None)


@router.post("/reviews", response_model=ReviewSubmitOut, status_code=201)
async def submit_authenticated_review(
    payload: ReviewSubmitRequest,
    session: SessionDep,
    user_id: CurrentUserId,
) -> ReviewSubmitOut:
    """Authenticated student review submission (queued as pending)."""
    return await _create_review(session=session, payload=payload, user_id=user_id)


@router.post("/analytics/site-events", response_model=SiteEventOut, status_code=201)
async def track_site_event(
    payload: SiteEventCreate, session: SessionDep
) -> SiteEventOut:
    """Record a lightweight privacy-safe public site event."""
    clean_meta = {
        str(k)[:64]: v
        for k, v in list((payload.metadata or {}).items())[:12]
        if isinstance(v, (str, int, float, bool))
    }
    row = SiteEvent(
        event_type=payload.event_type,
        page=(payload.page or "/").strip()[:255],
        referrer=payload.referrer.strip()[:512] if payload.referrer else None,
        locale=(payload.locale or "fr").strip()[:16],
        metadata_json=clean_meta,
    )
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return SiteEventOut(id=row.id, ok=True)


@router.post("/newsletter/subscribe", response_model=NewsletterSubscribeOut, status_code=201)
async def subscribe_newsletter(
    payload: NewsletterSubscribeRequest, session: SessionDep
) -> NewsletterSubscribeOut:
    """Subscribe to newsletter or iOS release waitlist (idempotent upsert by email)."""
    norm_email = payload.email.strip().lower()
    existing = (
        await session.execute(
            select(NewsletterSubscriber).where(NewsletterSubscriber.email == norm_email)
        )
    ).scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if existing:
        existing.source = payload.source
        existing.locale = (payload.locale or "fr").strip()[:16]
        existing.status = "active"
        existing.updated_at = now
        await session.commit()
        await session.refresh(existing)
        row = existing
    else:
        row = NewsletterSubscriber(
            email=norm_email,
            source=payload.source,
            locale=(payload.locale or "fr").strip()[:16],
            status="active",
        )
        session.add(row)
        await session.commit()
        await session.refresh(row)

    await event_bus.publish(
        "site.newsletter_subscribed",
        {"subscriber_id": str(row.id), "source": row.source},
    )
    return NewsletterSubscribeOut(
        id=row.id,
        email=row.email,
        source=row.source,
        status=row.status,
        message="Inscription confirmée.",
    )
