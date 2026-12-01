"""Idempotent Super Admin bootstrap script for MINDORA Admin Portal.

Usage:
    python -m scripts.seed_admin_demo
"""
from __future__ import annotations

import asyncio
from datetime import date, timedelta

from sqlalchemy import select

from app.core.permissions import Permission
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.credit import CreditLedger
from app.models.role import Role, UserRole
from app.models.user import EducationProfile, Profile, User
from app.services.credit_service import CreditService

ADMIN_EMAIL = "admin@mindora.dev"
ADMIN_DEFAULT_PASSWORD = "MindoraAdmin2024!"


async def seed_admin_demo() -> None:
    async with AsyncSessionLocal() as session:
        admin = (
            await session.execute(select(User).where(User.email == ADMIN_EMAIL))
        ).scalar_one_or_none()

        created = False
        if not admin:
            admin = User(
                email=ADMIN_EMAIL,
                hashed_password=hash_password(ADMIN_DEFAULT_PASSWORD),
                full_name="MINDORA Super Admin",
                preferred_language="fr",
                country_code="CM",
                is_admin=True,
                is_active=True,
                is_verified=True,
            )
            session.add(admin)
            await session.flush()
            created = True
        else:
            admin.hashed_password = hash_password(ADMIN_DEFAULT_PASSWORD)
            admin.full_name = admin.full_name or "MINDORA Super Admin"
            admin.is_admin = True
            admin.is_active = True
            admin.is_verified = True
            admin.deleted_at = None
            admin.suspended_at = None
            admin.suspension_reason = None

        # Ensure Profile
        profile = (
            await session.execute(select(Profile).where(Profile.user_id == admin.id))
        ).scalar_one_or_none()
        if not profile:
            session.add(
                Profile(
                    user_id=admin.id,
                    bio="Administrateur principal MINDORA",
                    timezone="Africa/Douala",
                    preferences={"notifications_email": True},
                )
            )

        # Ensure EducationProfile
        edu = (
            await session.execute(
                select(EducationProfile).where(EducationProfile.user_id == admin.id)
            )
        ).scalar_one_or_none()
        if not edu:
            session.add(
                EducationProfile(
                    user_id=admin.id,
                    education_system="BAC",
                    level="Terminale",
                    program="Sciences",
                    subjects=["Mathematics", "Physics", "Chemistry"],
                    goals=["Supervision académique MINDORA"],
                    target_exam_date=date.today() + timedelta(days=120),
                    study_preferences={"onboarding_completed": True},
                )
            )

        # Ensure super_admin RBAC Role + assignment
        super_role = (
            await session.execute(select(Role).where(Role.name == "super_admin"))
        ).scalar_one_or_none()
        if not super_role:
            super_role = Role(
                name="super_admin",
                description="Full platform administrator access",
                default_permissions=[p.value for p in Permission],
                is_system=True,
            )
            session.add(super_role)
            await session.flush()

        existing_ur = (
            await session.execute(
                select(UserRole).where(
                    UserRole.user_id == admin.id,
                    UserRole.role_id == super_role.id,
                )
            )
        ).scalar_one_or_none()
        if not existing_ur:
            session.add(
                UserRole(
                    user_id=admin.id,
                    role_id=super_role.id,
                    granted_by=admin.id,
                )
            )

        # Ensure starter credits
        existing_credit = (
            await session.execute(
                select(CreditLedger).where(CreditLedger.user_id == admin.id).limit(1)
            )
        ).scalar_one_or_none()
        if not existing_credit:
            await CreditService(session).grant_signup_bonus(admin.id)

        await session.commit()
        action = "created" if created else "updated"
        print(f"Admin seed {action}: {ADMIN_EMAIL} (role=super_admin, is_admin=True, 2FA=required)")


if __name__ == "__main__":
    asyncio.run(seed_admin_demo())
