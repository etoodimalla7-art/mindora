"""Create question_bank and exam_templates tables for admin D1/D2 workflow.

Revision ID: 0034_admin_questions_exams
Revises: 0033_ai_config_snapshot
Create Date: 2026-11-26
"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0034_admin_questions_exams"
down_revision = "0033_ai_config_snapshot"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "question_bank",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "chapter_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("chapters.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "subject_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("subjects.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "question_type", sa.String(20), nullable=False, server_default="mcq"
        ),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column(
            "options",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column("correct_answer", sa.Text(), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=True),
        sa.Column(
            "difficulty", sa.String(20), nullable=False, server_default="medium"
        ),
        sa.Column("points", sa.Integer(), nullable=False, server_default="1"),
        sa.Column(
            "review_status", sa.String(20), nullable=False, server_default="pending"
        ),
        sa.Column(
            "reviewed_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("review_comment", sa.Text(), nullable=True),
        sa.Column(
            "review_history",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "updated_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index("ix_question_bank_chapter_id", "question_bank", ["chapter_id"])
    op.create_index("ix_question_bank_subject_id", "question_bank", ["subject_id"])
    op.create_index(
        "ix_question_bank_review_status", "question_bank", ["review_status"]
    )

    op.create_table(
        "exam_templates",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column(
            "subject_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("subjects.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("subject", sa.String(120), nullable=False),
        sa.Column(
            "exam_system", sa.String(40), nullable=False, server_default="BAC"
        ),
        sa.Column(
            "exam_level", sa.String(60), nullable=False, server_default="Terminale"
        ),
        sa.Column(
            "question_count", sa.Integer(), nullable=False, server_default="10"
        ),
        sa.Column(
            "duration_minutes", sa.Integer(), nullable=False, server_default="60"
        ),
        sa.Column(
            "question_mode", sa.String(20), nullable=False, server_default="mixed"
        ),
        sa.Column(
            "difficulty", sa.String(20), nullable=False, server_default="medium"
        ),
        sa.Column(
            "is_published", sa.Boolean(), nullable=False, server_default=sa.true()
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "updated_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index("ix_exam_templates_subject_id", "exam_templates", ["subject_id"])


def downgrade() -> None:
    op.drop_index("ix_exam_templates_subject_id", table_name="exam_templates")
    op.drop_table("exam_templates")
    op.drop_index("ix_question_bank_review_status", table_name="question_bank")
    op.drop_index("ix_question_bank_subject_id", table_name="question_bank")
    op.drop_index("ix_question_bank_chapter_id", table_name="question_bank")
    op.drop_table("question_bank")
