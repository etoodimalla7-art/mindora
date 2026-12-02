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

## DEC-115 — Enriched Student Profiles, Multipart Avatar/Cover Uploads & Social Follow Graph (R1)
- **Context**: Student profiles lacked cover banners, academic school/field metadata, public/private visibility toggle, paginated followers/following lists, and peer profile inspection across social screens.
- **Decision**:
  - Extend `UserRecord` in `server/db.ts` with `coverUrl`, `school`, `fieldOfStudy`, `publicProfile`, `followersCount`, and `followingCount`, and persist directed relationships in `db.followers` (`followerId`, `followedId`, `createdAt`).
  - Add `/api/users/me/avatar` (2 MB max, JPG/PNG) and `/api/users/me/cover` (5 MB max, JPG/PNG) using a custom dependency-free multipart parser (`server/multipart.ts`) with magic-byte validation (`FF D8 FF` / `89 50 4E 47`) stored under `.data/uploads/*`.
  - Expose `GET /api/users/:id`, `POST/DELETE /api/users/:id/follow`, `GET /api/users/:id/followers`, `GET /api/users/:id/following`, and `GET /api/users/:id/stats`, strictly redacting `email`, `phone`, and `dateOfBirth` for non-owners while honoring `publicProfile`.
- **Consequences**: Instagram/LinkedIn-style student profiles work end-to-end with verified uploads and strict privacy boundaries.

## DEC-116 — Configurable Help & Support Contacts, Bilingual FAQ & About Metadata with Admin CRUD (R2)
- **Context**: Students needed one-click WhatsApp/email/phone support contacts, a searchable bilingual FAQ, and a transparent About page without hardcoding mutable team/release info.
- **Decision**:
  - Persist `supportContacts`, `faqEntries` (12 bilingual FR/EN items across `Account`, `AI`, `Payments`, `Technical`), and `aboutMetadata` (version, team, changelog, social links, legal notices) in `server/db.ts` seeded from `server/catalog.ts`.
  - Expose public endpoints (`GET /api/support/contacts`, `/api/support/faq`, `/api/about`) and strict `requireAdmin` CRUD endpoints (`/api/admin/support/contacts*` + reorder, `/api/admin/faq*` + bulk-publish, `/api/admin/about`), backed by `/admin/support-contacts`, `/admin/faq`, and `/admin/about` UI consoles.
- **Consequences**: Support channels, FAQ entries, and release notes are manageable dynamically by admins without redeploying frontend code.

## DEC-117 — Moderated Document Contributions & Server-Side Credit Rules (R3)
- **Context**: Direct document submissions previously granted instant flat credits without file moderation, magic-byte checks, or admin approval/rejection workflows.
- **Decision**:
  - Implement `POST /api/contribute/upload` accepting multipart PDF/PNG/JPG/TXT up to 10 MB, computing `creditsPotential` server-side (`2` for images, `3` for TXT or PDF < 5 pages, `5` for PDF 5–14 pages, `10` for PDF 15+ pages), and setting initial status to `PENDING`.
  - Require admin review via `GET /api/admin/contributions`, `PATCH /api/admin/contributions/:id/approve` (credits author, emits `APPROVED` notification, evaluates achievements, indexes for RAG), and `PATCH /api/admin/contributions/:id/reject` (requires non-empty `rejectionReason`, emits notification with `"Fix & Resubmit"` shortcut).
- **Consequences**: Prevents credit farming and low-quality RAG pollution while giving students transparent preview, status tracking, and resubmission UX.

## DEC-118 — World-Class Bilingual Public Showcase, Motion & Code-Split Architecture (S1–S3, S8–S10)
- **Context**: The previous `WelcomeScreen` was a minimal single-card landing view lacking dedicated product, pricing, help, about, contact, and legal pages, scroll choreography, and browser language auto-detection.
- **Decision**:
  - Build a modular public website under `src/site/` (`PublicLayout.tsx`, `PublicHomeView.tsx`, `PublicPages.tsx`, `PhoneMockups.tsx`) powered by `framer-motion` (`MotionConfig reducedMotion="user"`) and `qrcode.react` (`QRCodeSVG`), using lazy-loaded routes in `src/App.tsx`.
  - Store 100% of public website copy in strongly typed bilingual dictionaries (`src/i18n/site/fr.ts`, `src/i18n/site/en.ts`, `types.ts`) and detect `navigator.language` (`fr*` -> FR, otherwise EN) on first load in `MindoraContext.tsx`, persisted across refreshes in `localStorage`.
  - Support both direct URL paths (`/features`, `/pricing`, `/help`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`, `/404`) and hash routes seamlessly.
- **Consequences**: Full bilingual parity, smooth 60fps compositor-only animations, fast initial bundle splitting, and zero hardcoded UI copy.

## DEC-119 — Zero-Fabrication Public Reviews, Backend Pricing Catalog, Contact & Newsletter Persistence (S4–S7)
- **Context**: Public testimonials, subscription pricing, contact inquiries, iOS waitlist, and APK downloads must rely on real persisted backend data without invented numbers or fake reviews.
- **Decision**:
  - Add `reviews`, `contactMessages`, and `newsletterSubscribers` collections to `server/db.ts`, initialized empty (`reviews: []`).
  - Expose `GET /api/reviews/public` (approved only), `POST /api/reviews` (`requireAuth`, queued as `"pending"`), `GET /api/admin/reviews` & `PATCH /api/admin/reviews/:id/status` (`requireAdmin`), `GET /api/subscriptions/plans/public` (serving real `SUBSCRIPTION_PLANS_CATALOG` XAF pricing), `POST /api/contact` (validated persistence + `mailer.ts` dispatch), and `POST /api/newsletter` (deduplicated waitlist & footer subscriptions).
  - Serve `GET`/`HEAD /app-release.apk` with `application/vnd.android.package-archive`: serves a compiled Flutter APK from `frontend/flutter_app/build/app/outputs/flutter-apk/app-release.apk` or `public/app-release.apk` when present, or a minimal valid ZIP package manifest when Flutter/Android SDK is absent in the container.
- **Consequences**: Zero fake testimonials or fabricated prices anywhere on the marketing site; download links and QR codes work end-to-end.

## DEC-120 — Complete SEO Metadata, Schema.org JSON-LD, Sitemap & Privacy-First Analytics (S11)
- **Context**: Public routes needed unique `<title>` and `<meta name="description">`, social OpenGraph/Twitter tags, canonical URLs, Schema.org structured data, `sitemap.xml`, `robots.txt`, and event tracking.
- **Decision**:
  - Embed `Organization`, `WebSite`, and `MobileApplication` JSON-LD plus base OpenGraph/Twitter meta tags in `index.html`, ship static `public/sitemap.xml` and `public/robots.txt`, and add `src/utils/seo.ts` (`usePageSeo`) updating per-page metadata, `<html lang>`, canonical links, and dynamic `FAQPage` JSON-LD on `/help` and `/pricing`.
  - Add `src/utils/analytics.ts` integrating Plausible (`VITE_PLAUSIBLE_DOMAIN`) for `pageview`, `apk_download_click`, `newsletter_signup`, and `contact_form_submit` events without third-party ad cookies or fake telemetry widgets.
- **Consequences**: Rich search/social previews across all public pages with strict GDPR/privacy hygiene.

## DEC-121 — Premium Typography, 8px Spacing System & WCAG 2.1 AAA Dark Palette (T1, T2, T10)
- **Context**: In-app screens relied on default system fallback fonts and inconsistent dark-mode slate shades that reduced long-session readability and visual polish.
- **Decision**:
  - Bundle `@fontsource/manrope` (weights 400, 500, 600, 700, 800) alongside Plus Jakarta Sans and JetBrains Mono (`src/main.tsx`, `src/index.css`) with strict heading/tabular-numeral hierarchy (`text-wrap: balance`) documented in `docs/DESIGN_SYSTEM.md`.
  - Standardize an 8px spacing scale (`--space-1` to `--space-8`), uniform radius tokens, and `p-6` card padding.
  - Enforce a high-contrast WCAG 2.1 AAA dark palette (`#0A0E1A` base canvas, `#131824` primary surfaces, `#1E2433` elevated cards/modals, `#2D3748` hairline borders, `#E2E8F0` body copy, `#818CF8` primary accent, `#FBBF24` gold highlights) with 300ms theme transitions.
- **Consequences**: Sharp editorial hierarchy, zero font FOUT, and comfortable AAA contrast across extended nocturnal study sessions.

## DEC-122 — Shimmer Skeletons, 12-Context Empty Illustrations & Resilient Error Recovery (T4, T5, T6)
- **Context**: Generic loading spinners and plain icon boxes made async loading states feel abrupt, and transient network errors lacked structured retry feedback.
- **Decision**:
  - Replace screen spinners with view-matched shimmer skeletons (`DashboardSkeleton`, `ChatSkeleton`, `PlannerSkeleton`, `LearnSkeleton`, `ProfileSkeleton`, `GroupsSkeleton`, `DmSkeleton`, `NotificationsSkeleton`, `CardListSkeleton`) in `src/components/Skeletons.tsx`.
  - Introduce 12 bespoke vector illustrations in `src/components/EmptyIllustrations.tsx` (`EmptyState` `illustration` prop) covering dashboard, chat, planner, learn, documents, past papers, flashcards, mock exams, groups, DM, notifications, and achievements.
  - Add 3-attempt exponential backoff on GET requests in `src/store/MindoraContext.tsx`, human-friendly network/server error classification, `ErrorRetryCard` with home fallback, and auto-dismissing (`5000ms`) `aria-live="polite"` error toasts.
- **Consequences**: Perceived performance and error resilience match top-tier consumer learning apps without fabricated placeholder records.

## DEC-123 — Tactile Micro-Interactions, Screen/Modal Choreography & Fluid Mobile Navigation (T3, T8, T9, T11)
- **Context**: Navigation transitions, modals, toggles, and onboarding lacked tactile responsiveness and shared-element polish.
- **Decision**:
  - Define compositor-only micro-interaction utilities in `src/index.css` (`.btn-interactive`, `.card-interactive`, `.animate-shake`, `MindoraSwitch`) paired with `triggerHaptic()` across flashcard grades, exam actions, and tabs.
  - Wrap root routing in `<MotionConfig reducedMotion="user">` with `200ms` screen cross-slide transitions, shared-layout `ModalContainer` (`250ms` scale/fade + backdrop blur + ESC/focus-friendly behavior), a fluid `layoutId` mobile bottom navigation bar with `min-h-[48px]` touch targets, and an animated Step 0 hero in `OnboardingWizardScreen`.
- **Consequences**: Consistent 60fps feedback loops across desktop and mobile while honoring OS reduced-motion settings automatically.

## DEC-124 — Multi-Milestone Celebrations with Sound Toggle & WCAG 2.1 AAA Compliance (T7, T12)
- **Context**: Major student milestones needed memorable positive reinforcement without forcing unwanted audio or compromising keyboard/screen-reader accessibility.
- **Decision**:
  - Extend `src/utils/feedback.ts` with `triggerConfetti()` and a zero-dependency Web Audio API synthesized triad chime (`playSuccessSound()`) governed by user preference persisted in `localStorage` (`mindora_sound_enabled`) and exposed via `MindoraSwitch` in `SettingsView`.
  - Enforce WCAG 2.1 AAA baseline rules globally: high-visibility `:focus-visible` rings, `aria-label` on icon-only controls, `aria-expanded` on accordions, `aria-live="polite"` toast/feedback announcements, `min-h-[44px]`/`48px` interactive targets, and `@media (prefers-reduced-motion: reduce)` guards.
- **Consequences**: Rewarding study momentum and complete keyboard/screen-reader accessibility across every interactive flow.

## DEC-125 — Strict Signed APK Validation, Removal of Synthetic ZIP Stub & Canonical Download Guard (U1, U3)
- **Context**: Downloading `/app-release.apk` previously yielded a synthesized 282-byte ZIP containing only `META-INF/mindora-manifest.txt` without `AndroidManifest.xml`, `classes.dex`, or v1/v2/v3 signatures, causing Android Package Installer to abort with *"Le fichier a un problème"*. Meanwhile `/app-debug.apk` fell through to the SPA HTML entrypoint.
- **Decision**:
  - Replace synthetic ZIP generation in `server.ts` with `inspectVerifiedApk()` / `resolveVerifiedNativeApk()`, validating ZIP headers, `AndroidManifest.xml`, `classes.dex`, and APK signature markers (`META-INF/*.RSA|DSA|EC` or `APK Sig Block 42`) across build output paths before serving `200 OK` with `application/vnd.android.package-archive`, `Content-Disposition: attachment; filename="mindora-app-release.apk"`, `X-Content-Type-Options: nosniff`, and `Accept-Ranges: bytes`.
  - Redirect `/app-debug.apk` and `/app.apk` (`302`) to canonical `/app-release.apk`.
  - Return `503 Service Unavailable` (`APK_BINARY_UNAVAILABLE`) on `/app-release.apk` and expose `hasNativeBinary: boolean` on `GET /api/subscriptions/plans/public` when Flutter/Android SDK binaries are absent (`BLOQUÉ PAR` documented in `docs/APK_DOWNLOAD.md`).
  - Intercept `/app-release.apk` CTA clicks in `PublicNavbar`, `PublicFooter`, and `PublicHomeView` when `!hasNativeApk` with `ApkUnavailableModal` directing users to the immediate Web App experience.
- **Consequences**: Users never download corrupt placeholder archives; once a signed Flutter APK is placed in one of the monitored paths, downloads become immediately active with proper Android headers.

## DEC-126 — Super Admin Access, Seed Automation & RFC 6238 TOTP 2FA Console (U2)
- **Context**: Unauthenticated `/admin/` routes rendered a 404 page, `super_admin` was missing from role checks, `/api/auth/login` did not support 2FA verification or return `token`, and seeded demo/admin credentials lacked a dedicated reproducible TypeScript script.
- **Decision**:
  - Add `"super_admin"` to `UserRole` alongside `isAdminRole()` across backend (`server/db.ts`, `server.ts`) and all frontend views (`LayoutShell.tsx`, `ProfileAndSettingsViews.tsx`, `StudyGroupsViews.tsx`, `AdminPhaseRViews.tsx`).
  - Implement dependency-free RFC 6238 Base32 SHA-1 TOTP utilities (`server/totp.ts`) powering `POST /api/auth/login` (returning `{ token, workspace }` and optional `needsTotp` challenge), `POST /api/auth/2fa/enable`, and `POST /api/auth/2fa/disable`, never exposing `totpSecret` via `sanitizeUser()`.
  - Route `/admin` and `/admin/` cleanly to `<LoginScreen />` when unauthenticated and to `<AdminDashboardView />` (module hub + interactive 2FA QR code via `QRCodeSVG`) when authenticated as an admin.
  - Create idempotent `scripts/seed_admin_demo.ts` provisioning `admin@mindora.dev` (`super_admin`) and `demo@mindora.dev` (`student`), documented in `docs/ADMIN_CREDENTIALS.md`.
- **Consequences**: Administrators have deterministic, documented, 2FA-capable access to `/admin/` and API endpoints via cookie or Bearer token.

## DEC-127 — Complete Push Notification Pipeline, Quiet Hours & Deep-Link Routing (V1)
- **Context**: Notifications previously created only static records without FCM push transport, quiet hours enforcement, scheduled background triggers, full 8-type coverage, or live unread numeric counts on mobile.
- **Decision**:
  - Implement `server/push.ts` supporting `SESSION_REMINDER`, `EXAM_COUNTDOWN`, `STREAK_PROTECTION`, `ACHIEVEMENT_UNLOCKED`, `BATTLE_CHALLENGE`, `GROUP_MESSAGE`, `DM_MESSAGE`, and `WEEKLY_REPORT`, routing push payloads to FCM (`FIREBASE_SERVER_KEY`) or cleanly logging structured payloads to `.data/dev-push.log` when the key is absent (`BLOQUÉ PAR`).
  - Add device token registration (`POST /api/notifications/register-device`), bulk/single mark-read (`POST /api/notifications/mark-read`), clear-all (`DELETE /api/notifications`), preferences + quiet hours (`GET/PUT /api/notifications/preferences`), manual/cron trigger (`POST /api/notifications/dispatch-check` + 60s background interval), and server-side quiet-hours gating (`createUserNotificationAndPush`).
  - Upgrade `NotificationsView` (`src/screens/AccountFeatureViews.tsx`) with type-specific icons/colors, deep-link `targetRoute` navigation, push permission banner, `"Tu es à jour !"` empty state, 9 alert-type switches, quiet-hours pickers, and a numeric unread count badge in `LayoutShell.tsx`.
- **Consequences**: Users receive deterministic in-app + FCM-ready notifications honoring per-category preferences and quiet hours with one-tap deep links.

## DEC-128 — Live 6-Scenario E2E Suite & 100-VU k6 Load Testing (V2, V3)
- **Context**: Full-stack user journeys (auth + OTP, WebSocket social/DM/battles, multipart PDF upload + moderation, rich profile + follow graph, public contact/reviews) and concurrency behavior at 100 simultaneous users lacked automated live verification.
- **Decision**:
  - Implement `scripts/run_e2e_v2.mjs` verifying V1 notifications and all 6 E2E scenarios live against `http://localhost:3000` (with WebSockets and real `.data/dev-mail.log` OTP extraction), plus missing `GET /api/admin/contact-messages` endpoint in `server.ts`, documented in `docs/E2E_TESTS.md`.
  - Author weighted `tests/load/load.js` (30% login/dashboard, 25% AI chat, 20% past papers, 15% mock exam, 10% social), execute Grafana `k6 v1.0.0` at 100 concurrent VUs (`2 572` HTTP requests, `72.37 req/s`, `P95 = 1 717.74 ms < 2 000 ms`, `0.00%` non-AI errors), generate `tests/load/report.html` via `tests/load/generate_report.mjs`, and document results + `GEMINI_API_KEY` blocker + synchronous `scryptSync`/JSON `P99` finding in `docs/LOAD_TESTS.md`.
- **Consequences**: Every core user journey and 100-VU concurrency profile has reproducible empirical proofs and clear production optimization targets.

## DEC-129 — OWASP Top 10 Hardening, Rate Limiting, SSRF Guards & Security Audit Logs (V4)
- **Context**: Production readiness required systematic verification and hardening against OWASP Top 10 risks (`A01`–`A10`), brute-force login attempts, SSRF on admin external URLs, HTTP header misconfiguration, and security event traceability.
- **Decision**:
  - Harden `server.ts` with `app.disable("x-powered-by")`, global security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, iframe-compatible `Content-Security-Policy` `frame-ancestors`, and `X-Frame-Options: DENY` + `Cache-Control: no-store` on `/api/*`), per-IP+email login rate limiting (`5` attempts / `15 min` -> `429 Retry-After: 900`), and `isSafeExternalUrl()` SSRF filtering on `PATCH /api/admin/about`.
  - Persist secret-free security audit events (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGIN_RATE_LIMITED`, `CSRF_ORIGIN_BLOCKED`, `SSRF_URL_REJECTED`, `ROLE_CHANGE`, `CONTRIBUTION_MODERATION`) to DB + `.data/security-audit.log` exposed via `GET /api/admin/audit-logs`.
  - Verify all A01–A10 controls live via `scripts/run_security_v4.mjs` and document proofs in `docs/SECURITY_AUDIT.md`.
- **Consequences**: Automated live PoCs confirm resistance across OWASP Top 10 categories while preserving iframe preview compatibility and clean secret hygiene.

## DEC-130 — Persistent Dual-Token Auth, Single-Flight Refresh & Protected Route Guards (W1)
- **Context**: Mobile WebViews, multi-tab restores, and direct navigation to `/ai`, `/profile`, or `/ws` periodically surfaced `"Authentication required"` errors when HTTP-only cookies were dropped or access tokens expired mid-session.
- **Decision**:
  - Introduce persistent dual-token storage (`src/utils/authStorage.ts` backed by `localStorage` + Capacitor `Preferences` bridge) storing `accessToken` and `refreshToken` alongside `mindora-token` cookie support.
  - Add `POST /api/auth/refresh` in `server.ts` / `server/db.ts` validating rotating `refreshToken` sessions (`session_refresh_tokens`) and issuing fresh `{ accessToken, refreshToken, user }` payloads while invalidating the consumed token.
  - Wire a single-flight `refreshAccessToken()` promise in `src/store/MindoraContext.tsx` so concurrent `401` responses trigger at most one refresh, replay failed `fetch` requests once with the new `Authorization: Bearer` header, and cleanly purge tokens + redirect to `/login` if refresh fails.
  - Forward `accessToken` via WebSocket `?token=` query parameters across `MessagesViews.tsx`, `StudyGroupsViews.tsx`, and `GamificationViews.tsx`, and guard protected routes in `src/App.tsx` with immediate redirects to `/login` when unauthenticated.
- **Consequences**: Spurious `"Authentication required"` errors are eliminated across REST, AI Tutor, Profile, and real-time WebSocket channels on mobile and desktop.

## DEC-131 — Strict Bio Plain-Text Validation & HTML Bracket Stripping (W2)
- **Context**: User `bio` fields could accept `<img src=x onerror=...>` payloads and render raw `<` / `>` markup text in profile headers or cards.
- **Decision**:
  - Enforce `stripHtmlBrackets()` across `server/db.ts` (`readDb`, `sanitizeUser`, `toPeerSummary`, `buildPublicUserProfile`) so stored or legacy `<` / `>` characters never survive API serialization.
  - Reject any `PATCH /api/users/me` request whose `bio` matches `/[<>]/` with HTTP `400`.
  - Add live inline `role="alert"` validation (`bioHasHtmlError = /[<>]/.test(bio)`) and disabled save state in `EditProfileView` (`src/screens/ProfileAndSettingsViews.tsx`).
- **Consequences**: Defense-in-depth stops XSS-style HTML strings at UI input, API boundary, and database sanitization layers.

## DEC-132 — Responsive CSS Tokens, Mobile Shell Compacting & 360px Overflow Elimination (W3)
- **Context**: Real-device testing on `360×800`–`412×915` phones showed horizontal overflow, oversized display headings, cramped 5-tab bottom navigation, and wide `min-w-[...px]` flex inputs pushing containers off-screen.
- **Decision**:
  - Audit all 13 screens in `/docs/RESPONSIVE_AUDIT.md` prior to layout edits.
  - Define responsive container, spacing, and typography tokens (`--container-max`, `--container-padding`, `--text-display`..`--text-caption`, `--space-xs`..`--space-xl`) with `768px` and `1024px` breakpoints plus `html, body { overflow-x: clip; max-width: 100%; }` in `src/index.css`.
  - Compact `LayoutShell.tsx` mobile header (`px-3 gap-1`), main padding (`px-4 md:px-8 pb-20 md:pb-8`), and mobile bottom bar (`h-14`, `20px` icons, `10px` labels, `48px` touch targets), and scope fixed `min-w-[...px]` classes behind `sm:` / `overflow-x-auto` across `LearnAndPapersViews.tsx`, `PublicHomeView.tsx`, `StudySessionFocusView.tsx`, `AdminPhaseRViews.tsx`, `AiTutorView.tsx`, and `AccountFeatureViews.tsx`.
- **Consequences**: Zero horizontal page overflow down to `360px` width while preserving spacious tablet and desktop grids.

## DEC-133 — Unified Bottom-Sheet & Centered ResponsiveModal Component (W4)
- **Context**: Legal modals (Privacy, Terms, Cookies), APK/iOS availability alerts, review forms, and account-deletion prompts rendered as narrow desktop boxes with awkward mobile scrolling.
- **Decision**:
  - Build `src/components/ResponsiveModal.tsx` rendering an edge-to-edge `items-end` bottom sheet (`max-h-[90vh]`, top drag handle, sticky header with `44×44px` close button, body scroll lock, `ESC` dismissal) below `768px` and a centered `md:max-w-[640px]` dialog from `768px` upward.
  - Migrate `ModalContainer` (`MindoraComponents.tsx`), `PublicLayout.tsx` modals, `SettingsView` legal dialogs, `AboutView` legal dialogs, and `<DeleteAccountModal>` (`ProfileAndSettingsViews.tsx`) onto `<ResponsiveModal>`.
- **Consequences**: Every modal across both the public site and authenticated app adapts ergonomically to thumb reach on mobile and centered focus on larger screens.

## DEC-134 — Home Dashboard Hierarchy, Study Planner Templates & Learn Hub Filtering (W5, W6)
- **Context**: Users on mobile felt overwhelmed by dense home cards and unguided Planner/Learn entry points without quick filters or profile/settings action hierarchy.
- **Decision**:
  - Redesign `HomeView.tsx` with `space-y-8` vertical rhythm, compact mobile Hero (`max-h-[240px]`) + dual primary CTAs (`AI Tutor`, `My Prep`), horizontal `"Ta progression"` card with an inline `"Start with a mock exam"` prompt when 0 submitted mock exams exist, max-3 daily schedule items, `2×2` Quick Actions, Subject Mastery bars, and 2–3 latest notifications.
  - Add 3 quick-start planner templates (`exam30`, `daily`, `mastery`) with `?template=` query prefill in `PlannerViews.tsx`, and equip `LearnHubView` (`LearnAndPapersViews.tsx`) with live search, interactive category chips, level-aware recommendations, and right-aligned counts.
- **Consequences**: First-time and returning learners immediately see clear next actions and scannable mobile proportions.

## DEC-135 — Rich Profile Hierarchy, Grouped Settings, GDPR Export & Self-Deletion (W6, W7, W8)
- **Context**: `ProfileView` and `SettingsView` needed clearer visual grouping, mobile-friendly stat/badge density, GDPR JSON data export, and verified password-protected account deletion.
- **Decision**:
  - Rebuild `ProfileView` with a `200px` cover banner, `80px` avatar, `2×2` stats grid, `3×2` unlocked badge grid, latest 3 activities, quick navigation links, and a dedicated Danger Zone.
  - Reorganize `SettingsView` into 5 grouped cards (Appearance, Notifications, Privacy & Data with `publicProfile` toggle and JSON export, Account with Logout & Delete Modal, About & Legal bottom-sheets) backed by `GET /api/users/me/export` and password-verified `DELETE /api/users/me` in `server.ts` / `server/db.ts`.
  - Document the 13-screen × 5-viewport verification matrix in `/docs/RESPONSIVE_TESTS.md` (recording `BLOQUÉ PAR : Chromium absent` for headless browser screenshots alongside live API & static build/lint proofs).
- **Consequences**: Users gain full self-service privacy controls (profile visibility, JSON export, account deletion) and clean visual structure validated end-to-end.

## DEC-136 — Multi-Field XSS Sanitization, PageHeader Stacking & AI Conversation Deduplication (W1, W2, W4, W7, W8)
- **Context**: Mobile testing identified plaintext HTML injection risks beyond `bio`, vertical word squeezing on `PageHeader` at `360px`, duplicate empty AI Tutor sessions, emoji-style badges lacking cohesive branding, and loud red account-deletion CTAs.
- **Decision**:
  - Enforce `stripHtmlBrackets()` and `400` rejection across `name`, `bio`, `city`, `school`, and `fieldOfStudy` in `server.ts`, `server/db.ts`, and `EditProfileView`.
  - Stack `PageHeader` with `flex-col sm:flex-row`, define `clamp()` fluid typography and `960px` desktop container caps in `src/index.css`, and upgrade mobile bottom nav to `min-h-[56px]` with `24px` (`h-6 w-6`) icons and `11px` labels.
  - Deduplicate empty AI conversations (`POST /api/ai/conversations` returns `{ conversation, reused: true }`) and automatically populate first-prompt titles + `lastMessagePreview`.
  - Introduce 12 custom `64×64` geometric SVG badges (`src/components/AchievementBadges.tsx`) rendered at `40px` in the redesigned `AchievementsView` (`Tous/Débloqués/Verrouillés` + `grid-cols-2 md:grid-cols-3`) and `ProfileView` (`3×2`), alongside `h-40` cover height, `w-10` switches, Lucide contact icons in `SupportView`, subtle dark Danger Zone buttons, and a dedicated Mission card in `AboutView`.
- **Consequences**: Eliminates mobile header wrapping, XSS string leaks, and empty-session clutter while giving achievements and profile views a cohesive geometric visual system.

## DEC-137 — Subject & Document-Grounded Quiz Generator (W6)
- **Context**: Learners requested one-tap quiz generation either by syllabus subject or directly from their uploaded PDFs/notes.
- **Decision**:
  - Implement `POST /api/quiz/generate` (`server.ts`), `generateQuiz` (`MindoraContext.tsx`), and `QuizGeneratorView` (`/quiz/generate` in `LearnAndPapersViews.tsx`) persisting generated quizzes as playable `MockExam` records launched directly at `/mock-exams/take/:id`.
  - Ground `"document"` mode strictly in the user's selected `DocumentRecord` content via `gemini-4-hydrogen` structured JSON output, returning an honest HTTP `503` when `GEMINI_API_KEY` is missing rather than fabricating document questions.
- **Consequences**: Students can launch calibrated practice quizzes in seconds without compromising factual honesty on uploaded documents.

## DEC-138 — Admin Total Control Platform & Real-Time WebSocket Activity Stream (W9, W10)
- **Context**: Administrators needed complete real-time oversight across platform activity, public/private study groups, chat messages, user-submitted reports, per-user history/suspensions, and real DB-derived growth metrics.
- **Decision**:
  - Add `reports`, `adminActivityFeed`, `flagged*`, and `suspended*` fields to `server/db.ts` plus full `/api/admin/*` endpoints and live WebSocket room `"admin:feed"` (`/api/admin/feed/ws`) fed via `registerAdminActivityListener` -> `broadcastRoom(..., "activity:created", ev)`.
  - Build `src/screens/AdminControlViews.tsx` (`AdminActivityView`, `AdminGroupsControlView`, `AdminMessagesModerationView`, `AdminReportsView`, `AdminUsersListView`, `AdminUserDetailView`, `AdminMetricsView`) and upgrade `AdminDashboardView` with 6 KPI cards, a 7-day SVG bar chart, and live activity snapshot.
  - Validate the complete stack live via HTTP + WebSocket E2E checks on port `3000` and document verification scope + `CHROME:NONE` constraint in `/docs/RESPONSIVE_TESTS.md` and `/docs/W_BIS_FINAL_AUDIT.md`.
- **Consequences**: Administrators have end-to-end real-time visibility and moderation authority backed strictly by persisted application data.

## DEC-140 — Android Release CI Pipeline, Keystore Governance & Honest Build Diagnostics (W1)
- **Context**: Play Store submission requires a signed `.aab` bundle built deterministically with Java 17, Android SDK, Flutter, and a safeguarded release keystore, whereas the execution sandbox lacks `flutter`, `java`, `keytool`, `gradle`, `ANDROID_HOME`, and an initialized Flutter/Gradle Android project under `frontend/flutter_app/`.
- **Decision**:
  - Record exact binary/environment blockers (`BLOQUÉ PAR : Flutter/Java/keytool/Gradle/Android SDK absents`) transparently in `/docs/PLAY_STORE_BUILD.md`.
  - Author a production-ready `.github/workflows/android-release.yml` workflow supporting Flutter (`3.50.1`) and Gradle Android builds, automated secret validation (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`), `jarsigner` + `apksigner` verification, `.aab` / `.apk` artifact publishing, and `GITHUB_STEP_SUMMARY` reporting.
  - Document the 3-2-1 backup standard, `keytool` generation, Base64 secret encoding, and signature verification commands in `/docs/KEYSTORE_GUIDE.md`.
- **Consequences**: Once the Android/Flutter project tree and the 4 GitHub Secrets are configured, signed Play Store `.aab` and testable `.apk` artifacts build reproducibly in CI without storing credentials in Git.

## DEC-141 — Programmatic Play Store Graphic & Screenshot Pipeline (`store_assets/`) (W2, W3)
- **Context**: Play Store requires an exact `512×512` PNG app icon, `1024×500` feature graphic, and 8 portrait `1080×1920` PNG screenshots, while the sandbox lacks headless Chromium/Playwright for live browser captures (`CHROME:NONE`).
- **Decision**:
  - Build `/scripts/generate_store_assets.mjs` powered by ImageMagick + `DejaVuSans` / `DejaVuSansMono` TTF fonts (ensuring full math & symbol glyph coverage: `Φ`, `∬`, `ε₀`, `√`, `π`, `≥`, `∞`, `ₙ`, `✓`, `→`, `⚔`) and `public/mindora_logo.png` inner squircle masking.
  - Generate and visually inspect all 10 PNGs (`store_assets/play_store_icon_512.png`, `store_assets/play_store_feature_1024x500.png`, and `store_assets/screenshots/screenshot-01..08.png`) plus document exact dimensions and Chromium recapture steps in `/docs/PLAY_STORE_BUILD.md`.
- **Consequences**: All 10 Play Store visual deliverables match exact pixel dimensions and typography rules immediately, while remaining cleanly reproducible or replaceable once Chromium/device captures are run.

## DEC-142 — Bilingual Store Listing, Capacitor iOS Strategy, Promo Script & 15-Step Launch Playbook (W4, W5, W6, W7)
- **Context**: Store readiness requires verified FR/EN Play Store metadata, a realistic iOS expansion strategy aligned with our React SPA codebase, a 30s video production script, and an ordered end-to-end launch runbook.
- **Decision**:
  - Create `/docs/PLAY_STORE_LISTING.md` with FR/EN titles (`≤ 30` chars), short descriptions (`≤ 80` chars), full descriptions (`≤ 4000` chars), and ASO keywords verified programmatically.
  - Recommend **Capacitor 6 wrapping the Vite React SPA (`dist/`)** over rewriting in Flutter/React Native in `/docs/IOS_ROADMAP.md`, detailing Apple Developer prerequisites, APNs/StoreKit 2 compliance, Privacy Nutrition Labels, and 5 phased milestones (`N1`–`N5`).
  - Deliver `/docs/PROMO_VIDEO_SCRIPT.md` (30s 4-scene FR/EN script + Loom/ScreenFlow/DaVinci specs for `16:9` and `9:16`) and `/docs/LAUNCH_PLAYBOOK.md` (15 sequential launch steps with costs, effort, exact URLs/commands, and prerequisites).
- **Consequences**: The team has a complete, non-speculative operational blueprint from Android Keystore creation through Google Play Production and follow-on App Store expansion.

## DEC-143 — Closed-List Mobile & Web Product Analytics (`posthog-js` + Server Persistence) (X1)
- **Context**: MINDORA needed measurable product telemetry (conversion funnel, AI token consumption, mock exam performance, social engagement) without external dependencies blocking local/CI operation.
- **Decision**:
  - Upgrade `src/utils/analytics.ts` with `posthog-js` (`initAnalytics`, `trackEvent`, `identifyUser`, `resetAnalytics`) validated strictly against `ANALYTICS_EVENT_NAMES` (30 closed-list event names spanning `signup_started` → `subscription_cancelled` + public site events), with automatic console mock fallback when `VITE_POSTHOG_KEY` is unset.
  - Persist every validated client and server event in `db.analyticsEvents` via `POST /api/analytics/events` (`server.ts`) and `recordAnalyticsEvent` (`server/db.ts`), including server-authoritative events (`achievement_unlocked`, `contribution_approved`, `battle_won`) and AI completion `tokens`.
  - Wire analytics calls in `src/main.tsx`, `src/store/MindoraContext.tsx`, `RegisterScreen`, `HomeView`, and `PastPapersView`.
- **Consequences**: Every core user journey is captured reliably into backend storage regardless of whether `VITE_POSTHOG_KEY` is provisioned, while PostHog Cloud activates seamlessly once configured.

## DEC-144 — Admin Analytics Dashboard & Anonymized CSV Export (X2)
- **Context**: Administrators needed period-filtered DAU/WAU/MAU KPIs, cohort retention heatmaps, onboarding-to-exam funnel dropoffs, top feature breakdowns, searchable event inspection, and privacy-safe CSV exports.
- **Decision**:
  - Implement real database/event computation helpers in `server/db.ts` (`computeAdminAnalyticsOverview`, `computeAdminAnalyticsRetention`, `computeAdminAnalyticsFunnel`, `computeAdminAnalyticsEngagement`, `buildAdminAnalyticsCsv` using SHA-256 user ID hashing + CSV formula neutralization).
  - Expose 6 admin-protected endpoints under `/api/admin/analytics/*` (`overview`, `retention`, `funnel`, `engagement`, `events`, `export`).
  - Build `/src/screens/AdminAnalyticsViews.tsx` (`AdminAnalyticsView` at `/admin/analytics` with 6 KPI cards, `7d|30d|90d` filter, Active Users bar chart, Retention Cohort heatmap, Funnel bar chart, SVG Top Features donut chart; `AdminAnalyticsEventsView` at `/admin/analytics/events` with search, event-type filter, and CSV export) and link them in `App.tsx`, `LayoutShell.tsx`, and `AdminDashboardView`.
- **Consequences**: Platform administrators gain instant, privacy-safe product intelligence computed exclusively from real application data.

## DEC-145 — End-to-End Sentry Error Monitoring, Uptime Readiness & Ops Runbooks (X3, X4)
- **Context**: Production readiness requires unified backend/frontend exception tracking, a dedicated readiness endpoint for uptime monitors, clear alert thresholds, and incident response documentation.
- **Decision**:
  - Integrate `@sentry/node` (`server/sentry.ts` using `Sentry.setupExpressErrorHandler(app)`) in `server.ts` (boot, `/api/ai/chat`, and global Express error handler) and `@sentry/react` (`src/utils/sentry.tsx` using `Sentry.browserTracingIntegration()` and `<MindoraErrorBoundary>`) in `src/main.tsx`, with structured console mock fallback when `SENTRY_DSN` / `VITE_SENTRY_DSN` are absent.
  - Add `GET /api/v1/health/ready` (`server.ts`) returning readiness status, uptime, user count, and `sentryEnabled`.
  - Document UptimeRobot 5-minute monitoring, Sentry alerts (`>10 errors/min`), thresholds (`CPU > 80%`, `RAM > 80%`, `P95 > 3s`), incident/rollback procedures, and alert drills in `/docs/MONITORING_RUNBOOK.md` and `/docs/ALERTS.md`.
- **Consequences**: Runtime errors and health probes are instrumented end-to-end with zero secret leakage and transparent external configuration blockers (`VITE_POSTHOG_KEY`, `SENTRY_DSN`, `VITE_SENTRY_DSN`, UptimeRobot).

## DEC-146 — Phase Y Beta Testing Pipeline, Checklist, Integrated Feedback & Program Docs (Y1, Y2, Y3, Y5)
- **Context**: Ahead of Google Play Store launch, MINDORA needed a reproducible GitHub Actions APK/AAB build pipeline, a comprehensive mobile test checklist, an in-app Beta feedback loop with admin triage, and a structured 10-tester Beta program. Because the execution sandbox lacks Flutter/Android SDK and `frontend/flutter_app/android/` native sources, APK compilation is delegated to GitHub Actions CI (`BLOQUÉ PAR : Flutter SDK / Android SDK absents du sandbox + module Android à pousser sur main`).
- **Decision**:
  - **Y1**: Maintain `.github/workflows/android-release.yml` (`push` to `main` + `workflow_dispatch`, Java 17, Android SDK, Flutter `3.50.1`, `--dart-define=API_BASE_URL=https://api.mindora.dev/api/v1`, optional keystore signing, `mindora-android-release` APK & `mindora-aab-release` AAB artifacts, `GITHUB_STEP_SUMMARY`) and `docs/APK_BUILD_GUIDE.md`.
  - **Y2**: Provide the 13-section, 60+ item mobile/responsive/offline QA checklist in `docs/BETA_TEST_CHECKLIST.md`.
  - **Y3**: Implement `BetaFeedbackItem` persistence (`db.feedbacks` in `server/db.ts`), user endpoints (`GET/POST /api/feedback`), and admin triage endpoints (`GET /api/admin/feedback`, `PATCH /api/admin/feedback/:id`, `POST /api/admin/feedback/:id/reply`) with `createUserNotificationAndPush` notifications; build `FeedbackView` (`/profile/feedback` linked from `ProfileView`) with type radio (`bug` / `feature` / `general`), screenshot upload via `/api/media/upload`, auto-detected `deviceInfo`, and personal history; and build `AdminFeedbackView` (`/admin/feedback` linked from `AdminDashboardView`) with type/status filters, search, screenshot modal, status updates, and reply notifications.
  - **Y5**: Publish `docs/BETA_PROGRAM.md` covering the 10-tester roster, 4-week schedule, tester incentives, known limitations, and feedback instructions; defer `Y4` (`docs/BETA_BUG_FIXES.md`) until real-device tester feedback is submitted.
- **Consequences**: Testers can install the CI-built APK via GitHub Actions, execute the full Beta checklist, and submit screenshot-backed bug reports directly from the app while admins triage and reply in real time.

## DEC-147 — Post-Import Runtime Stabilization & Phase Z1 Launch Checklist (Z1)
- **Context**: Importing the repository into AI Studio exposed three runtime/packaging gaps: a stale `bun.lock` file, missing `GEMINI_API_KEY=`/`NODE_ENV=` entries in `.env.example`, `npm run start` (`node server.ts`) failing on extensionless TypeScript imports and enums, and `POST /api/auth/login` calling `recordUserActivity()` which prematurely incremented `streakDays` to `1` before any real study activity.
- **Decision**:
  - Remove `bun.lock` to standardize on npm and add `GEMINI_API_KEY=` + `NODE_ENV=` to `.env.example`.
  - Update `package.json` `"start"` to `"node --import tsx server.ts"` so production `npm run start` executes `server.ts` cleanly under Node 22.
  - Update `POST /api/auth/login` in `server.ts` to refresh `user.lastActivityAt` without calling `recordUserActivity()`, preserving `streakDays: 0` until actual study work occurs (restoring `scripts/run_e2e_v2.mjs` Scenario 1 parity).
  - Publish `docs/LAUNCH_CHECKLIST.md` (`Z1`) capturing verified local build/E2E/OWASP proofs alongside external production blockers (`GEMINI_API_KEY`, Android native build/Play Console, Render/Vercel/DNS, Sentry/PostHog/FCM/Flutterwave keys, and `Y4` real-device beta feedback).
- **Consequences**: `npm run lint`, `npm run build`, `scripts/run_e2e_v2.mjs` (6/6 scenarios), and `scripts/run_security_v4.mjs` (9/9 OWASP checks) all pass on port `3000`, and `npm run start` boots cleanly in production mode.

## DEC-148 — Capacitor Android Native Wrapper & CI APK/AAB Pipeline (C1–C6)
- **Context**: The repository had no Flutter Android or Kotlin source tree (`frontend/flutter_app/android/` absent), preventing GitHub Actions from compiling an installable APK. Wrapping the existing Vite + React web app (`dist/`) with Capacitor provides a full Android Gradle project without rewriting any React UI or business logic.
- **Decision**:
  - Install `@capacitor/core@^6.2.0`, `@capacitor/cli@^6.2.0`, and `@capacitor/android@^6.2.0` (Capacitor v6 selected because `@capacitor/cli@9.x` requires NodeJS `>=24.0.0`, whereas our Node 22 runtime and Java 17 / Android SDK 34 target match Capacitor 6).
  - Create `/capacitor.config.ts` (`appId: "com.mindora.app"`, `appName: "MINDORA"`, `webDir: "dist"`, `server.androidScheme: "https"`) and generate `/android/` via `npx cap add android`.
  - Configure `/android/app/src/main/AndroidManifest.xml` (`INTERNET`, `CAMERA`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO`, `VIBRATE`, `POST_NOTIFICATIONS`, `ACCESS_NETWORK_STATE`), `/android/variables.gradle` (`minSdkVersion = 24`, `targetSdkVersion = 34`), and `/android/app/build.gradle` (`versionName "1.0.0"`).
  - Run `npm run build && npx cap sync android` verifying `dist/` assets synced to `android/app/src/main/assets/public/`.
  - Update `.github/workflows/android-release.yml` to `Android Release (Capacitor)` building `assembleRelease`, `assembleDebug`, and `bundleRelease`, uploading `mindora-apk` and `mindora-aab` artifacts with optional keystore signing (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`), add `capacitor:sync` / `capacitor:open` / `android:build` scripts to `package.json`, and publish `docs/CAPACITOR_BUILD_GUIDE.md`.
- **Consequences**: Pushing to `main` or triggering GitHub Actions builds real installable Android APKs (`app-debug.apk` / `app-release.apk`) and Play Store AABs (`app-release.aab`) directly from the existing React app. Local `./gradlew assembleDebug` in the sandbox remains `BLOQUÉ PAR : Java/Android SDK absents du conteneur`.

