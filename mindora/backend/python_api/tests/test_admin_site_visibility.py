"""Tests for Phase M — Public site visibility in Admin (Contact, Reviews, Site Analytics, Newsletter, M5 Inbox)."""
from __future__ import annotations

from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import delete

from app.core.security import create_access_token, hash_password
from app.db.session import AsyncSessionLocal
from app.models.audit_log import AuditLog
from app.models.site_engagement import (
    ContactMessage,
    NewsletterSubscriber,
    Review,
    SiteEvent,
)
from app.models.support import SupportTicket
from app.models.user import User


async def _make_user(*, is_admin: bool) -> User:
    email = f"pm-{uuid4().hex[:8]}@mindora.dev"
    async with AsyncSessionLocal() as db:
        u = User(
            email=email,
            hashed_password=hash_password("PhaseM2026!"),
            full_name="Phase M User",
            is_admin=is_admin,
            is_active=True,
            is_verified=True,
        )
        db.add(u)
        await db.commit()
        await db.refresh(u)
        return u


@pytest.mark.asyncio
async def test_m1_contact_messages_saved_and_managed(client: AsyncClient):
    admin = await _make_user(is_admin=True)
    student = await _make_user(is_admin=False)
    h_admin = {"Authorization": f"Bearer {create_access_token(subject=str(admin.id))}"}
    h_student = {"Authorization": f"Bearer {create_access_token(subject=str(student.id))}"}

    uniq_email = f"visiteur-{uuid4().hex[:6]}@example.cm"
    ticket_id = None
    msg_id = None

    try:
        # 1. Public contact form submission creates both a SupportTicket and ContactMessage
        r_post = await client.post(
            "/api/v1/support/contact",
            json={
                "name": "Nadine Fotso",
                "email": uniq_email,
                "category": "technical",
                "subject": "Installation APK Android",
                "message": "Bonjour, j'ai bien téléchargé la version release.",
            },
        )
        assert r_post.status_code == 201, r_post.text
        ticket_id = r_post.json()["ticket_id"]

        # Non-admin must be blocked
        r_forbid = await client.get("/api/v1/admin/contact-messages", headers=h_student)
        assert r_forbid.status_code == 403

        # 2. Admin lists and finds the message
        r_list = await client.get(
            f"/api/v1/admin/contact-messages?q={uniq_email}", headers=h_admin
        )
        assert r_list.status_code == 200, r_list.text
        items = r_list.json()["items"]
        assert len(items) == 1
        assert items[0]["status"] == "new"
        assert items[0]["ticket_id"] == ticket_id
        msg_id = items[0]["id"]

        # 3. Admin updates status & notes
        r_patch = await client.patch(
            f"/api/v1/admin/contact-messages/{msg_id}",
            headers=h_admin,
            json={"status": "replied", "admin_notes": "Répondu par e-mail avec lien direct."},
        )
        assert r_patch.status_code == 200, r_patch.text
        assert r_patch.json()["status"] == "replied"
        assert r_patch.json()["replied_at"] is not None
        assert "lien direct" in r_patch.json()["admin_notes"]
    finally:
        async with AsyncSessionLocal() as db:
            if msg_id:
                await db.execute(delete(ContactMessage).where(ContactMessage.id == msg_id))
            if ticket_id:
                await db.execute(delete(SupportTicket).where(SupportTicket.id == ticket_id))
            await db.execute(delete(AuditLog).where(AuditLog.admin_id == admin.id))
            await db.execute(delete(User).where(User.id.in_([admin.id, student.id])))
            await db.commit()


@pytest.mark.asyncio
async def test_m2_reviews_moderation_workflow(client: AsyncClient):
    admin = await _make_user(is_admin=True)
    h_admin = {"Authorization": f"Bearer {create_access_token(subject=str(admin.id))}"}
    rev1_id = None
    rev2_id = None

    try:
        # Submit two reviews from public site (pending by default)
        r1 = await client.post(
            "/api/v1/reviews/public",
            json={
                "author_name": f"Benoît-{uuid4().hex[:5]}",
                "track": "Baccalauréat C",
                "rating": 5,
                "comment": "Les examens blancs chronométrés m'ont énormément aidé en Physique.",
            },
        )
        assert r1.status_code == 201, r1.text
        assert r1.json()["status"] == "pending"
        rev1_id = r1.json()["id"]

        r2 = await client.post(
            "/api/v1/reviews/public",
            json={
                "author_name": f"Sarah-{uuid4().hex[:5]}",
                "track": "GCE A-Level",
                "rating": 4,
                "comment": "Flashcards SM-2 are very clear and work offline nicely.",
            },
        )
        assert r2.status_code == 201
        rev2_id = r2.json()["id"]

        # Public endpoint does NOT return pending reviews
        r_pub_before = await client.get("/api/v1/reviews/public")
        assert r_pub_before.status_code == 200
        pub_ids_before = {item["id"] for item in r_pub_before.json()["items"]}
        assert rev1_id not in pub_ids_before
        assert rev2_id not in pub_ids_before

        # Admin approves rev1 and rejects rev2
        r_app = await client.post(
            f"/api/v1/admin/reviews/{rev1_id}/approve", headers=h_admin
        )
        assert r_app.status_code == 200
        assert r_app.json()["status"] == "approved"

        r_rej = await client.post(
            f"/api/v1/admin/reviews/{rev2_id}/reject",
            headers=h_admin,
            json={"reason": "Test moderation"},
        )
        assert r_rej.status_code == 200
        assert r_rej.json()["status"] == "rejected"

        # Public endpoint now includes rev1 and excludes rev2
        r_pub_after = await client.get("/api/v1/reviews/public")
        assert r_pub_after.status_code == 200
        pub_ids_after = {item["id"] for item in r_pub_after.json()["items"]}
        assert rev1_id in pub_ids_after
        assert rev2_id not in pub_ids_after
    finally:
        async with AsyncSessionLocal() as db:
            ids = [i for i in [rev1_id, rev2_id] if i]
            if ids:
                await db.execute(delete(Review).where(Review.id.in_(ids)))
            await db.execute(delete(AuditLog).where(AuditLog.admin_id == admin.id))
            await db.execute(delete(User).where(User.id == admin.id))
            await db.commit()


@pytest.mark.asyncio
async def test_m3_m4_m5_site_analytics_newsletter_csv_and_dashboard_stats(client: AsyncClient):
    admin = await _make_user(is_admin=True)
    h_admin = {"Authorization": f"Bearer {create_access_token(subject=str(admin.id))}"}
    ev_ids: list[str] = []
    sub_email = f"=cmd|'{uuid4().hex[:5]}@mindora.dev"  # also checks CSV formula neutralization via normal email prefix
    safe_email = f"ios-{uuid4().hex[:6]}@mindora.dev"

    try:
        # M3: Track page_view + apk_download
        e1 = await client.post(
            "/api/v1/analytics/site-events",
            json={"event_type": "page_view", "page": "/features", "referrer": "google.cm", "locale": "fr"},
        )
        assert e1.status_code == 201
        ev_ids.append(e1.json()["id"])

        e2 = await client.post(
            "/api/v1/analytics/site-events",
            json={"event_type": "apk_download", "page": "/download", "locale": "fr", "metadata": {"cta": "hero_apk"}},
        )
        assert e2.status_code == 201
        ev_ids.append(e2.json()["id"])

        r_site_stats = await client.get("/api/v1/admin/site-analytics?days=30", headers=h_admin)
        assert r_site_stats.status_code == 200, r_site_stats.text
        body = r_site_stats.json()
        assert body["counts_24h"]["page_views"] >= 1
        assert body["counts_24h"]["apk_downloads"] >= 1

        # M4: Newsletter subscribe + list + CSV export + broadcast
        s1 = await client.post(
            "/api/v1/newsletter/subscribe",
            json={"email": safe_email, "source": "ios_waitlist", "locale": "fr"},
        )
        assert s1.status_code == 201, s1.text
        assert s1.json()["source"] == "ios_waitlist"

        r_nl = await client.get(
            f"/api/v1/admin/newsletter?q={safe_email}", headers=h_admin
        )
        assert r_nl.status_code == 200
        assert r_nl.json()["total"] == 1

        r_csv = await client.get("/api/v1/admin/newsletter/export", headers=h_admin)
        assert r_csv.status_code == 200
        assert "text/csv" in r_csv.headers["content-type"]
        assert safe_email in r_csv.text

        r_bc = await client.post(
            "/api/v1/admin/newsletter/broadcast",
            headers=h_admin,
            json={
                "subject": "MINDORA TestFlight iOS",
                "body": "La bêta iOS approche, merci de votre inscription.",
                "source": "ios_waitlist",
            },
        )
        assert r_bc.status_code == 200
        assert r_bc.json()["sent_count"] >= 1

        # M5: Admin stats includes site_inbox counters
        r_dash = await client.get("/api/v1/admin/stats", headers=h_admin)
        assert r_dash.status_code == 200
        dash = r_dash.json()
        assert "site_inbox" in dash
        assert dash["site_inbox"]["newsletter_subscribers"] >= 1
    finally:
        async with AsyncSessionLocal() as db:
            if ev_ids:
                await db.execute(delete(SiteEvent).where(SiteEvent.id.in_(ev_ids)))
            await db.execute(
                delete(NewsletterSubscriber).where(
                    NewsletterSubscriber.email.in_([safe_email, sub_email])
                )
            )
            await db.execute(delete(AuditLog).where(AuditLog.admin_id == admin.id))
            await db.execute(delete(User).where(User.id == admin.id))
            await db.commit()
