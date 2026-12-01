"""Admin routes — documents moderation, users, papers, stats."""
from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, File, Form, Query, Response, UploadFile
from sqlalchemy import select

from app.api.deps import AdminUser, SessionDep
from app.core.errors import ForbiddenError, NotFoundError
from app.core.permissions import Permission
from app.models.document import Document
from app.models.exam_read_request import ExamReadRequest
from app.models.mock_exam import MockAnswer, MockExam, MockQuestion
from app.models.user import User
from app.schemas.admin import (
    AdminDocumentRow,
    AdminStatsOut,
    AdminUserRow,
    ApproveResponse,
    ExamReadRequestCreate,
    ExamReadRequestOut,
    PaperDetail,
    PaperRow,
    PaperUpdate,
    PromoteResponse,
    RejectRequest,
    RejectResponse,
    ResetPasswordResponse,
    StudentExamAnswerOut,
    StudentExamSummaryOut,
    StudentExamsReadOut,
    ToggleActiveResponse,
    UserRoleUpdateRequest,
    UserStatusUpdateRequest,
)
from app.services.admin_service import AdminService
from app.services.audit_service import AuditService
from app.services.event_bus import event_bus
from app.services.role_service import RoleService

router = APIRouter()


# ---------- Documents (moderation endpoints) ----------
# Note: GET /documents is defined in Phase 3 below with full search & filter params.


@router.post("/documents/{doc_id}/approve", response_model=ApproveResponse)
async def approve_document(
    doc_id: uuid.UUID, session: SessionDep, _admin: AdminUser
) -> ApproveResponse:
    return await AdminService(session).approve(doc_id, admin_id=_admin.id)


@router.post("/documents/{doc_id}/reject", response_model=RejectResponse)
async def reject_document(
    doc_id: uuid.UUID,
    payload: RejectRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> RejectResponse:
    return await AdminService(session).reject(doc_id, payload.reason, admin_id=_admin.id)


# ---------- Stats ----------

@router.get("/stats", response_model=AdminStatsOut)
async def get_stats(session: SessionDep, _admin: AdminUser) -> AdminStatsOut:
    return await AdminService(session).get_stats()


# ---------- Users ----------

@router.get("/users", response_model=list[AdminUserRow])
async def list_users(
    response: Response,
    session: SessionDep,
    _admin: AdminUser,
    search: str | None = Query(default=None),
    role: str | None = Query(default=None),
    status: str | None = Query(default=None),
    verified: bool | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> list[AdminUserRow]:
    rows, total = await AdminService(session).list_users_with_total(
        search,
        limit,
        offset,
        role=role,
        status=status,
        verified=verified,
    )
    response.headers["X-Total-Count"] = str(total)
    return rows


@router.patch("/users/{user_id}/status", response_model=AdminUserRow)
async def update_user_status(
    user_id: uuid.UUID,
    payload: UserStatusUpdateRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> AdminUserRow:
    return await AdminService(session).update_user_status(
        user_id, payload, admin_id=_admin.id
    )


@router.patch("/users/{user_id}/role", response_model=AdminUserRow)
async def update_user_role(
    user_id: uuid.UUID,
    payload: UserRoleUpdateRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> AdminUserRow:
    return await AdminService(session).update_user_role(
        user_id, payload, admin_id=_admin.id
    )


@router.post("/users/{user_id}/reset-password", response_model=ResetPasswordResponse)
async def trigger_user_password_reset(
    user_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> ResetPasswordResponse:
    return await AdminService(session).trigger_password_reset(
        user_id, admin_id=_admin.id
    )


@router.delete("/users/{user_id}", response_model=AdminUserRow)
async def soft_delete_user(
    user_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> AdminUserRow:
    return await AdminService(session).soft_delete_user(
        user_id, admin_id=_admin.id
    )


@router.post("/users/{user_id}/toggle-active", response_model=ToggleActiveResponse)
async def toggle_user_active(
    user_id: uuid.UUID, session: SessionDep, _admin: AdminUser
) -> ToggleActiveResponse:
    return await AdminService(session).toggle_user_active(user_id, admin_id=_admin.id)


@router.post("/users/{user_id}/promote", response_model=PromoteResponse)
async def promote_user(
    user_id: uuid.UUID, session: SessionDep, _admin: AdminUser
) -> PromoteResponse:
    return await AdminService(session).promote_user(user_id, admin_id=_admin.id)


# ---------- Papers (upload + list + edit + delete) ----------

@router.post("/papers", response_model=PaperDetail)
async def create_paper(
    session: SessionDep,
    admin: AdminUser,
    title: str = Form(...),
    subject: str = Form(...),
    exam_system: str = Form(...),
    exam_level: str = Form(...),
    language: str = Form("fr"),
    exam_year: int | None = Form(None),
    description: str | None = Form(None),
    file: UploadFile = File(...),
) -> PaperDetail:
    file_data = await file.read()
    return await AdminService(session).create_paper(
        uploader_id=admin.id,
        title=title,
        subject=subject,
        exam_system=exam_system,
        exam_level=exam_level,
        exam_year=exam_year,
        language=language,
        description=description,
        file_name=file.filename or "unknown",
        file_data=file_data,
        mime_type=file.content_type or "application/octet-stream",
    )


@router.get("/papers", response_model=list[PaperRow])
async def list_papers(
    session: SessionDep,
    _admin: AdminUser,
    subject: str | None = Query(default=None),
    exam_system: str | None = Query(default=None),
    exam_level: str | None = Query(default=None),
    exam_year: int | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> list[PaperRow]:
    return await AdminService(session).list_papers(
        subject=subject,
        exam_system=exam_system,
        exam_level=exam_level,
        exam_year=exam_year,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.get("/papers/{paper_id}", response_model=PaperDetail)
async def get_paper(
    paper_id: uuid.UUID, session: SessionDep, _admin: AdminUser
) -> PaperDetail:
    return await AdminService(session).get_paper(paper_id)


@router.patch("/papers/{paper_id}", response_model=PaperDetail)
async def update_paper(
    paper_id: uuid.UUID,
    payload: PaperUpdate,
    session: SessionDep,
    _admin: AdminUser,
) -> PaperDetail:
    return await AdminService(session).update_paper(
        paper_id,
        title=payload.title,
        subject=payload.subject,
        exam_system=payload.exam_system,
        exam_level=payload.exam_level,
        exam_year=payload.exam_year,
        language=payload.language,
        status=payload.status,
    )


@router.delete("/papers/{paper_id}", status_code=204)
async def delete_paper(
    paper_id: uuid.UUID, session: SessionDep, _admin: AdminUser
) -> Response:
    await AdminService(session).delete_paper(paper_id)
    return Response(status_code=204)


# ---------- DEV ONLY: test event bus ----------

@router.post("/test/publish-event")
async def publish_test_event(
    session: SessionDep,
    admin: AdminUser,
    event_type: str = "user.created",
):
    """DEV ONLY: publish a test event to the bus."""
    from app.core.config import settings
    from fastapi import HTTPException
    if settings.is_production:
        raise HTTPException(403, "Not allowed in production.")
    delivered = await event_bus.publish(
        event_type, {"message": "test event", "source": "dev endpoint"}
    )
    return {"event_type": event_type, "delivered": delivered}


# ---------- Phase 2: User detail + suspension + bulk ----------

from app.schemas.admin import (
    AdminUserDetailOut,
    SuspendUserRequest,
    BulkActionRequest,
    BulkActionResult,
)


@router.get("/users/{user_id}", response_model=AdminUserDetailOut)
async def get_user_detail(
    user_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> AdminUserDetailOut:
    return await AdminService(session).get_user_detail(user_id)


@router.post("/users/{user_id}/suspend")
async def suspend_user(
    user_id: uuid.UUID,
    payload: SuspendUserRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    return await AdminService(session).suspend_user(
        user_id, payload.reason, admin_id=_admin.id
    )


@router.post("/users/{user_id}/revoke-sessions")
async def revoke_sessions(
    user_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    return await AdminService(session).revoke_sessions(
        user_id, admin_id=_admin.id
    )


@router.post("/users/bulk-suspend", response_model=BulkActionResult)
async def bulk_suspend(
    payload: BulkActionRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> BulkActionResult:
    return await AdminService(session).bulk_suspend(
        payload.user_ids, payload.reason, admin_id=_admin.id
    )


@router.post("/users/bulk-promote", response_model=BulkActionResult)
async def bulk_promote(
    payload: BulkActionRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> BulkActionResult:
    return await AdminService(session).bulk_promote(
        payload.user_ids, admin_id=_admin.id
    )


@router.post("/users/bulk-delete", response_model=BulkActionResult)
async def bulk_delete_users(
    payload: BulkActionRequest,
    session: SessionDep,
    _admin: AdminUser,
) -> BulkActionResult:
    return await AdminService(session).bulk_delete_users(
        payload.user_ids, admin_id=_admin.id
    )


# ---------- Phase 3: Documents enrichis ----------

@router.get("/documents", response_model=list[dict])
async def list_documents_enriched(
    session: SessionDep,
    _admin: AdminUser,
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = Query(default=None),
    academic_level: str | None = Query(default=None),
    language: str | None = Query(default=None),
    exam_system: str | None = Query(default=None),
    search: str | None = Query(default=None),
    archived: bool = Query(default=False),
    sort: str = Query(default="recent"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> list[dict]:
    """List documents with rich filters (extends the legacy /admin/documents)."""
    docs = await AdminService(session).list_documents(
        status_filter=status_filter,
        limit=limit,
        offset=offset,
        category=category,
        academic_level=academic_level,
        language=language,
        exam_system=exam_system,
        search=search,
        archived=archived,
        sort=sort,
    )
    return [d.model_dump(mode="json") for d in docs]


@router.post("/documents/{doc_id}/archive")
async def archive_document(
    doc_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    return await AdminService(session).archive_document(
        doc_id, admin_id=_admin.id
    )


@router.post("/documents/{doc_id}/unarchive")
async def unarchive_document(
    doc_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    return await AdminService(session).unarchive_document(
        doc_id, admin_id=_admin.id
    )


@router.delete("/documents/{doc_id}")
async def delete_document(
    doc_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    return await AdminService(session).soft_delete_document(
        doc_id, admin_id=_admin.id
    )


@router.post("/documents/bulk-approve")
async def bulk_approve_documents(
    payload: dict,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    doc_ids = [uuid.UUID(x) for x in payload.get("document_ids", [])]
    return await AdminService(session).bulk_approve(
        doc_ids, admin_id=_admin.id
    )


@router.post("/documents/bulk-reject")
async def bulk_reject_documents(
    payload: dict,
    session: SessionDep,
    _admin: AdminUser,
) -> dict:
    doc_ids = [uuid.UUID(x) for x in payload.get("document_ids", [])]
    reason = payload.get("reason", "Rejected")
    return await AdminService(session).bulk_reject(
        doc_ids, reason, admin_id=_admin.id
    )


@router.get("/documents/{doc_id}/download")
async def download_document(
    doc_id: uuid.UUID,
    session: SessionDep,
    _admin: AdminUser,
) -> Response:
    """Stream the PDF for inline viewer."""
    doc = await session.get(Document, doc_id)
    if not doc or not doc.content:
        return Response(status_code=404)
    return Response(
        content=doc.content,
        media_type=doc.mime_type or "application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{doc.original_filename}"',
        },
    )


# ---------- B8: Justified Single-Student Exam Access ----------


@router.post(
    "/students/{student_id}/exams/read-request",
    response_model=ExamReadRequestOut,
    status_code=201,
)
async def create_student_exam_read_request(
    student_id: uuid.UUID,
    payload: ExamReadRequestCreate,
    session: SessionDep,
    admin: AdminUser,
) -> ExamReadRequestOut:
    """Record a mandatory written justification before viewing a student's exams."""
    await RoleService(session).require_permission(admin.id, Permission.USERS_READ)

    student = (
        await session.execute(
            select(User).where(User.id == student_id, User.deleted_at.is_(None))
        )
    ).scalar_one_or_none()
    if not student:
        raise NotFoundError("Student not found.")

    now = datetime.now(UTC)
    req = ExamReadRequest(
        admin_id=admin.id,
        student_id=student_id,
        reason=payload.reason,
        ticket_id=payload.ticket_id,
        expires_at=now + timedelta(minutes=payload.ttl_minutes),
        created_at=now,
    )
    session.add(req)
    await session.flush()

    await AuditService(session).log(
        admin_id=admin.id,
        admin_email=getattr(admin, "email", None),
        action="student_exams.read_request",
        resource_type="user",
        resource_id=student_id,
        after={
            "request_id": str(req.id),
            "reason": req.reason,
            "ticket_id": str(req.ticket_id) if req.ticket_id else None,
            "expires_at": req.expires_at.isoformat(),
        },
    )
    await session.commit()
    await session.refresh(req)
    return ExamReadRequestOut.model_validate(req)


@router.get(
    "/students/{student_id}/exams",
    response_model=StudentExamsReadOut,
)
async def read_student_exams(
    student_id: uuid.UUID,
    session: SessionDep,
    admin: AdminUser,
    request_id: uuid.UUID | None = Query(default=None),
) -> StudentExamsReadOut:
    """Read a single student's mock exams ONLY if an active written justification exists."""
    await RoleService(session).require_permission(admin.id, Permission.USERS_READ)

    student = (
        await session.execute(
            select(User).where(User.id == student_id, User.deleted_at.is_(None))
        )
    ).scalar_one_or_none()
    if not student:
        raise NotFoundError("Student not found.")

    now = datetime.now(UTC)
    req_stmt = select(ExamReadRequest).where(
        ExamReadRequest.admin_id == admin.id,
        ExamReadRequest.student_id == student_id,
        ExamReadRequest.expires_at > now,
    )
    if request_id is not None:
        req_stmt = req_stmt.where(ExamReadRequest.id == request_id)
    req = (
        await session.execute(
            req_stmt.order_by(ExamReadRequest.created_at.desc()).limit(1)
        )
    ).scalar_one_or_none()

    if req is None:
        raise ForbiddenError(
            "Justification écrite préalable requise pour consulter les examens d'un élève."
        )

    exams = (
        await session.execute(
            select(MockExam)
            .where(MockExam.user_id == student_id, MockExam.deleted_at.is_(None))
            .order_by(MockExam.created_at.desc())
        )
    ).scalars().all()

    exam_items: list[StudentExamSummaryOut] = []
    for ex in exams:
        q_rows = (
            await session.execute(
                select(MockQuestion)
                .where(MockQuestion.exam_id == ex.id)
                .order_by(MockQuestion.position.asc())
            )
        ).scalars().all()
        ans_rows = (
            await session.execute(
                select(MockAnswer).where(MockAnswer.exam_id == ex.id)
            )
        ).scalars().all()
        ans_by_q = {a.question_id: a for a in ans_rows}
        answers_out = [
            StudentExamAnswerOut(
                question_id=q.id,
                position=q.position,
                question_type=q.question_type,
                prompt=q.prompt,
                user_answer=ans_by_q[q.id].user_answer if q.id in ans_by_q else None,
                is_correct=ans_by_q[q.id].is_correct if q.id in ans_by_q else None,
                points_awarded=ans_by_q[q.id].points_awarded if q.id in ans_by_q else 0,
            )
            for q in q_rows
        ]
        exam_items.append(
            StudentExamSummaryOut(
                id=ex.id,
                title=ex.title,
                subject=ex.subject,
                academic_level=ex.academic_level,
                status=ex.status,
                score=ex.score,
                question_count=ex.question_count,
                duration_minutes=ex.duration_minutes,
                started_at=ex.started_at,
                submitted_at=ex.submitted_at,
                graded_at=ex.graded_at,
                feedback_summary=ex.feedback_summary,
                answers=answers_out,
            )
        )

    await AuditService(session).log(
        admin_id=admin.id,
        admin_email=getattr(admin, "email", None),
        action="student_exams.read",
        resource_type="user",
        resource_id=student_id,
        after={
            "request_id": str(req.id),
            "reason": req.reason,
            "exam_count": len(exam_items),
        },
    )
    await session.commit()

    return StudentExamsReadOut(
        student_id=student_id,
        justification_request_id=req.id,
        reason=req.reason,
        exams=exam_items,
    )
