"""Admin endpoints for public website visibility (Phase M1–M4)."""
from __future__ import annotations

import csv
import io
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select

from app.api.deps import AdminUser, CurrentUserId, SessionDep
from app.core.config import settings
from app.core.errors import NotFoundError
from app.core.permissions import Permission
from app.integrations.email.factory import get_email_provider
from app.integrations.email.provider import EmailMessage
from app.models.site_engagement import (
    ContactMessage,
    NewsletterSubscriber,
    Review,
    SiteEvent,
)
from app.services.audit_service import AuditService
from app.services.role_service import RoleService

router = APIRouter()


def _safe_csv_cell(val: object) -> str:
    """Neutralize spreadsheet formula injection in CSV exports."""
    s = "" if val is None else str(val)
    if s.startswith(("=", "+", "-", "@", "\t", "\r")):
        return f"'{s}"
    return s


# ---------- M1: Contact Messages ----------


class ContactMessageOut(BaseModel):
    id: uuid.UUID
    ticket_id: uuid.UUID | None = None
    name: str
    email: str
    category: str
    subject: str
    message: str
    status: str
    admin_notes: str | None = None
    replied_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ContactMessagesListOut(BaseModel):
    items: list[ContactMessageOut]
    total: int
    limit: int
    offset: int
    counts: dict[str, int] = Field(default_factory=dict)


class ContactMessageUpdate(BaseModel):
    status: str | None = Field(default=None, pattern=r"^(new|read|replied)$")
    admin_notes: str | None = Field(default=None, max_length=3000)


@router.get("/contact-messages", response_model=ContactMessagesListOut)
async def list_contact_messages(
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
    status: str | None = Query(default=None),
    category: str | None = Query(default=None),
    q: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> ContactMessagesListOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.SUPPORT_READ
    )
    stmt = select(ContactMessage)
    if status:
        stmt = stmt.where(ContactMessage.status == status)
    if category:
        stmt = stmt.where(ContactMessage.category == category)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                ContactMessage.name.ilike(like),
                ContactMessage.email.ilike(like),
                ContactMessage.subject.ilike(like),
                ContactMessage.message.ilike(like),
            )
        )

    total = (
        await session.execute(select(func.count()).select_from(stmt.subquery()))
    ).scalar_one()
    rows = (
        await session.execute(
            stmt.order_by(ContactMessage.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
    ).scalars().all()

    count_rows = (
        await session.execute(
            select(ContactMessage.status, func.count(ContactMessage.id)).group_by(
                ContactMessage.status
            )
        )
    ).all()
    counts = {s: c for s, c in count_rows}

    return ContactMessagesListOut(
        items=[
            ContactMessageOut(
                id=r.id,
                ticket_id=r.ticket_id,
                name=r.name,
                email=r.email,
                category=r.category,
                subject=r.subject,
                message=r.message,
                status=r.status,
                admin_notes=r.admin_notes,
                replied_at=r.replied_at,
                created_at=r.created_at,
                updated_at=r.updated_at,
            )
            for r in rows
        ],
        total=total,
        limit=limit,
        offset=offset,
        counts=counts,
    )


@router.patch("/contact-messages/{message_id}", response_model=ContactMessageOut)
async def update_contact_message(
    message_id: uuid.UUID,
    payload: ContactMessageUpdate,
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
) -> ContactMessageOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.SUPPORT_WRITE
    )
    row = await session.get(ContactMessage, message_id)
    if not row:
        raise NotFoundError("Message de contact introuvable.")

    now = datetime.now(timezone.utc)
    before = {"status": row.status, "admin_notes": row.admin_notes}
    if payload.status is not None:
        row.status = payload.status
        if payload.status == "replied" and row.replied_at is None:
            row.replied_at = now
    if payload.admin_notes is not None:
        row.admin_notes = payload.admin_notes.strip() or None
    row.updated_at = now

    await AuditService(session).log(
        admin_id=_admin.id,
        admin_email=_admin.email,
        action="contact_message.update",
        resource_type="contact_message",
        resource_id=row.id,
        before=before,
        after={"status": row.status, "admin_notes": row.admin_notes},
    )
    await session.commit()
    await session.refresh(row)

    return ContactMessageOut(
        id=row.id,
        ticket_id=row.ticket_id,
        name=row.name,
        email=row.email,
        category=row.category,
        subject=row.subject,
        message=row.message,
        status=row.status,
        admin_notes=row.admin_notes,
        replied_at=row.replied_at,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


# ---------- M2: Reviews Moderation ----------


class AdminReviewOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID | None = None
    author_name: str
    track: str
    rating: int
    comment: str
    status: str
    reviewed_by: uuid.UUID | None = None
    reviewed_at: datetime | None = None
    rejection_reason: str | None = None
    created_at: datetime


class AdminReviewsListOut(BaseModel):
    items: list[AdminReviewOut]
    total: int
    counts: dict[str, int] = Field(default_factory=dict)


class ReviewRejectRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


@router.get("/reviews", response_model=AdminReviewsListOut)
async def list_admin_reviews(
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
    status: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> AdminReviewsListOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.CONTENT_MANAGE
    )
    stmt = select(Review)
    if status:
        stmt = stmt.where(Review.status == status)

    total = (
        await session.execute(select(func.count()).select_from(stmt.subquery()))
    ).scalar_one()
    rows = (
        await session.execute(
            stmt.order_by(Review.created_at.desc()).limit(limit).offset(offset)
        )
    ).scalars().all()

    count_rows = (
        await session.execute(
            select(Review.status, func.count(Review.id)).group_by(Review.status)
        )
    ).all()
    counts = {s: c for s, c in count_rows}

    return AdminReviewsListOut(
        items=[
            AdminReviewOut(
                id=r.id,
                user_id=r.user_id,
                author_name=r.author_name,
                track=r.track,
                rating=r.rating,
                comment=r.comment,
                status=r.status,
                reviewed_by=r.reviewed_by,
                reviewed_at=r.reviewed_at,
                rejection_reason=r.rejection_reason,
                created_at=r.created_at,
            )
            for r in rows
        ],
        total=total,
        counts=counts,
    )


@router.post("/reviews/{review_id}/approve", response_model=AdminReviewOut)
async def approve_review(
    review_id: uuid.UUID,
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
) -> AdminReviewOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.CONTENT_MANAGE
    )
    row = await session.get(Review, review_id)
    if not row:
        raise NotFoundError("Avis introuvable.")
    before_status = row.status
    row.status = "approved"
    row.reviewed_by = _admin.id
    row.reviewed_at = datetime.now(timezone.utc)
    row.rejection_reason = None

    await AuditService(session).log(
        admin_id=_admin.id,
        admin_email=_admin.email,
        action="review.approve",
        resource_type="review",
        resource_id=row.id,
        before={"status": before_status},
        after={"status": row.status},
    )
    await session.commit()
    await session.refresh(row)
    return AdminReviewOut(
        id=row.id,
        user_id=row.user_id,
        author_name=row.author_name,
        track=row.track,
        rating=row.rating,
        comment=row.comment,
        status=row.status,
        reviewed_by=row.reviewed_by,
        reviewed_at=row.reviewed_at,
        rejection_reason=row.rejection_reason,
        created_at=row.created_at,
    )


@router.post("/reviews/{review_id}/reject", response_model=AdminReviewOut)
async def reject_review(
    review_id: uuid.UUID,
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
    payload: ReviewRejectRequest | None = None,
) -> AdminReviewOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.CONTENT_MANAGE
    )
    row = await session.get(Review, review_id)
    if not row:
        raise NotFoundError("Avis introuvable.")
    before_status = row.status
    row.status = "rejected"
    row.reviewed_by = _admin.id
    row.reviewed_at = datetime.now(timezone.utc)
    row.rejection_reason = (payload.reason.strip() if payload and payload.reason else None)

    await AuditService(session).log(
        admin_id=_admin.id,
        admin_email=_admin.email,
        action="review.reject",
        resource_type="review",
        resource_id=row.id,
        before={"status": before_status},
        after={"status": row.status, "rejection_reason": row.rejection_reason},
    )
    await session.commit()
    await session.refresh(row)
    return AdminReviewOut(
        id=row.id,
        user_id=row.user_id,
        author_name=row.author_name,
        track=row.track,
        rating=row.rating,
        comment=row.comment,
        status=row.status,
        reviewed_by=row.reviewed_by,
        reviewed_at=row.reviewed_at,
        rejection_reason=row.rejection_reason,
        created_at=row.created_at,
    )


# ---------- M3: Site Analytics ----------


@router.get("/site-analytics")
async def get_site_analytics(
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
    days: int = Query(default=30, ge=1, le=90),
) -> dict:
    await RoleService(session).require_permission(
        current_user_id, Permission.ANALYTICS_READ
    )
    now = datetime.now(timezone.utc)
    since_24h = now - timedelta(hours=24)
    since_7d = now - timedelta(days=7)
    since_window = now - timedelta(days=days)

    rows = (
        await session.execute(
            select(SiteEvent)
            .where(SiteEvent.created_at >= since_window)
            .order_by(SiteEvent.created_at.desc())
        )
    ).scalars().all()

    def _window_counts(cutoff: datetime) -> dict[str, int]:
        filtered = [r for r in rows if r.created_at >= cutoff]
        return {
            "total": len(filtered),
            "page_views": sum(1 for r in filtered if r.event_type == "page_view"),
            "apk_downloads": sum(1 for r in filtered if r.event_type == "apk_download"),
            "cta_clicks": sum(1 for r in filtered if r.event_type == "cta_click"),
            "ios_waitlist": sum(1 for r in filtered if r.event_type == "ios_waitlist"),
        }

    pages_map: dict[str, int] = {}
    referrers_map: dict[str, int] = {}
    ctas_map: dict[str, int] = {}
    daily_map: dict[str, dict[str, int]] = {}

    for r in rows:
        day_key = r.created_at.strftime("%Y-%m-%d")
        bucket = daily_map.setdefault(day_key, {"page_views": 0, "apk_downloads": 0, "cta_clicks": 0})
        if r.event_type == "page_view":
            pages_map[r.page] = pages_map.get(r.page, 0) + 1
            bucket["page_views"] += 1
        elif r.event_type == "apk_download":
            bucket["apk_downloads"] += 1
        elif r.event_type == "cta_click":
            bucket["cta_clicks"] += 1
            cta_label = str((r.metadata_json or {}).get("cta") or r.page)
            ctas_map[cta_label] = ctas_map.get(cta_label, 0) + 1

        if r.referrer:
            referrers_map[r.referrer] = referrers_map.get(r.referrer, 0) + 1

    top_pages = [
        {"page": p, "count": c}
        for p, c in sorted(pages_map.items(), key=lambda x: x[1], reverse=True)[:10]
    ]
    top_referrers = [
        {"referrer": ref, "count": c}
        for ref, c in sorted(referrers_map.items(), key=lambda x: x[1], reverse=True)[:10]
    ]
    top_ctas = [
        {"cta": label, "count": c}
        for label, c in sorted(ctas_map.items(), key=lambda x: x[1], reverse=True)[:10]
    ]
    daily_series = [
        {"day": d, **daily_map[d]} for d in sorted(daily_map.keys())
    ]

    return {
        "days": days,
        "counts_24h": _window_counts(since_24h),
        "counts_7d": _window_counts(since_7d),
        "counts_window": _window_counts(since_window),
        "top_pages": top_pages,
        "top_referrers": top_referrers,
        "top_ctas": top_ctas,
        "daily_series": daily_series,
    }


# ---------- M4: Newsletter & iOS Waitlist ----------


class SubscriberOut(BaseModel):
    id: uuid.UUID
    email: str
    source: str
    locale: str
    status: str
    created_at: datetime
    updated_at: datetime


class NewsletterListOut(BaseModel):
    items: list[SubscriberOut]
    total: int
    by_source: dict[str, int] = Field(default_factory=dict)


class NewsletterBroadcastRequest(BaseModel):
    subject: str = Field(min_length=3, max_length=200)
    body: str = Field(min_length=10, max_length=10000)
    source: str | None = Field(default=None)
    locale: str | None = Field(default=None)


class NewsletterBroadcastOut(BaseModel):
    total_targets: int
    sent_count: int
    failed_count: int
    provider_configured: bool


@router.get("/newsletter", response_model=NewsletterListOut)
async def list_newsletter_subscribers(
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
    source: str | None = Query(default=None),
    status: str | None = Query(default="active"),
    q: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> NewsletterListOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.NOTIFICATIONS_MANAGE
    )
    stmt = select(NewsletterSubscriber)
    if source:
        stmt = stmt.where(NewsletterSubscriber.source == source)
    if status:
        stmt = stmt.where(NewsletterSubscriber.status == status)
    if q:
        stmt = stmt.where(NewsletterSubscriber.email.ilike(f"%{q.strip()}%"))

    total = (
        await session.execute(select(func.count()).select_from(stmt.subquery()))
    ).scalar_one()
    rows = (
        await session.execute(
            stmt.order_by(NewsletterSubscriber.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
    ).scalars().all()

    src_rows = (
        await session.execute(
            select(
                NewsletterSubscriber.source, func.count(NewsletterSubscriber.id)
            )
            .where(NewsletterSubscriber.status == "active")
            .group_by(NewsletterSubscriber.source)
        )
    ).all()
    by_source = {s: c for s, c in src_rows}

    return NewsletterListOut(
        items=[
            SubscriberOut(
                id=r.id,
                email=r.email,
                source=r.source,
                locale=r.locale,
                status=r.status,
                created_at=r.created_at,
                updated_at=r.updated_at,
            )
            for r in rows
        ],
        total=total,
        by_source=by_source,
    )


@router.get("/newsletter/export")
async def export_newsletter_csv(
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
    source: str | None = Query(default=None),
) -> StreamingResponse:
    await RoleService(session).require_permission(
        current_user_id, Permission.ANALYTICS_EXPORT
    )
    stmt = select(NewsletterSubscriber).where(NewsletterSubscriber.status == "active")
    if source:
        stmt = stmt.where(NewsletterSubscriber.source == source)
    rows = (
        await session.execute(stmt.order_by(NewsletterSubscriber.created_at.desc()))
    ).scalars().all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "email", "source", "locale", "status", "created_at"])
    for r in rows:
        writer.writerow(
            [
                _safe_csv_cell(r.id),
                _safe_csv_cell(r.email),
                _safe_csv_cell(r.source),
                _safe_csv_cell(r.locale),
                _safe_csv_cell(r.status),
                _safe_csv_cell(r.created_at.isoformat()),
            ]
        )

    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=mindora-newsletter.csv"},
    )


@router.post("/newsletter/broadcast", response_model=NewsletterBroadcastOut)
async def broadcast_newsletter(
    payload: NewsletterBroadcastRequest,
    session: SessionDep,
    current_user_id: CurrentUserId,
    _admin: AdminUser,
) -> NewsletterBroadcastOut:
    await RoleService(session).require_permission(
        current_user_id, Permission.NOTIFICATIONS_MANAGE
    )
    stmt = select(NewsletterSubscriber).where(NewsletterSubscriber.status == "active")
    if payload.source:
        stmt = stmt.where(NewsletterSubscriber.source == payload.source)
    if payload.locale:
        stmt = stmt.where(NewsletterSubscriber.locale == payload.locale)
    rows = (await session.execute(stmt)).scalars().all()

    provider = get_email_provider()
    provider_configured = bool(settings.SMTP_USER and settings.SMTP_PASS)
    sent_count = 0
    failed_count = 0

    for sub in rows:
        res = await provider.send(
            EmailMessage(
                to=sub.email,
                subject=payload.subject.strip(),
                html=f"<div style='font-family:sans-serif;line-height:1.6'><p>{payload.body.strip()}</p></div>",
                text=payload.body.strip(),
            )
        )
        if res.success:
            sent_count += 1
        else:
            failed_count += 1

    await AuditService(session).log(
        admin_id=_admin.id,
        admin_email=_admin.email,
        action="newsletter.broadcast",
        resource_type="newsletter",
        after={
            "subject": payload.subject.strip(),
            "source": payload.source,
            "total_targets": len(rows),
            "sent_count": sent_count,
        },
    )
    await session.commit()

    return NewsletterBroadcastOut(
        total_targets=len(rows),
        sent_count=sent_count,
        failed_count=failed_count,
        provider_configured=provider_configured,
    )
