"""Admin service — documents moderation + users + papers + stats + audit."""
from __future__ import annotations

import logging
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.errors import NotFoundError, ValidationError
from app.models.document import (
    DOC_STATUS_APPROVED,
    DOC_STATUS_ARCHIVED,
    DOC_STATUS_REJECTED,
    DOC_STATUS_UNDER_REVIEW,
    Document,
)
from app.models.otp_code import OTPCode
from app.models.paper import (
    ALLOWED_PAPER_EXTENSIONS,
    ALLOWED_PAPER_MIME_TYPES,
    MAX_PAPER_SIZE_BYTES,
    PAPER_STATUS_DRAFT,
    PAPER_STATUS_PUBLISHED,
    Paper,
)
from app.models.plan import StudySession
from app.models.session import Session
from app.models.role import UserRole, Role
from app.models.user import User
from ai.rag.embedder import index_document
from app.services.audit_decorator import audit_action
from app.services.role_service import RoleService
from app.models.site_engagement import (
    ContactMessage,
    NewsletterSubscriber,
    Review,
)
from app.schemas.admin import (
    ActivityStats,
    AdminDocumentRow,
    AdminStatsOut,
    AdminUserRow,
    ApproveResponse,
    DocumentsStats,
    PaperDetail,
    PaperRow,
    PapersStats,
    PromoteResponse,
    RejectResponse,
    ResetPasswordResponse,
    SiteInboxStats,
    ToggleActiveResponse,
    UsersStats,
    AdminUserDetailOut,
    SuspendUserRequest,
    BulkActionRequest,
    BulkActionResult,
    UserRoleUpdateRequest,
    UserStatusUpdateRequest,
)

logger = logging.getLogger(__name__)


class AdminService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    # ---------- Documents ----------

    async def list_documents(
        self,
        status_filter: str | None = None,
        limit: int = 100,
        offset: int = 0,
        *,
        category: str | None = None,
        academic_level: str | None = None,
        language: str | None = None,
        exam_system: str | None = None,
        search: str | None = None,
        archived: bool = False,
        sort: str = "recent",
    ) -> list[AdminDocumentRow]:
        from sqlalchemy import or_
        from app.models.document import Document as D

        stmt = select(D).where(
            D.deleted_at.is_(None),
            D.archived_at.is_(None) if not archived else D.archived_at.isnot(None),
        )
        if status_filter:
            stmt = stmt.where(D.status == status_filter)
        if category:
            stmt = stmt.where(D.category == category)
        if academic_level:
            stmt = stmt.where(D.academic_level == academic_level)
        if language:
            stmt = stmt.where(D.language == language)
        if exam_system:
            stmt = stmt.where(D.exam_system == exam_system)
        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(D.title.ilike(pattern), D.description.ilike(pattern))
            )

        # Sort
        if sort == "recent":
            stmt = stmt.order_by(D.created_at.desc())
        elif sort == "oldest":
            stmt = stmt.order_by(D.created_at.asc())
        elif sort == "size":
            stmt = stmt.order_by(D.size_bytes.desc())
        elif sort == "downloads":
            stmt = stmt.order_by(D.download_count.desc())
        else:
            stmt = stmt.order_by(D.created_at.desc())

        stmt = stmt.limit(limit).offset(offset)
        rows = (await self.session.execute(stmt)).scalars().all()

        from app.models.user import User as U
        # Fetch owners in bulk
        owner_ids = [d.owner_id for d in rows if d.owner_id]
        owners = {}
        if owner_ids:
            owner_rows = (
                await self.session.execute(select(U).where(U.id.in_(owner_ids)))
            ).scalars().all()
            owners = {u.id: u for u in owner_rows}

        results = []
        for d in rows:
            owner = owners.get(d.owner_id)
            results.append(
                AdminDocumentRow(
                    id=d.id,
                    title=d.title,
                    description=d.description,
                    owner_email=owner.email if owner else "",
                    owner_id=d.owner_id,
                    category=d.category,
                    academic_level=d.academic_level,
                    language=d.language or "en",
                    exam_system=d.exam_system,
                    exam_name=d.exam_name,
                    exam_year=d.exam_year,
                    document_type=d.document_type,
                    size_bytes=d.size_bytes or 0,
                    page_count=d.page_count,
                    status=d.status,
                    rejection_reason=d.rejection_reason,
                    moderation_notes=d.moderation_notes,
                    quality_score=d.quality_score or 0.0,
                    download_count=d.download_count or 0,
                    original_filename=d.original_filename,
                    mime_type=d.mime_type,
                    archived_at=d.archived_at,
                    archived_by=d.archived_by,
                    created_at=d.created_at,
                    updated_at=getattr(d, "updated_at", None),
                )
            )
        return results

    @audit_action(
        action="document.approve",
        resource_type="document",
        resource_id_arg="doc_id",
    )
    async def approve(
        self, doc_id: uuid.UUID, admin_id: uuid.UUID | None = None
    ) -> ApproveResponse:
        doc = await self.session.get(Document, doc_id)
        if not doc:
            raise NotFoundError("Document not found.")
        doc.status = DOC_STATUS_APPROVED
        await self.session.commit()

        try:
            n_chunks = await index_document(self.session, doc)
            await self.session.commit()
            logger.info("rag_index_done doc_id=%s chunks=%d", doc.id, n_chunks)
        except Exception as exc:
            await self.session.rollback()
            logger.exception("rag_index_failed doc_id=%s error=%s", doc.id, exc)

        return ApproveResponse(id=doc.id, status=doc.status)

    @audit_action(
        action="document.reject",
        resource_type="document",
        resource_id_arg="doc_id",
    )
    async def reject(
        self,
        doc_id: uuid.UUID,
        reason: str,
        admin_id: uuid.UUID | None = None,
    ) -> RejectResponse:
        doc = await self.session.get(Document, doc_id)
        if not doc:
            raise NotFoundError("Document not found.")
        doc.status = DOC_STATUS_REJECTED
        doc.rejection_reason = reason
        await self.session.commit()
        return RejectResponse(id=doc.id, status=doc.status, reason=reason)

    # ---------- Stats ----------

    async def get_stats(self) -> AdminStatsOut:
        now = datetime.now(timezone.utc)
        week_ago = now - timedelta(days=7)
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

        users_total = (
            await self.session.execute(select(func.count(User.id)))
        ).scalar_one()
        users_active = (
            await self.session.execute(
                select(func.count(User.id)).where(User.is_active.is_(True))
            )
        ).scalar_one()
        users_admins = (
            await self.session.execute(
                select(func.count(User.id)).where(User.is_admin.is_(True))
            )
        ).scalar_one()
        users_new = (
            await self.session.execute(
                select(func.count(User.id)).where(User.created_at >= week_ago)
            )
        ).scalar_one()

        docs_total = (
            await self.session.execute(select(func.count(Document.id)))
        ).scalar_one()
        docs_pending = (
            await self.session.execute(
                select(func.count(Document.id)).where(
                    Document.status == DOC_STATUS_UNDER_REVIEW
                )
            )
        ).scalar_one()
        docs_approved = (
            await self.session.execute(
                select(func.count(Document.id)).where(
                    Document.status == DOC_STATUS_APPROVED
                )
            )
        ).scalar_one()

        papers_total = (
            await self.session.execute(select(func.count(Paper.id)))
        ).scalar_one()
        papers_published = (
            await self.session.execute(
                select(func.count(Paper.id)).where(
                    Paper.status == PAPER_STATUS_PUBLISHED
                )
            )
        ).scalar_one()
        papers_draft = (
            await self.session.execute(
                select(func.count(Paper.id)).where(
                    Paper.status == PAPER_STATUS_DRAFT
                )
            )
        ).scalar_one()

        sessions_today = (
            await self.session.execute(
                select(func.count(StudySession.id)).where(
                    StudySession.created_at >= today_start
                )
            )
        ).scalar_one()
        uploads_today = (
            await self.session.execute(
                select(func.count(Document.id)).where(
                    Document.created_at >= today_start
                )
            )
        ).scalar_one()

        unread_contact_messages = (
            await self.session.execute(
                select(func.count(ContactMessage.id)).where(
                    ContactMessage.status == "new"
                )
            )
        ).scalar_one()
        pending_reviews = (
            await self.session.execute(
                select(func.count(Review.id)).where(Review.status == "pending")
            )
        ).scalar_one()
        newsletter_subscribers = (
            await self.session.execute(
                select(func.count(NewsletterSubscriber.id)).where(
                    NewsletterSubscriber.status == "active"
                )
            )
        ).scalar_one()
        recent_newsletter_subscribers = (
            await self.session.execute(
                select(func.count(NewsletterSubscriber.id)).where(
                    NewsletterSubscriber.status == "active",
                    NewsletterSubscriber.created_at >= week_ago,
                )
            )
        ).scalar_one()

        return AdminStatsOut(
            users=UsersStats(
                total=users_total,
                active=users_active,
                admins=users_admins,
                new_this_week=users_new,
            ),
            documents=DocumentsStats(
                total=docs_total,
                pending=docs_pending,
                approved=docs_approved,
            ),
            papers=PapersStats(
                total=papers_total,
                published=papers_published,
                draft=papers_draft,
            ),
            activity=ActivityStats(
                sessions_today=sessions_today,
                uploads_today=uploads_today,
            ),
            site_inbox=SiteInboxStats(
                unread_contact_messages=unread_contact_messages,
                pending_reviews=pending_reviews,
                newsletter_subscribers=newsletter_subscribers,
                recent_newsletter_subscribers=recent_newsletter_subscribers,
            ),
        )

    # ---------- Users ----------

    async def list_users(
        self,
        search: str | None,
        limit: int,
        offset: int,
        *,
        role: str | None = None,
        status: str | None = None,
        verified: bool | None = None,
    ) -> list[AdminUserRow]:
        rows, _ = await self.list_users_with_total(
            search, limit, offset, role=role, status=status, verified=verified
        )
        return rows

    async def list_users_with_total(
        self,
        search: str | None,
        limit: int,
        offset: int,
        *,
        role: str | None = None,
        status: str | None = None,
        verified: bool | None = None,
    ) -> tuple[list[AdminUserRow], int]:
        stmt = select(User).where(User.deleted_at.is_(None))
        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    User.email.ilike(pattern),
                    User.full_name.ilike(pattern),
                )
            )
        if role == "admin":
            stmt = stmt.where(User.is_admin.is_(True))
        elif role == "student":
            stmt = stmt.where(User.is_admin.is_(False))
        if status == "active":
            stmt = stmt.where(User.is_active.is_(True))
        elif status == "suspended":
            stmt = stmt.where(User.is_active.is_(False))
        if verified is True:
            stmt = stmt.where(User.is_verified.is_(True))
        elif verified is False:
            stmt = stmt.where(User.is_verified.is_(False))

        total = (
            await self.session.execute(select(func.count()).select_from(stmt.subquery()))
        ).scalar_one()

        stmt = stmt.order_by(User.created_at.desc()).limit(limit).offset(offset)
        rows = (await self.session.execute(stmt)).scalars().all()
        return [AdminUserRow.model_validate(u) for u in rows], int(total)

    @audit_action(
        action="user.update_status",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def update_user_status(
        self,
        user_id: uuid.UUID,
        payload: UserStatusUpdateRequest,
        admin_id: uuid.UUID | None = None,
    ) -> AdminUserRow:
        user = (
            await self.session.execute(
                select(User).where(User.id == user_id, User.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if not user:
            raise NotFoundError("User not found.")
        if payload.is_active is False and user.id == admin_id:
            raise ValidationError("Cannot suspend yourself.")

        if payload.is_active is not None:
            user.is_active = payload.is_active
            if payload.is_active is False:
                user.suspended_at = datetime.now(timezone.utc)
                user.suspended_by = admin_id
                user.suspension_reason = payload.reason or "Suspended by admin"
            else:
                user.suspended_at = None
                user.suspended_by = None
                user.suspension_reason = None

        if payload.is_verified is not None:
            user.is_verified = payload.is_verified

        await self.session.commit()
        await self.session.refresh(user)
        return AdminUserRow.model_validate(user)

    @audit_action(
        action="user.update_role",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def update_user_role(
        self,
        user_id: uuid.UUID,
        payload: UserRoleUpdateRequest,
        admin_id: uuid.UUID | None = None,
    ) -> AdminUserRow:
        user = (
            await self.session.execute(
                select(User).where(User.id == user_id, User.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if not user:
            raise NotFoundError("User not found.")
        if payload.is_admin is False and user.id == admin_id:
            raise ValidationError("Cannot remove admin privileges from yourself.")

        if payload.is_admin is not None:
            user.is_admin = payload.is_admin
        if payload.role_name and admin_id is not None:
            await RoleService(self.session).assign_role(
                user_id=user.id,
                role_name=payload.role_name,
                granted_by=admin_id,
            )
        await self.session.commit()
        await self.session.refresh(user)
        return AdminUserRow.model_validate(user)

    @audit_action(
        action="user.reset_password",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def trigger_password_reset(
        self,
        user_id: uuid.UUID,
        admin_id: uuid.UUID | None = None,
    ) -> ResetPasswordResponse:
        import secrets

        user = (
            await self.session.execute(
                select(User).where(User.id == user_id, User.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if not user:
            raise NotFoundError("User not found.")

        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(minutes=settings.OTP_EXPIRES_MINUTES)
        otp = OTPCode(
            user_id=user.id,
            email=user.email,
            code=f"{secrets.randbelow(1_000_000):06d}",
            purpose="reset_password",
            expires_at=expires_at,
        )
        self.session.add(otp)
        await self.session.commit()

        has_smtp = bool(settings.SMTP_USER and settings.SMTP_PASS) or bool(settings.RESEND_API_KEY)
        delivery_status = "sent" if has_smtp else "BLOQUÉ PAR : service email SMTP"
        return ResetPasswordResponse(
            user_id=user.id,
            email=user.email,
            reset_initiated=True,
            delivery_status=delivery_status,
            expires_at=expires_at,
        )

    @audit_action(
        action="user.soft_delete",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def soft_delete_user(
        self,
        user_id: uuid.UUID,
        admin_id: uuid.UUID | None = None,
    ) -> AdminUserRow:
        user = (
            await self.session.execute(
                select(User).where(User.id == user_id, User.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if not user:
            raise NotFoundError("User not found.")
        if user.id == admin_id:
            raise ValidationError("Cannot delete your own account.")

        now = datetime.now(timezone.utc)
        user.deleted_at = now
        user.is_active = False
        await self.session.commit()
        await self.session.refresh(user)
        return AdminUserRow.model_validate(user)

    @audit_action(
        action="user.bulk_delete",
        resource_type="user",
    )
    async def bulk_delete_users(
        self,
        user_ids: list[uuid.UUID],
        admin_id: uuid.UUID | None = None,
    ) -> BulkActionResult:
        now = datetime.now(timezone.utc)
        succeeded = 0
        failed = 0
        errors: list[str] = []
        for uid in user_ids:
            try:
                if uid == admin_id:
                    failed += 1
                    errors.append(f"Skipped self ({uid})")
                    continue
                user = (
                    await self.session.execute(
                        select(User).where(User.id == uid, User.deleted_at.is_(None))
                    )
                ).scalar_one_or_none()
                if not user:
                    failed += 1
                    errors.append(f"Not found: {uid}")
                    continue
                user.deleted_at = now
                user.is_active = False
                succeeded += 1
            except Exception as exc:
                failed += 1
                errors.append(f"{uid}: {exc}")
        await self.session.commit()
        return BulkActionResult(succeeded=succeeded, failed=failed, errors=errors)

    @audit_action(
        action="document.soft_delete",
        resource_type="document",
        resource_id_arg="doc_id",
    )
    async def soft_delete_document(
        self,
        doc_id: uuid.UUID,
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        doc = (
            await self.session.execute(
                select(Document).where(Document.id == doc_id, Document.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if not doc:
            raise NotFoundError("Document not found.")
        now = datetime.now(timezone.utc)
        doc.deleted_at = now
        doc.archived_at = now
        doc.archived_by = admin_id
        doc.status = DOC_STATUS_ARCHIVED
        await self.session.commit()
        return {"id": str(doc.id), "deleted_at": now.isoformat(), "status": doc.status}

    @audit_action(
        action="user.toggle_active",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def toggle_user_active(
        self, user_id: uuid.UUID, admin_id: uuid.UUID | None = None
    ) -> ToggleActiveResponse:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User not found.")
        user.is_active = not user.is_active
        await self.session.commit()
        return ToggleActiveResponse(id=user.id, is_active=user.is_active)

    @audit_action(
        action="user.promote",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def promote_user(
        self, user_id: uuid.UUID, admin_id: uuid.UUID | None = None
    ) -> PromoteResponse:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User not found.")
        user.is_admin = True
        await self.session.commit()
        return PromoteResponse(id=user.id, is_admin=user.is_admin)

    # ---------- Papers ----------

    async def create_paper(
        self,
        uploader_id: uuid.UUID,
        *,
        title: str,
        subject: str,
        exam_system: str,
        exam_level: str,
        exam_year: int | None,
        language: str,
        description: str | None,
        file_name: str,
        file_data: bytes,
        mime_type: str,
    ) -> PaperDetail:
        name_lower = file_name.lower()
        if not any(name_lower.endswith(ext) for ext in ALLOWED_PAPER_EXTENSIONS):
            raise ValidationError(
                f"File extension not allowed. Use one of: {ALLOWED_PAPER_EXTENSIONS}"
            )
        if mime_type not in ALLOWED_PAPER_MIME_TYPES:
            raise ValidationError(
                f"MIME type not allowed. Use one of: {ALLOWED_PAPER_MIME_TYPES}"
            )
        if len(file_data) > MAX_PAPER_SIZE_BYTES:
            raise ValidationError(
                f"File too large ({len(file_data)} bytes). Max is {MAX_PAPER_SIZE_BYTES}."
            )

        paper = Paper(
            title=title,
            description=description,
            subject=subject,
            exam_system=exam_system,
            exam_level=exam_level,
            exam_year=exam_year,
            language=language,
            status=PAPER_STATUS_PUBLISHED,
            file_name=file_name,
            file_size=len(file_data),
            mime_type=mime_type,
            file_data=file_data,
            uploader_id=uploader_id,
        )
        self.session.add(paper)
        await self.session.commit()
        await self.session.refresh(paper)
        return self._to_detail(paper)

    async def list_papers(
        self,
        *,
        subject: str | None = None,
        exam_system: str | None = None,
        exam_level: str | None = None,
        exam_year: int | None = None,
        search: str | None = None,
        limit: int = 100,
        offset: int = 0,
    ) -> list[PaperRow]:
        stmt = select(Paper).order_by(Paper.created_at.desc())
        if subject:
            stmt = stmt.where(Paper.subject == subject)
        if exam_system:
            stmt = stmt.where(Paper.exam_system == exam_system)
        if exam_level:
            stmt = stmt.where(Paper.exam_level == exam_level)
        if exam_year:
            stmt = stmt.where(Paper.exam_year == exam_year)
        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(Paper.title.ilike(pattern))
        stmt = stmt.limit(limit).offset(offset)
        rows = (await self.session.execute(stmt)).scalars().all()
        return [PaperRow.model_validate(p) for p in rows]

    async def get_paper(self, paper_id: uuid.UUID) -> PaperDetail:
        paper = await self.session.get(Paper, paper_id)
        if not paper:
            raise NotFoundError("Paper not found.")
        return self._to_detail(paper)

    async def update_paper(
        self,
        paper_id: uuid.UUID,
        *,
        title: str | None = None,
        subject: str | None = None,
        exam_system: str | None = None,
        exam_level: str | None = None,
        exam_year: int | None = None,
        language: str | None = None,
        status: str | None = None,
    ) -> PaperDetail:
        paper = await self.session.get(Paper, paper_id)
        if not paper:
            raise NotFoundError("Paper not found.")
        if title is not None:
            paper.title = title
        if subject is not None:
            paper.subject = subject
        if exam_system is not None:
            paper.exam_system = exam_system
        if exam_level is not None:
            paper.exam_level = exam_level
        if exam_year is not None:
            paper.exam_year = exam_year
        if language is not None:
            paper.language = language
        if status is not None:
            paper.status = status
        await self.session.commit()
        await self.session.refresh(paper)
        return self._to_detail(paper)

    async def delete_paper(self, paper_id: uuid.UUID) -> None:
        paper = await self.session.get(Paper, paper_id)
        if not paper:
            raise NotFoundError("Paper not found.")
        await self.session.delete(paper)
        await self.session.commit()

    async def get_paper_file(self, paper_id: uuid.UUID) -> tuple[bytes, str, str]:
        paper = await self.session.get(Paper, paper_id)
        if not paper:
            raise NotFoundError("Paper not found.")
        return paper.file_data, paper.file_name, paper.mime_type


    # ---------- Phase 2: User detail + suspension ----------

    async def get_user_detail(
        self, user_id: uuid.UUID
    ) -> AdminUserDetailOut:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User not found.")

        # Counts
        docs_count = (
            await self.session.execute(
                select(func.count(Document.id)).where(Document.owner_id == user_id)
            )
        ).scalar_one() if hasattr(Document, "owner_id") else 0

        papers_count = (
            await self.session.execute(
                select(func.count(Paper.id)).where(Paper.uploader_id == user_id)
            )
        ).scalar_one()

        sessions_count = (
            await self.session.execute(
                select(func.count(Session.id)).where(
                    Session.user_id == user_id,
                    Session.revoked_at.is_(None),
                )
            )
        ).scalar_one()

        # Roles
        role_rows = (
            await self.session.execute(
                select(Role.name)
                .join(UserRole, UserRole.role_id == Role.id)
                .where(UserRole.user_id == user_id)
            )
        ).scalars().all()

        # Education
        edu = user.education_profile

        return AdminUserDetailOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            preferred_language=user.preferred_language,
            country_code=user.country_code,
            is_active=user.is_active,
            is_verified=user.is_verified,
            is_admin=user.is_admin,
            suspended_at=user.suspended_at,
            suspended_by=user.suspended_by,
            suspension_reason=user.suspension_reason,
            created_at=user.created_at,
            last_login_at=None,
            documents_count=docs_count,
            papers_count=papers_count,
            sessions_count=sessions_count,
            roles=list(role_rows),
            education_system=(edu.education_system if edu else None),
            education_level=(edu.level if edu else None),
            education_program=(edu.program if edu else None),
            subjects=list(edu.subjects or []) if edu else [],
        )

    @audit_action(
        action="user.suspend",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def suspend_user(
        self,
        user_id: uuid.UUID,
        reason: str,
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User not found.")
        if user.is_admin and user.id == admin_id:
            raise ValidationError("Cannot suspend yourself.")
        user.is_active = False
        user.suspended_at = datetime.now(timezone.utc)
        user.suspended_by = admin_id
        user.suspension_reason = reason
        await self.session.commit()
        return {"id": str(user.id), "is_active": False, "reason": reason}

    @audit_action(
        action="user.revoke_sessions",
        resource_type="user",
        resource_id_arg="user_id",
    )
    async def revoke_sessions(
        self,
        user_id: uuid.UUID,
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User not found.")
        now = datetime.now(timezone.utc)
        # Fetch all active sessions then mark each as revoked
        active_sessions = (
            await self.session.execute(
                select(Session).where(
                    Session.user_id == user_id,
                    Session.revoked_at.is_(None),
                )
            )
        ).scalars().all()
        count = 0
        for s in active_sessions:
            s.revoked_at = now
            count += 1
        await self.session.commit()
        return {"id": str(user_id), "revoked": count}

    @audit_action(
        action="user.bulk_suspend",
        resource_type="user",
    )
    async def bulk_suspend(
        self,
        user_ids: list[uuid.UUID],
        reason: str | None,
        admin_id: uuid.UUID | None = None,
    ) -> BulkActionResult:
        now = datetime.now(timezone.utc)
        succeeded = 0
        failed = 0
        errors: list[str] = []
        for uid in user_ids:
            try:
                if uid == admin_id:
                    failed += 1
                    errors.append(f"Skipped self ({uid})")
                    continue
                user = await self.session.get(User, uid)
                if not user:
                    failed += 1
                    errors.append(f"Not found: {uid}")
                    continue
                user.is_active = False
                user.suspended_at = now
                user.suspended_by = admin_id
                user.suspension_reason = reason or "Bulk suspension"
                succeeded += 1
            except Exception as exc:
                failed += 1
                errors.append(f"{uid}: {exc}")
        await self.session.commit()
        return BulkActionResult(succeeded=succeeded, failed=failed, errors=errors)

    @audit_action(
        action="user.bulk_promote",
        resource_type="user",
    )
    async def bulk_promote(
        self,
        user_ids: list[uuid.UUID],
        admin_id: uuid.UUID | None = None,
    ) -> BulkActionResult:
        succeeded = 0
        failed = 0
        errors: list[str] = []
        for uid in user_ids:
            try:
                user = await self.session.get(User, uid)
                if not user:
                    failed += 1
                    errors.append(f"Not found: {uid}")
                    continue
                user.is_admin = True
                succeeded += 1
            except Exception as exc:
                failed += 1
                errors.append(f"{uid}: {exc}")
        await self.session.commit()
        return BulkActionResult(succeeded=succeeded, failed=failed, errors=errors)


    # ---------- Phase 3: Archiving + Bulk ----------

    @audit_action(
        action="document.archive",
        resource_type="document",
        resource_id_arg="doc_id",
    )
    async def archive_document(
        self,
        doc_id: uuid.UUID,
        reason: str | None = None,
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        doc = await self.session.get(Document, doc_id)
        if not doc:
            raise NotFoundError("Document not found.")
        doc.archived_at = datetime.now(timezone.utc)
        doc.archived_by = admin_id
        if reason:
            doc.moderation_notes = reason
        await self.session.commit()
        return {"id": str(doc.id), "archived_at": doc.archived_at.isoformat()}

    @audit_action(
        action="document.unarchive",
        resource_type="document",
        resource_id_arg="doc_id",
    )
    async def unarchive_document(
        self,
        doc_id: uuid.UUID,
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        doc = await self.session.get(Document, doc_id)
        if not doc:
            raise NotFoundError("Document not found.")
        doc.archived_at = None
        doc.archived_by = None
        await self.session.commit()
        return {"id": str(doc.id), "archived_at": None}

    @audit_action(
        action="document.bulk_approve",
        resource_type="document",
    )
    async def bulk_approve(
        self,
        document_ids: list[uuid.UUID],
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        succeeded = 0
        failed = 0
        errors: list[str] = []
        for doc_id in document_ids:
            try:
                doc = await self.session.get(Document, doc_id)
                if not doc:
                    failed += 1
                    errors.append(f"Not found: {doc_id}")
                    continue
                doc.status = DOC_STATUS_APPROVED
                succeeded += 1
            except Exception as exc:
                failed += 1
                errors.append(f"{doc_id}: {exc}")
        await self.session.commit()
        return {"succeeded": succeeded, "failed": failed, "errors": errors}

    @audit_action(
        action="document.bulk_reject",
        resource_type="document",
    )
    async def bulk_reject(
        self,
        document_ids: list[uuid.UUID],
        reason: str,
        admin_id: uuid.UUID | None = None,
    ) -> dict:
        succeeded = 0
        failed = 0
        errors: list[str] = []
        for doc_id in document_ids:
            try:
                doc = await self.session.get(Document, doc_id)
                if not doc:
                    failed += 1
                    errors.append(f"Not found: {doc_id}")
                    continue
                doc.status = DOC_STATUS_REJECTED
                doc.rejection_reason = reason
                succeeded += 1
            except Exception as exc:
                failed += 1
                errors.append(f"{doc_id}: {exc}")
        await self.session.commit()
        return {"succeeded": succeeded, "failed": failed, "errors": errors}

    def _to_detail(self, p: Paper) -> PaperDetail:
        return PaperDetail(
            id=p.id,
            title=p.title,
            description=p.description,
            subject=p.subject,
            exam_system=p.exam_system,
            exam_level=p.exam_level,
            exam_year=p.exam_year,
            language=p.language,
            status=p.status,
            file_name=p.file_name,
            file_size=p.file_size,
            mime_type=p.mime_type,
            download_count=p.download_count,
            created_at=p.created_at,
            uploader_id=p.uploader_id,
        )
