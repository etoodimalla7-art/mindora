"""Tests for Phase D (D1, D2, D3, D5) & Phase E (E3) backend additions."""
from __future__ import annotations

from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import delete, select

from app.core.security import create_access_token, hash_password
from app.db.session import AsyncSessionLocal
from app.models.audit_log import AuditLog
from app.models.curriculum import Chapter, ExamTemplate, QuestionBankItem, Subject
from app.models.document import DOC_STATUS_UNDER_REVIEW, Document
from app.models.otp_code import OTPCode
from app.models.support import SupportTicket
from app.models.user import User


async def _make_user(*, is_admin: bool, verified: bool = True, active: bool = True) -> User:
    email = f"pd-{uuid4().hex[:8]}@mindora.dev"
    async with AsyncSessionLocal() as db:
        u = User(
            email=email,
            hashed_password=hash_password("PhaseD2026!"),
            full_name="Phase D User",
            is_admin=is_admin,
            is_active=active,
            is_verified=verified,
        )
        db.add(u)
        await db.commit()
        await db.refresh(u)
        return u


@pytest.mark.asyncio
async def test_d1_d2_questions_second_reviewer_and_exams_crud(client: AsyncClient):
    admin1 = await _make_user(is_admin=True)
    admin2 = await _make_user(is_admin=True)
    h1 = {"Authorization": f"Bearer {create_access_token(subject=str(admin1.id))}"}
    h2 = {"Authorization": f"Bearer {create_access_token(subject=str(admin2.id))}"}

    subj_id = None
    chap_id = None
    q_ids: list[str] = []
    exam_id = None

    try:
        r_subj = await client.post(
            "/api/v1/admin/subjects",
            headers=h1,
            json={
                "slug": f"phys-{uuid4().hex[:6]}",
                "name_fr": "Physique",
                "name_en": "Physics",
                "exam_systems": ["BAC"],
            },
        )
        assert r_subj.status_code == 201, r_subj.text
        subj_id = r_subj.json()["id"]

        r_chap = await client.post(
            "/api/v1/admin/chapters",
            headers=h1,
            json={
                "subject_id": subj_id,
                "title_fr": "Mécanique",
                "title_en": "Mechanics",
                "level": "Terminale",
                "order_index": 1,
            },
        )
        assert r_chap.status_code == 201, r_chap.text
        chap_id = r_chap.json()["id"]

        # Create MCQ, true_false, and text questions as admin1
        r_mcq = await client.post(
            "/api/v1/admin/questions",
            headers=h1,
            json={
                "chapter_id": chap_id,
                "question_type": "mcq",
                "prompt": "Unité de la force en SI ?",
                "options": ["Newton", "Joule", "Watt"],
                "correct_answer": "Newton",
                "difficulty": "easy",
            },
        )
        assert r_mcq.status_code == 201, r_mcq.text
        mcq_id = r_mcq.json()["id"]
        q_ids.append(mcq_id)
        assert r_mcq.json()["review_status"] == "pending"

        r_tf = await client.post(
            "/api/v1/admin/questions",
            headers=h1,
            json={
                "chapter_id": chap_id,
                "question_type": "true_false",
                "prompt": "g ≈ 9.81 m/s² sur Terre.",
                "correct_answer": "Vrai",
            },
        )
        assert r_tf.status_code == 201
        q_ids.append(r_tf.json()["id"])

        # D2: Creator admin1 CANNOT self-approve or self-reject (403)
        r_self = await client.post(
            f"/api/v1/admin/questions/{mcq_id}/approve",
            headers=h1,
            json={"comment": "Self check"},
        )
        assert r_self.status_code == 403

        # D2: Second reviewer admin2 rejects with mandatory comment
        r_rej = await client.post(
            f"/api/v1/admin/questions/{mcq_id}/reject",
            headers=h2,
            json={"comment": "Préciser le symbole N dans l'énoncé."},
        )
        assert r_rej.status_code == 200, r_rej.text
        assert r_rej.json()["review_status"] == "rejected"
        assert len(r_rej.json()["review_history"]) >= 2

        # admin1 updates question -> resets review_status back to pending
        r_upd = await client.put(
            f"/api/v1/admin/questions/{mcq_id}",
            headers=h1,
            json={"prompt": "Quelle est l'unité SI de la force (symbole N) ?"},
        )
        assert r_upd.status_code == 200
        assert r_upd.json()["review_status"] == "pending"

        # admin2 approves
        r_app = await client.post(
            f"/api/v1/admin/questions/{mcq_id}/approve",
            headers=h2,
            json={"comment": "Conforme au programme Terminale C."},
        )
        assert r_app.status_code == 200
        assert r_app.json()["review_status"] == "approved"
        assert r_app.json()["reviewed_by"] == str(admin2.id)

        # Soft delete question
        r_qdel = await client.delete(f"/api/v1/admin/questions/{q_ids[1]}", headers=h1)
        assert r_qdel.status_code == 200
        assert r_qdel.json()["deleted_at"] is not None

        # Exam Template CRUD
        r_exam = await client.post(
            "/api/v1/admin/exams",
            headers=h1,
            json={
                "title": "Bac Blanc Physique 2026",
                "subject_id": subj_id,
                "subject": "Physique",
                "exam_system": "BAC",
                "exam_level": "Terminale",
                "question_count": 20,
                "duration_minutes": 120,
                "question_mode": "mixed",
            },
        )
        assert r_exam.status_code == 201, r_exam.text
        exam_id = r_exam.json()["id"]

        r_eupd = await client.put(
            f"/api/v1/admin/exams/{exam_id}",
            headers=h1,
            json={"duration_minutes": 90},
        )
        assert r_eupd.status_code == 200
        assert r_eupd.json()["duration_minutes"] == 90

        r_edel = await client.delete(f"/api/v1/admin/exams/{exam_id}", headers=h1)
        assert r_edel.status_code == 200
        assert r_edel.json()["deleted_at"] is not None
    finally:
        async with AsyncSessionLocal() as db:
            if exam_id:
                await db.execute(delete(ExamTemplate).where(ExamTemplate.id == exam_id))
            for qid in q_ids:
                await db.execute(delete(QuestionBankItem).where(QuestionBankItem.id == qid))
            if chap_id:
                await db.execute(delete(Chapter).where(Chapter.id == chap_id))
            if subj_id:
                await db.execute(delete(Subject).where(Subject.id == subj_id))
            await db.execute(
                delete(AuditLog).where(AuditLog.admin_id.in_([admin1.id, admin2.id]))
            )
            await db.execute(delete(User).where(User.id.in_([admin1.id, admin2.id])))
            await db.commit()


@pytest.mark.asyncio
async def test_d1_document_soft_delete_and_d3_live_activity(client: AsyncClient):
    admin = await _make_user(is_admin=True)
    headers = {"Authorization": f"Bearer {create_access_token(subject=str(admin.id))}"}
    doc_id = None
    try:
        async with AsyncSessionLocal() as db:
            doc = Document(
                owner_id=admin.id,
                title="Annale Maths",
                description="Sujet complet pour révision",
                original_filename="annale.pdf",
                mime_type="application/pdf",
                size_bytes=128,
                status=DOC_STATUS_UNDER_REVIEW,
            )
            db.add(doc)
            await db.commit()
            await db.refresh(doc)
            doc_id = doc.id

        r_live = await client.get("/api/v1/admin/activity/live", headers=headers)
        assert r_live.status_code == 200, r_live.text
        live = r_live.json()
        assert {"last_5m", "last_1h", "last_24h"} <= set(live["active_users"].keys())
        assert live["documents_pending"] >= 1
        assert isinstance(live["alerts"], list)

        r_del = await client.delete(f"/api/v1/admin/documents/{doc_id}", headers=headers)
        assert r_del.status_code == 200
        assert r_del.json()["deleted_at"] is not None
    finally:
        async with AsyncSessionLocal() as db:
            if doc_id:
                await db.execute(delete(Document).where(Document.id == doc_id))
            await db.execute(delete(AuditLog).where(AuditLog.admin_id == admin.id))
            await db.execute(delete(User).where(User.id == admin.id))
            await db.commit()


@pytest.mark.asyncio
async def test_d5_users_filters_actions_and_e3_contact_alias(client: AsyncClient):
    admin = await _make_user(is_admin=True)
    student1 = await _make_user(is_admin=False, verified=False, active=True)
    student2 = await _make_user(is_admin=False, verified=True, active=True)
    headers = {"Authorization": f"Bearer {create_access_token(subject=str(admin.id))}"}

    try:
        r_list = await client.get(
            "/api/v1/admin/users?role=student&verified=false",
            headers=headers,
        )
        assert r_list.status_code == 200
        assert "x-total-count" in {k.lower() for k in r_list.headers}
        ids = {u["id"] for u in r_list.json()}
        assert str(student1.id) in ids
        assert str(student2.id) not in ids

        r_status = await client.patch(
            f"/api/v1/admin/users/{student1.id}/status",
            headers=headers,
            json={"is_verified": True, "is_active": False, "reason": "Vérification en cours"},
        )
        assert r_status.status_code == 200
        assert r_status.json()["is_verified"] is True
        assert r_status.json()["is_active"] is False

        r_role = await client.patch(
            f"/api/v1/admin/users/{student1.id}/role",
            headers=headers,
            json={"is_admin": True},
        )
        assert r_role.status_code == 200
        assert r_role.json()["is_admin"] is True

        r_reset = await client.post(
            f"/api/v1/admin/users/{student2.id}/reset-password",
            headers=headers,
        )
        assert r_reset.status_code == 200
        assert r_reset.json()["reset_initiated"] is True
        assert r_reset.json()["email"] == student2.email

        r_del = await client.delete(f"/api/v1/admin/users/{student1.id}", headers=headers)
        assert r_del.status_code == 200
        assert r_del.json()["deleted_at"] is not None

        r_bdel = await client.post(
            "/api/v1/admin/users/bulk-delete",
            headers=headers,
            json={"user_ids": [str(student2.id)]},
        )
        assert r_bdel.status_code == 200
        assert r_bdel.json()["succeeded"] == 1

        # E3: direct POST /api/v1/contact
        r_contact = await client.post(
            "/api/v1/contact",
            json={
                "name": "Amina Bello",
                "email": f"contact-{uuid4().hex[:6]}@example.com",
                "subject": "Partenariat lycée",
                "message": "Bonjour, nous souhaitons utiliser Mindora pour nos classes.",
            },
        )
        assert r_contact.status_code == 201, r_contact.text
        ticket_id = r_contact.json()["ticket_id"]
        assert r_contact.json()["status"] == "open"
        async with AsyncSessionLocal() as db:
            await db.execute(delete(SupportTicket).where(SupportTicket.id == ticket_id))
            await db.commit()
    finally:
        async with AsyncSessionLocal() as db:
            await db.execute(
                delete(OTPCode).where(OTPCode.user_id.in_([student1.id, student2.id]))
            )
            await db.execute(delete(AuditLog).where(AuditLog.admin_id == admin.id))
            await db.execute(
                delete(User).where(User.id.in_([admin.id, student1.id, student2.id]))
            )
            await db.commit()
