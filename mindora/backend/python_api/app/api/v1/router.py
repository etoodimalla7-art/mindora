"""Aggregate router for /api/v1."""
from __future__ import annotations

from fastapi import APIRouter

from app.api.v1 import (
    admin,
    admin_ai,
    admin_content,
    admin_analytics,
    admin_audit,
    admin_support,
    admin_security,
    admin_settings,
    admin_sessions,
    admin_roles,
    admin_site,
    admin_ws,
    direct_messages,
    direct_messages_ws,
    papers,
    flashcards,
    ai,
    analytics,
    auth,
    credits,
    dashboard,
    documents,
    health,
    mock_exams,
    notifications,
    planner,
    progress,
    settings,
    site_public,
    study_groups,
    study_groups_ws,
    subscriptions,
    support,
    users,
    webhooks,
)

api_router = APIRouter()
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(settings.router, tags=["settings"])
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(progress.router, prefix="/progress", tags=["progress"])
api_router.include_router(planner.router, prefix="/planner", tags=["planner"])
api_router.include_router(documents.router, prefix="/documents", tags=["documents"])
api_router.include_router(credits.router, prefix="/credits", tags=["credits"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
api_router.include_router(admin_roles.router, prefix="/admin", tags=["admin-roles"])
api_router.include_router(papers.router, prefix="/papers", tags=["papers"])
api_router.include_router(flashcards.router, prefix="/flashcards", tags=["flashcards"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
api_router.include_router(ai.router, prefix="/ai", tags=["ai"])
api_router.include_router(
    mock_exams.router, prefix="/mock-exams", tags=["mock-exams"]
)
api_router.include_router(
    subscriptions.router, prefix="/subscriptions", tags=["subscriptions"]
)
api_router.include_router(
    notifications.router, prefix="/notifications", tags=["notifications"]
)
api_router.include_router(support.router, prefix="/support", tags=["support"])
api_router.add_api_route(
    "/contact",
    support.submit_contact_form,
    methods=["POST"],
    response_model=support.PublicContactResponse,
    status_code=201,
    tags=["contact"],
)
api_router.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])

# Phase 13 — study groups
api_router.include_router(
    study_groups.router, prefix="/study-groups", tags=["study-groups"]
)

# Phase 13.4 — WebSocket real-time chat
api_router.include_router(
    study_groups_ws.router, prefix="/study-groups", tags=["study-groups-ws"]
)

# Phase 13.7 — Direct messages (1-to-1)
api_router.include_router(
    direct_messages.router, prefix="/direct-conversations", tags=["direct-messages"]
)

# Phase 13.7 — Direct messages WebSocket
api_router.include_router(
    direct_messages_ws.router,
    prefix="/direct-conversations",
    tags=["direct-messages-ws"],
)

api_router.include_router(admin_ws.router, prefix="/admin", tags=["admin-ws"])

api_router.include_router(admin_audit.router, prefix="/admin", tags=["admin-audit"])

api_router.include_router(admin_analytics.router, prefix="/admin", tags=["admin-analytics"])

api_router.include_router(admin_ai.router, prefix="/admin/ai", tags=["admin-ai"])

api_router.include_router(admin_content.router, prefix="/admin", tags=["admin-content"])
api_router.include_router(admin_support.router, prefix="/admin", tags=["admin-support"])
api_router.include_router(admin_security.router, prefix="/admin", tags=["admin-security"])
api_router.include_router(admin_settings.router, prefix="/admin", tags=["admin-settings"])
api_router.include_router(admin_sessions.router, prefix="/admin", tags=["admin-sessions"])
api_router.include_router(admin_site.router, prefix="/admin", tags=["admin-site"])
api_router.include_router(site_public.router, tags=["site-public"])
