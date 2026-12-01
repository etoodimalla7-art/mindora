# MINDORA — Architecture & Product Decisions Log

> Decisions prior to Phase P (DEC-001 to DEC-101) covered the initial multi-platform specification and standalone Vite + Express rewrite. Phase P remediation decisions start at **DEC-102**.

---

## DEC-102 — Authoritative Server-Side Persistence Store & Zero-Seed New Accounts (P3)
- **Context**: All student metrics (`120` credits, `9d` streak, fake readiness percentages, `48/34/62` group members, fake notifications, fake support tickets) were previously hydrated from client-side `src/data/seedData.ts` into `localStorage`.
- **Decision**: Introduce an authoritative server-side persistence layer (`server/db.ts`) backed by atomic JSON file writes under `.data/mindora-db.json`, exposed via REST `/api/*` routes in `server.ts`.
  - Newly registered accounts initialize with `credits: 0`, `streakDays: 0`, `totalMinutesStudied: 0`, `readinessPercent: 0`, and **empty** collections (`studyPlans`, `decks`, `mockExams`, `documents`, `notifications`, `supportTickets`).
  - Official reference catalogs (Education Systems/Levels, Subscription Plans, Curated Past Papers) live on the server and are served via catalog endpoints (`/api/settings/public`, `/api/past-papers`, `/api/subscriptions/plans`) without injecting fake personal progress.
  - Study groups compute `memberCount` strictly from actual `memberIds.length` (0 fake members, 0 fake messages).
- **Consequences**: Every KPI on Home, Progress, Profile, and Learn reflects actual database state; empty, loading, and error+retry states become verifiable on every data screen.

## DEC-103 — Zero-Exposure Email OTP Verification & Mailer Architecture (P2)
- **Context**: `src/i18n/translations.ts` exposed `(demo code: 123456)` and `VerifyOtpScreen` pre-filled `"123456"` while validating locally without backend involvement.
- **Decision**:
  - Generate cryptographically random 6-digit OTPs (`crypto.randomInt(100000, 1000000)`) on the server only (`POST /api/auth/register`, `POST /api/auth/send-otp`, and email-change requests).
  - Store only `HMAC-SHA256(salt + ":" + code)` with `10`-minute expiration, max `5` attempts, and `60`-second resend cooldown.
  - Dispatch OTP emails via `server/mailer.ts` supporting `RESEND_API_KEY` (HTTPS API) or `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS` env configuration; in dev mode without mail credentials, write emails **exclusively** to server stdout + `.data/dev-mail.log`.
  - **Never** include the OTP code in any HTTP JSON response or client bundle. Return `401` on invalid/expired codes and `200` on valid verification.
- **Consequences**: Prevents client-side OTP bypass and satisfies strict security hygiene across dev and production environments.

## DEC-104 — Cookie-First Session Auth Inside Preview Iframes (P2 / Security)
- **Context**: Storing session tokens in `localStorage` violates browser token security best practices; AI Studio previews also run inside cross-origin HTTPS iframes.
- **Decision**: Issue opaque random session tokens stored server-side (`sessions` table in `server/db.ts`) via `HttpOnly; Path=/; SameSite=None; Secure; Partitioned` (when HTTPS/forwarded HTTPS) or `HttpOnly; Path=/; SameSite=Lax` (local HTTP) cookies, paired with a custom `X-Requested-With: mindora-web` header check on mutating API calls (`POST`/`PATCH`/`DELETE`) for CSRF defense.
- **Consequences**: Sessions survive page reloads seamlessly without exposing Bearer secrets in `localStorage`, while preserving CSRF protection.

## DEC-105 — Complete MINESEC / MINESUP Education Taxonomy & Specialty Step (P4)
- **Context**: The onboarding wizard omitted foundational & higher-education levels (`Form 1–3`, `6ème`, `5ème`, `2nde`, `1ère`, `HND`, `BTS`, `BREF`, `CAP`, `BEP`, `Licence`, `Master`, `Doctorat`, `PhD`) and lacked a Specialty step.
- **Decision**: Define a structured `EducationLevelCatalogItem` schema (`id`, `name`, `nameFr`, `system`, `systemCategory: "Anglophone" | "Francophone" | "Professional" | "International"`, `cycle`, `source: "MINESEC" | "MINESUP" | "INTERNATIONAL"`, `order`, `specialties`) served via `GET /api/settings/public`. Expand `OnboardingWizardScreen` to include explicit `System -> Level -> Specialty -> Subjects` steps.
- **Consequences**: Students across secondary, technical/vocational (`CAP`, `BEP`, `BREF`, `BTS`, `HND`), and university (`Licence`/`Bachelor`, `Master`, `Doctorat`/`PhD`) tracks receive tailored levels and specialties.

## DEC-106 — Per-User Custom Subjects (`user_custom_subjects`) with Autocomplete (P5)
- **Context**: Students could only pick from 9 hardcoded subjects in `seedCatalog.ts`.
- **Decision**: Add `user_custom_subjects` persistence (`GET/POST/DELETE /api/users/me/custom-subjects`) and return merged `officialSubjects` + authenticated user's `customSubjects` from `GET /api/settings/public`. Provide inline autocomplete search + `"Add subject +"` chip creation in Onboarding, Edit Profile, Planner, AI Tutor, Flashcards, and Mock Exams.
- **Consequences**: Students studying specialized courses (e.g., *Astrophysique*, *Comptabilité OHADA*, *Constitutional Law*) can add and manage their own subjects persistently.

## DEC-107 — Complete Editable Profile & OTP-Gated Email Change (P6)
- **Context**: `ProfileView` only allowed inline edits to `name`, `level`, and `targetExamDate`.
- **Decision**: Add dedicated `/profile/edit` route (`EditProfileView`) backed by `PATCH /api/users/me` supporting `fullName`, `phone` (validated international/Cameroon format), `bio` (200 char cap), `dateOfBirth`, `country`, `city`, `educationSystem`, `level`, `specialty`, `subjects`, `language`, `aiStyle`, and `avatarUrl`. Changing `email` initiates a `change_email` OTP challenge via `POST /api/users/me/verify-email-change` before committing the new email.
- **Consequences**: Full profile lifecycle works end-to-end without dropping email verification integrity.

## DEC-108 — ChatGPT-Grade AI Tutor, Single-Doc RAG Mode & Shareable Chats (P7)
- **Context**: Basic AI Tutor responses felt robotic on casual greetings (`"salut"`), could not isolate RAG to a single chosen document, and lacked clickable citations or share links.
- **Decision**:
  - Upgrade `server.ts` `/api/ai/chat` system prompt with natural warm pedagogical persona + few-shot examples in FR and EN, adapted to student level/specialty.
  - Support explicit `mode` (`"standard" | "rag_document" | "socratic"`) and `attachedDocumentId`: in `rag_document` mode, strictly constrain grounding to the selected document excerpt and return structured citations; in `socratic` mode, guide via targeted hints before giving away final answers.
  - Persist AI conversations server-side with `POST /api/ai/conversations/:id/share` creating read-only public snapshots accessible at `GET /api/ai/shared/:shareId` and UI route `#/shared/:shareId`.
- **Consequences**: Natural human-like tutoring feel on greetings and complex problems alike, verifiable document-only RAG answers, and instant conversation sharing.

## DEC-109 — Official Admin & User-Created Study Groups with Anti-Spam Cap (Q1, Q2)
- **Context**: Study groups lacked role ownership (`owner`/`admin`/`member`), visibility/rules/cover metadata, invite codes, moderation (promote/ban/soft-delete), and an admin management surface.
- **Decision**:
  - Enrich `study_groups` with `language`, `coverImageUrl`, `rules`, `visibility` (`"public" | "private"`), `isOfficial`, `inviteCode`, `deletedAt`, and `members` (`role`, `joinedAt`, `lastReadAt`, `notificationPref`, `bannedUserIds`).
  - Provide admin management routes (`POST/PATCH/DELETE /api/study-groups/:id`, `GET /api/study-groups/recommended`, `/admin/study-groups` UI when `user.role === "admin"`) and allow regular users to create up to `5` active study groups with invite codes (`POST /api/study-groups/:id/invite`, `POST /api/study-groups/join-by-code`) plus owner/admin moderation (`promote`, `ban`).
- **Consequences**: Zero fake study groups on clean accounts; students discover official or peer-created groups safely with anti-spam and moderation enforcement.

## DEC-110 — Real-Time WhatsApp-Style Group & DM Messaging Over WebSockets + Media Store (Q3, Q4)
- **Context**: Group chat only supported basic HTTP text posting without real-time push, media, voice notes, replies, edits, deletes, typing status, or read receipts.
- **Decision**:
  - Attach a `ws` `WebSocketServer` (`noServer: true`) to the Express HTTP server on port `3000`, authenticating upgrades via `mindora_sid` cookie (or `?token=`) for `/api/study-groups/:id/ws`, `/api/dm/:conversationId/ws`, and `/api/battles/:id/ws`.
  - Add validated media upload (`POST /api/media/upload` -> `.data/uploads/*`, max 8 MB, strict MIME allowlist) for chat images, recorded WebM/MP3 voice notes, and PDF/DOC attachments, plus reply quotes, edit/delete, typing events, and `✓✓` read receipts (`readBy` / `readAt`).
- **Consequences**: Instant multi-device sync across group chats, 1-to-1 DMs, and live peer battles without polling hacks.

## DEC-111 — Name-Based 1-to-1 Direct Messages Without Phone Exposure (Q4)
- **Context**: Students requested WhatsApp-style peer messaging without exposing personal phone numbers or emails.
- **Decision**: Expose `GET /api/users/search?q=...` and DM conversation DTOs (`GET/POST /api/dm/conversations`) returning only `id`, `name`, `initials`, `avatarUrl`, `bio`, `level`, `educationSystem`, and `country` — never `phone` or `email`.
- **Consequences**: Full friend discovery and 1-to-1 messaging while protecting student contact privacy.

## DEC-112 — Shareable AI Conversations with Owner Revocation & One-Tap Import (Q5)
- **Context**: Shared AI chats needed link revocation by the owner and one-tap import so recipients can continue the tutoring session inside MINDORA.
- **Decision**: Add `DELETE /api/ai/shared/:shareId` (owner-only revocation) and `POST /api/ai/shared/:shareId/import` (cloning the shared transcript into the authenticated recipient's AI workspace), paired with WhatsApp/native share actions and a `"Continue in MINDORA"` CTA in `SharedChatView`.
- **Consequences**: Frictionless ChatGPT-style conversation sharing and continuation loop.

## DEC-113 — Duolingo-Grade Achievements Engine, Live Peer Battles & Real Leaderboard (Q6)
- **Context**: Gamification lacked automated milestone badges, head-to-head peer quiz battles, and real-data rankings.
- **Decision**:
  - Add 12 official milestone definitions (`ACHIEVEMENTS_CATALOG`) evaluated automatically server-side after study sessions, mock exams, SM-2 reviews, document contributions, group joins, DMs, AI chats, and battles, persisted in `user_achievements`.
  - Implement 10-question, 5-minute peer quiz battles (`POST /api/battles`, `accept`, `decline`, `submit-answer`, `GET /api/battles/:id`, WS sync) and a real-user leaderboard (`GET /api/leaderboard` filtered by global/level/subject, zero fake entries).
- **Consequences**: Authentic competitive motivation strictly tied to real verified user work.

## DEC-114 — Milestone Confetti & Safe Tactile Feedback Utility (Q6 / R10)
- **Context**: Milestones (unlocking achievements, winning battles, completing key actions) needed celebratory feedback without violating accessibility preferences.
- **Decision**: Create `src/utils/feedback.ts` wrapping `canvas-confetti` (honoring `prefers-reduced-motion: reduce`) and guarded `navigator.vibrate` haptics alongside existing toast notifications.
- **Consequences**: Responsive, delightful milestone feedback across desktop and mobile browsers.

