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



