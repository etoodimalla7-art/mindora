# MINDORA Architecture & Engineering Decisions

This log captures engineering decisions added during final integration & hardening (`DEC-069` onwards). Earlier design decisions (`DEC-001`–`DEC-068`) are embedded across the baseline architecture in `ARCHITECTURE.md`, `API_MAP.md`, `DATABASE_SCHEMA.md`, and `AI_ARCHITECTURE.md`.

## DEC-069 — Admin Panel Framework Choice (React + Vite + TypeScript)
- **Date**: 2026-11-18
- **Status**: Accepted
- **Context**: The host container does not ship the Flutter SDK (only Node.js 22, JDK 21, Android SDK 36, and Python 3.12). While `frontend/flutter_app/lib/features/admin` remains available in git history (`2601ff0`) as reference, building/verifying production admin assets requires a native toolchain in CI and locally.
- **Decision**: Implement the standalone Admin Portal (`mindora/admin/`) in React 19 + Vite + TypeScript + Tailwind CSS + Vitest, mirroring all 12 Flutter Admin modules with mandatory 2FA, RBAC UI gating, live WebSocket `/admin/events`, FR/EN i18n, and design tokens.
- **Consequences**: Full Vitest test suite, production bundle verification, and direct Vercel deployment (`admin.mindora.dev`) work out-of-the-box alongside unified preview hosting at `/admin`.

## DEC-070 — Mandatory Admin 2FA via Challenge Token + OTP
- **Date**: 2026-11-18
- **Status**: Accepted
- **Context**: Administrative accounts have privileged access over users, documents, AI system prompts, and maintenance flags.
- **Decision**: Add dedicated `/api/v1/auth/admin/login`, `/api/v1/auth/admin/2fa/verify`, and `/api/v1/auth/admin/2fa/resend` endpoints using the existing `otp_codes` table (`purpose="login_2fa"`) and short-lived `admin_2fa_challenge` JWT tokens.
- **Security**: Neither OTP codes nor JWTs or secrets are ever logged (`smtp.py` fallback log-mode redacts message bodies).

## DEC-071 — Server-Side Mock Exam Grading Guarantee
- **Date**: 2026-11-18
- **Status**: Accepted (Enforced)
- **Context**: Client applications must never receive correct answers or explanations while a mock exam is `pending` or `in_progress`.
- **Decision**: `MockExamService` strictly strips `correct_index` and `explanation` until `exam.status == "graded"` (`POST /mock-exams/{id}/submit`). Android mobile client parses nullable `correctIndex`/`explanation` and displays them only post-submission.

## DEC-072 — Public Aggregated Settings & Support Contact Endpoints
- **Date**: 2026-11-18
- **Status**: Accepted
- **Context**: Both the Android mobile app, Admin portal, and Public marketing site need live feature flags, maintenance status, supported exam systems/subjects/levels, and localized CMS copy without requiring auth at boot.
- **Decision**: Expose `GET /api/v1/settings/public` (plus `/settings/maintenance`) and `POST /api/v1/support/contact` + student `/support/tickets/*` endpoints backed by PostgreSQL (`app_settings`, `feature_flags`, `content_strings`, `support_tickets`).

## DEC-073 — Multimodal AI Vision & Voice Tutor Contracts
- **Date**: 2026-11-18
- **Status**: Accepted
- **Context**: Mobile students need photo-to-solution homework help (`/ai/vision`) and conversational speech tutor (`/ai/voice`).
- **Decision**: Add `POST /api/v1/ai/vision` (base64 JPEG/PNG/WebP/GIF up to 5MB → `GeminiChatProvider`) and `POST /api/v1/ai/voice` (Android `SpeechRecognizer` transcript → concise tutor reply + `TextToSpeech` sanitized text/locale). Returns HTTP `503 ai_unconfigured` cleanly if `GEMINI_API_KEY` is absent.

## DEC-074 — Unified Gateway Preview & Android SQLite Offline-First Sync
- **Date**: 2026-11-18
- **Status**: Accepted
- **Context**: The mobile Android app previously relied on `SharedPreferences` (`MindoraStore`) with local dummy data.
- **Decision**: Replace local-only persistence with Retrofit + OkHttp + JWT Refresh `TokenAuthenticator` + `EncryptedSharedPreferences` + SQLite (`SQLiteOpenHelper` `OfflineCacheDb`) JSON snapshot cache and offline pending action queue (`complete_session`, `review_card`), pointing default `BuildConfig.API_BASE_URL` to the live FastAPI backend.

## DEC-075 — Live Android Client Full Feature Parity & Native Tooling
- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: All student features must operate live against FastAPI while remaining lightweight, SDK-24 compatible, and testable on pure JVM without external native DB dependencies.
- **Decision**:
  - Implement SSE token streaming (`SseChatClient`), camera/gallery exercise Vision compression + Base64 upload, Android `SpeechRecognizer` + `TextToSpeech` bilingual voice loop, native `PdfRenderer` modal viewer for downloaded past papers, Flutterwave checkout via embedded `WebView`, live `OkHttp` WebSocket study groups with online presence, and bilingual FR/EN UI (`values/strings.xml`, `values-fr/strings.xml`).
  - Extract `TokenStorage` interface for `SecureTokenStore` to enable pure-JVM `MockWebServer` unit testing (`Sm2AndSecurityTest`, `NetworkApiTest`).
  - Configure ProGuard/R8 shrinking (`isMinifyEnabled = true`, `isShrinkResources = true`) for release builds.

## DEC-076 — F-13 Notification Rules, Daily Cap & Quiet Hours
- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: Push and in-app notifications must prevent student fatigue while staying testable across timezones.
- **Decision**: Introduce `notification_rules` (`0026_notification_rules`) with per-trigger cooldowns, enforce timezone-aware quiet hours (`22h–07h` via `ZoneInfo` + injectable `now_fn`), cap deliveries via `max_per_day` in `NotificationEngine`, and expose `"BLOQUÉ PAR : clé Firebase"` in `/notifications/preferences` and `/notifications/status` when Firebase credentials are absent.

## DEC-077 — Public/Admin Settings Split & Audited Feature Flags
- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: Public clients need configuration and feature rollouts without leaking internal admin settings or permitting un-audited flag flips.
- **Decision**: Add `category` and `is_public` to `app_settings` and `rollout_percentage` + `environment` to `feature_flags` (`0027_settings_flags_b3`), restrict `/settings/public` strictly to `is_public=True`, and log all admin settings/flag mutations via `AuditService.log`.

## DEC-078 — RGPD Analytics Event Allowlist & Retention Windows
- **Date**: 2026-11-19
- **Status**: Accepted (Enforced)
- **Context**: Product analytics (`0029_analytics_events`) must measure engagement and J1/J7/J30 cohort retention without storing conversation transcripts, prompts, or PII.
- **Decision**: Enforce strict `ALLOWED_ANALYTICS_EVENT_TYPES` and reject metadata keys containing PII/prompt/message text at Pydantic validation (`app/schemas/analytics.py`), while exposing `J1`/`J7`/`J30` retention buckets in `/api/v1/admin/analytics/retention`.

## DEC-079 — Server-Side Student Progress, Streaks & Revision Recommendations
- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: Client-computed streaks and mastery statistics can be manipulated or drift across offline devices.
- **Decision**: Persist consolidated student metrics in `user_progress` (`0030_user_progress`), recompute streaks (`streak_current`, `streak_best`) and 30/90-day activity heatmaps server-side from completed `study_sessions` and SM-2 cards, and generate prioritized recommendations (`due_flashcards` → `weakest_topic` → `default_practice`).

## DEC-080 — Soft-Deleted Bilingual Curriculum Content CRUD
- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: Curriculum subjects, chapters, and announcements managed from the Admin Portal must remain referentially safe for historical student progress and mock exams.
- **Decision**: Add `subjects`, `chapters`, and `announcements` (`0031_admin_curriculum_content`) with `deleted_at` soft-delete timestamps, mandatory FR+EN localized titles/bodies, and `AuditLog` entries on every create/update/delete operation.

## DEC-081 — Justified Single-Student Exam Inspection (`ExamReadRequest`)
- **Date**: 2026-11-19
- **Status**: Accepted (Enforced)
- **Context**: Support admins occasionally need to inspect a student's graded mock exam copy to resolve disputes, without enabling bulk surveillance of student scores.
- **Decision**: Gate `GET /api/v1/admin/students/{student_id}/exams` behind a prior written justification (`POST .../read-request`, minimum 10 non-blank characters stored in `exam_read_requests` via `0032_exam_read_requests`), scoped strictly to one `(admin_id, student_id)` pair, and write `AuditLog` entries on both request and read.

## DEC-082 — Versioned AI Config JSONB Snapshots & Rollback
- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: Updating live tutor system prompts or model hyperparameters requires atomic versioning, deterministic rollback, and clear external-key observability.
- **Decision**: Track `active_version` on `ai_configs` and store full JSONB configuration snapshots (`system_prompt`, `model`, `temperature`, `max_tokens`, `language`) per version in `ai_config_versions` (`0033_ai_config_snapshot`), write `AuditLog` records for `update`/`publish`/`rollback`, and surface `"BLOQUÉ PAR : clé Gemini"` when `GEMINI_API_KEY` is unconfigured.

## DEC-083 — Mobile Document Library Endpoint & Local Offline Downloads Store (C1)
- **Date**: 2026-11-25
- **Status**: Accepted
- **Context**: Students need to browse approved documents with subject/level/language filters, pay credits on first download, and read downloaded files offline without exposing private drafts.
- **Decision**: Expose `GET /api/v1/documents/library` and `GET /api/v1/documents/{id}/file` on FastAPI (`document_service.py`, `documents.py`), and persist downloaded file metadata + local paths via `LocalDownloadsStore` (`SharedPreferences` + app documents directory) with credit-balance refresh after download.

## DEC-084 — AI Tutor SSE RAG Citation Parsing & Support Reporting (C2)
- **Date**: 2026-11-25
- **Status**: Accepted
- **Context**: Tutor replies cite approved course documents and require a zero-friction moderation/feedback escalation path directly from chat messages.
- **Decision**: Parse RAG source citation blocks from streamed SSE assistant responses into a dedicated `SourcesCard` below each assistant bubble, add a stream-cancellation control, and wire per-message `"Report issue"` dialogs to `POST /api/v1/support/tickets` (`ChatRepository.reportMessage`).

## DEC-085 — Client Answer Locking & Strict Server-Side Mock Exam Grading (C3)
- **Date**: 2026-11-25
- **Status**: Accepted (Enforced)
- **Context**: Practice exams must allow MCQ/True-False/Mixed mode selection, prevent accidental answer edits after locking, and guarantee answers cannot be inspected client-side before submission.
- **Decision**: Add `questionMode` (`mcq|true_false|mixed`) selection in `CreateMockExamScreen`, lock individual questions locally once submitted via `_lockCurrentAnswer()` in `TakeMockExamScreen`, and only render `MockExamResultsScreen` topic breakdowns and explanations from the post-submit server response.

## DEC-086 — Progress Analytics, Notifications Center & Explicit Firebase Blocker UI (C4)
- **Date**: 2026-11-25
- **Status**: Accepted
- **Context**: Students need consolidated streak/readiness metrics, 30/90-day activity heatmaps, prioritized recommendations, and full control over notification caps and quiet hours even while Firebase push keys remain unprovisioned.
- **Decision**: Build `ProgressScreen` (`/progress/me`, `/progress/history?days=30|90`, `/progress/recommendation`), `NotificationsScreen` (`/notifications`, `/notifications/mark-read`), and `NotificationPreferencesScreen` (`/notifications/preferences`), displaying `pushBlockedReason ?? "BLOQUÉ PAR : clé Firebase"` transparently whenever `pushEnabled == false`.

## DEC-087 — Design Token Compliance, AppSurface Material Ancestor & 48px Touch Targets (C5)
- **Date**: 2026-11-25
- **Status**: Accepted
- **Context**: Raw color literals, empty `onTap: () {}` handlers, and `DecoratedBox`-wrapped `ListTile` widgets inside `AppSurface` caused theme drift and Flutter debug assertions.
- **Decision**: Wrap `AppSurface` children in a `Material(type: MaterialType.transparency)` ancestor, enforce `minimumSize: Size(48, 48)` on `TextButtonThemeData`/`IconButtonThemeData`/`AppListTile`, eliminate raw hex/`Colors.*` literals in favor of `AppPalette` and `ColorScheme`, and wire `SettingsScreen` Terms/Privacy + `/forgot-password` to functional UI flows verified in both Light & Dark themes at `1.3x` text scaling.

## DEC-088 — Release Build Endpoint Guard & Flutter SDK Toolchain Verification (C6–C7)
- **Date**: 2026-11-25
- **Status**: Accepted
- **Context**: Production APKs must never default to `localhost`/`127.0.0.1`, while local verification requires reproducible Flutter + FastAPI checks.
- **Decision**: Keep `Env.apiBaseUrl` configurable via `--dart-define=API_BASE_URL=...` with `https://api.mindora.dev/api/v1` for `APP_ENV=production` (`127.0.0.1:8001` strictly for local dev/tests), verify journeys P-01 through P-14 in `test/flows/user_flows_p01_p14_test.dart`, and validate `flutter build apk --release` alongside live backend `pytest` and `curl` smoke checks.

## DEC-090 — Question Bank Dual-Reviewer Moderation & Exam Templates CRUD (D1–D2)
- **Date**: 2026-11-26
- **Status**: Accepted (Enforced)
- **Context**: Curriculum questions (`mcq`, `true_false`, `text`) and mock exam templates (`0034_admin_questions_exams`) require strict quality control before reaching students, preventing single-admin self-approval.
- **Decision**: Enforce dual-reviewer moderation server-side (`created_by != reviewed_by`, HTTP `403` otherwise) across `POST /api/v1/admin/questions/{id}/approve` and `/reject` (requiring a non-empty rejection reason), persist immutable validation audit entries in `review_history`, and expose full tabbed CRUD in `CurriculumPage` (`Subjects`, `Chapters`, `Questions`, `Exam Templates`, `Announcements`, and `Validation Queue`) alongside soft-delete on `DELETE /api/v1/admin/documents/{id}`.

## DEC-091 — Live Activity Aggregation, Polling & Audited Student Exam Inspection (D3–D4)
- **Date**: 2026-11-26
- **Status**: Accepted (Enforced)
- **Context**: Operations teams need real-time visibility into platform activity (`5m` / `1h` / `24h` active users, sessions, active exams, pending queues, security alerts) and a safeguarded way to inspect an individual student's graded exam copy during support disputes.
- **Decision**: Expose aggregated live telemetry via `GET /api/v1/admin/activity/live` polled every `30s` alongside WebSocket `/admin/events` in `DashboardPage`, and enforce a mandatory `>= 10`-character written justification (`POST /api/v1/admin/students/{id}/exams/read-request`) before unlocking `GET /api/v1/admin/students/{id}/exams` in `ExamInspectionPage` with `select-none`, disabled copy/cut/context-menu handlers, and zero export controls.

## DEC-092 — Paginated User Directory (`X-Total-Count`) & Explicit External Service Blocker Notices (D5–D6)
- **Date**: 2026-11-26
- **Status**: Accepted
- **Context**: Admin user management scales poorly without server-side filtering and exact total counts, while external integrations (SMTP email reset, Gemini AI keys) may be absent in staging/local environments.
- **Decision**: Emit `X-Total-Count` response headers from `GET /api/v1/admin/users` (consumed via `apiRequestWithMeta` in `UsersPage` alongside `role`/`status`/`verified` filters and bulk actions), surface `"BLOQUÉ PAR : service email SMTP"` cleanly when password-reset triggers without SMTP, structure `SettingsPage` editors for app identity/languages/taxonomy and `0–100%` feature-flag rollouts, and surface `"BLOQUÉ PAR : clé Gemini"` in `AiCenterPage` when `GEMINI_API_KEY` is unset.

## DEC-093 — Unified Design System Tokens, Contrast & 48px Touch Targets (D7 & E1)
- **Date**: 2026-11-26
- **Status**: Accepted
- **Context**: Both the Admin Portal and the Public Marketing Site require cohesive Dark/Light theme parity, readable numeric tables, and accessible hit areas across desktop and mobile viewports.
- **Decision**: Standardize `mindora/admin` and `mindora/site` on `"Plus Jakarta Sans"` + `"JetBrains Mono"` (`tabular-nums`), explicit `[data-theme="light"]` / `.dark` tokens (`--brand-on` contrast on primary actions), `min-h-12` (`48px`) minimum interactive targets, zero decorative pills on static metadata, zero `border-l-2`/`border-l-4` card borders, and strict `whitespace-nowrap shrink-0` header navigation.

## DEC-094 — Factual Bilingual Public Site, APK Direct Distribution, Client-Side Legal PDF & Env-Gated Analytics (E1–E3)
- **Date**: 2026-11-26
- **Status**: Accepted
- **Context**: The public showcase (`mindora/site/`) must stay 100% factual (no fabricated user counts or testimonials), provide downloadable legal policies clearly marked as draft templates, optimize SEO, and support privacy-respecting analytics without hardcoding keys.
- **Decision**: Pair direct `/app-debug.apk` download CTAs with transparent Google Play / App Store pending notices, implement a deterministic zero-dependency `%PDF-1.4` generator (`buildLegalPdfBytes` / `downloadLegalPdf`) on Privacy & Terms pages bearing `"Document de travail — projet, à valider par un juriste"`, configure OpenGraph/Twitter/Schema.org `WebApplication` JSON-LD + `sitemap.xml` + `robots.txt`, route Contact submissions live to `POST /api/v1/support/contact`, and gate Plausible/GA4 telemetry via `VITE_PLAUSIBLE_DOMAIN` / `VITE_GA_ID` (reporting `"BLOQUÉ PAR : clé Analytics..."` when unset).

## DEC-095 — Cross-Platform UI/UX Polish, Shimmer Skeletons, Classified Errors & Retry Backoff (Phase F1)
- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: Both the Android student app and the Admin/Site React apps needed cohesive loading feedback, resilient transient network handling, celebration milestones, and zero raw color tokens.
- **Decision**:
  - Mobile (`com.mindora.app`): Move dark `primaryContainer` to `MindoraPalette.Brand950`, add `TextStyle.tabularNumbers()`, implement `RetryInterceptor` (`maxRetries = 2`, exponential backoff for idempotent `GET`/`HEAD` on `IOException`/`502`/`503`/`504`), add Compose shimmer skeletons (`DashboardSkeleton`, `ListSkeleton`), bespoke `Canvas` `EmptyStateIllustration`, `classifyMindoraError` + `AppErrorState` retry/server controls, `ConfettiBurstOverlay`, spring `pressableScale` haptics, local compressed `256x256` avatar picker (`MindoraStore.saveLocalAvatar`), AI message support escalation (`reportAiMessage`), and animated bottom-nav badge.
  - Web (`mindora/admin` & `mindora/site`): Add `ToastProvider`, `SkeletonBlock` / `DashboardSkeleton` / `TableSkeleton`, and `ErrorBanner` with accessible `"Réessayer"` recovery across core admin/pricing views while enforcing `min-h-12` (`48px`) targets.

## DEC-096 — End-to-End Flow Verification, Accessibility Audits & Async Load Testing (Phase F2)
- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: Headless browser binaries (`chromium`/`playwright`), `k6`, and Android devices/emulators are unavailable inside the container environment, yet full student/admin/visitor journeys, WCAG 2.1 AA semantics, and 100-concurrency backend behavior must be verified programmatically.
- **Decision**: Implement `EndToEndFlowsTest` (JUnit + `MockWebServer` covering register → OTP → onboarding → dashboard retry → AI SSE → server-graded mock exam → PDF paper download → SM-2 flashcards → logout), `a11y_flows.test.tsx` in both `mindora/admin` and `mindora/site` verifying multi-page routes, ARIA landmarks, single `<h1>`, `aria-current`, accessible names, Dark/Light toggles, and `48px` touch targets, and `scripts/load_test.py` (`asyncio` + `httpx`, 100 concurrent virtual requests hitting live `:8001` with `0.0%` error rate). Record `chromium/playwright`, `k6`, `flutter 3.50.1`, and physical ADB tests explicitly as `BLOQUÉ PAR`.

## DEC-097 — Automated CI/CD Release Pipelines & Env-Gated Android Keystore Signing (Phase G & H)
- **Date**: 2026-11-29
- **Status**: Accepted (Enforced)
- **Context**: Google Play submissions require signed minified `.aab` artifacts and `1024x500` store graphics without ever committing `.jks` keystores or signing secrets to source control.
- **Decision**: Add `.github/workflows/android-release.yml` (decoding `ANDROID_KEYSTORE_BASE64` dynamically at build time and uploading Debug APK + Release APK + AAB) and `mindora/.github/workflows/ci.yml` (FastAPI `pytest` + Admin/Site Vitest & Vite builds), configure conditional `releaseConfig` signing in `/app/build.gradle.kts`, generate `play_store_feature_1024x500.png` (`1024x500`), and consolidate H.1–H.7 submission blockers in `mindora/docs/PLAY_STORE_CHECKLIST.md`.

## DEC-098 — Production Deployment Blueprints, Optional Sentry Hook & Operations Runbook (Phase I)
- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: Transitioning to live production domains (`mindora.dev`, `admin.mindora.dev`, `api.mindora.dev`, `cdn.mindora.dev`) requires environment templates, R2 CORS policy, observability hooks, and backup procedures without hardcoding vendor credentials.
- **Decision**: Add optional `SENTRY_DSN` initialization in `app/core/config.py` + `app/main.py` + `render.yaml` + `.env.example`, add `mindora/admin/.env.example` and `mindora/site/.env.example`, document Render + Vercel + Cloudflare R2 + DNS topology in `mindora/docs/DEPLOYING.md`, and publish `mindora/docs/MONITORING_RUNBOOK.md` covering Sentry, UptimeRobot `/api/v1/health/ready`, `pg_dump`/`pg_restore`, and R2 lifecycle policies.

## DEC-099 — Circumventable Infra Verification: Headless Chromium E2E, k6 100-VU Load Test & Flutter 3.50.1 `material_ui` Migration (F1.1–F1.5)
- **Date**: 2026-11-30
- **Status**: Accepted (Verified)
- **Context**: Earlier container baselines lacked headless browser binaries, `k6`, and Flutter `3.50.1`, while Play Store submission also surfaced two UX/tooling gaps: `/admin/login` did not automatically redirect after 2FA completion, and Flutter `3.50.1` (`Dart 3.14.0`) deprecated `package:flutter/material.dart` imports in favor of `package:material_ui/material_ui.dart` / `cupertino_ui` plus `RadioGroup`, `initialValue`, `activeThumbColor`, and `.withValues(alpha:)`.
- **Decision**:
  - Install `@playwright/test` + Chromium (`headless shell`) and add `playwright.config.ts`, `tests/e2e/site.spec.ts`, and `tests/e2e/admin.spec.ts`; add `RedirectIfAuth` in `mindora/admin/src/App.tsx` so authenticated sessions redirect to `/admin/dashboard`.
  - Install `k6 v0.49.0` and run a `100 VU / 5m` load test via `tests/load/mindora-load.js` generating `tests/load/k6-report.html` (`570,056` reqs, `1899.24 RPS`, `0%` errors, `p95 = 7 ms < 3000 ms`).
  - Verify signed release CI workflows (`.github/workflows/android-release.yml` + `.github/workflows/flutter-release.yml`) and `docs/ANDROID_RELEASE.md` without committing any keystore or secret.
  - Install Flutter `3.50.1` under `/opt/flutter`, add `material_ui: ^1.11.1` & `cupertino_ui: ^1.1.7`, migrate all `190` `flutter analyze` infos (`material_ui`, `cupertino_ui`, `RadioGroup`, `initialValue`, `activeThumbColor`, `.withValues(alpha:)`, `mounted`/`context.mounted` guards, `GoogleFonts.inter` `TextTheme`) down to **`0` issues**, and verify `41/41` Flutter tests green (while confirming the active production mobile codebase remains `/app/` Kotlin/Compose).
  - Record Android Emulator execution (`F1.5`) explicitly as `BLOQUÉ PAR : /dev/kvm (virtualisation KVM) et binaire emulator absents dans le conteneur`.

## DEC-100 — Step-by-Step Solo Founder Production Launch Playbook (F2.1–F2.10)
- **Date**: 2026-11-30
- **Status**: Accepted
- **Context**: Remaining pre-launch blockers are external accounts, signing keys, DNS records, API credentials, and Google Play Console review steps outside the sandbox.
- **Decision**: Publish `docs/LAUNCH_PLAYBOOK.md` and `mindora/docs/LAUNCH_PLAYBOOK.md` detailing exact ordered commands and checklists for production keystore generation & 3-location backup (`F2.1`), Google Play Developer registration (`F2.2`), Render PostgreSQL + `pgvector` + Redis + Starter deploy (`F2.3`), Vercel deployments (`F2.4`–`F2.5`), DNS `CNAME`/`A` records (`F2.6`), Gemini / Firebase FCM / Flutterwave KYC live keys (`F2.7`), GitHub Actions signed `.aab` builds (`F2.8`), Google Play Console listing + `Internal → Closed (10–12 testers, 14d) → Open → Production` rollout (`F2.9`), and Sentry + UptimeRobot + `pg_dump` monitoring (`F2.10`).

## DEC-101 — Clôture Finale du Projet MINDORA
- **Date**: 2026-11-30
- **Status**: Accepted (Final)
- **Context**: Toutes les phases logicielles (`A → I`), la vérification E2E Playwright Chromium, le test de charge `k6` (`570 056` req, `0.00%` err, `P95 = 7.00 ms`), la migration Flutter `3.50.1` (`0 issues` / `41/41` tests), les builds Android/Admin/Site et le playbook de lancement sont achevés.
- **Decision**: Projet MINDORA — code 100% terminé, soumission Play Store bloquée par 5 actions humaines documentées dans `docs/FINAL_REPORT.md` (keystore de production hors dépôt, compte Google Play Developer, comptes hébergement Render/Vercel/Sentry/UptimeRobot & domaine `mindora.dev`, clés API live Gemini/Firebase/Flutterwave, et captures sur appareil Android réel).
