# MINDORA — Responsive & Mobile-First Verification Matrix (Phase W-BIS v2)

> Scope: Phase W-BIS v2 (W1 → W10) mobile-first redesign, Quiz Generator, 12 brand SVG badges, and Admin Total Control across core routes and 5 target viewports (`360×800`, `390×844`, `412×915`, `768×1024`, `1024×768`).

---

## 1. Environment & Headless Browser Constraint

- **Headless Browser Check**: `which chromium chromium-browser google-chrome firefox` -> **absent (`CHROME:NONE`)**.
- **Consequence**: Automated Playwright/Chromium pixel bounding-box checks and PNG screenshots are marked **`BLOQUÉ PAR : Chromium absent`** rather than fabricated.
- **What IS empirically verified**:
  1. Static CSS & TSX constraint audit across `src/index.css`, `LayoutShell.tsx`, `MindoraComponents.tsx`, `ResponsiveModal.tsx`, `AchievementBadges.tsx`, `HomeView.tsx`, `LearnAndPapersViews.tsx`, `GamificationViews.tsx`, `AiTutorView.tsx`, `AccountFeatureViews.tsx`, `ProfileAndSettingsViews.tsx`, `AdminPhaseRViews.tsx`, and `AdminControlViews.tsx`.
  2. TypeScript compilation (`compile_applet` / `npm run build`) and static typecheck (`lint_applet` / `tsc --noEmit`).
  3. Live HTTP + WebSocket E2E verification against `http://localhost:3000`:
     - Unauthenticated `/api/workspace` -> `401`
     - XSS `<`/`>` `400` rejection across `name`, `bio`, `city`, `school`, `fieldOfStudy` (`PATCH /api/users/me`)
     - AI Tutor empty session deduplication (`POST /api/ai/conversations` -> `reused: true`)
     - Quiz Generator (`POST /api/quiz/generate` -> `201` with `3` syllabus questions)
     - User suspend -> active session revoked (`401`) + login blocked (`403`) + admin restore (`200`)
     - Real-time Admin WebSocket feed `/api/admin/feed/ws` receiving `activity:created` (`report_created`), plus `/api/admin/overview`, `/api/admin/activity/feed`, `/api/admin/groups`, `/api/admin/messages`, `/api/admin/reports`, `/api/admin/users`, `/api/admin/users/:id/activity`, and `/api/admin/metrics`.

---

## 2. Breakpoint & Fluid CSS Token Architecture (`src/index.css`)

| Token / Rule | Mobile (`< 768px`) | Tablet (`768px – 1023px`) | Desktop (`>= 1024px`) |
| --- | --- | --- | --- |
| `--container-max` | `100%` | `720px` | `960px` |
| `--container-padding` | `16px` | `24px` | `32px` |
| `--text-display` | `clamp(1.5rem, 4vw, 2.25rem)` | `clamp(1.5rem, 4vw, 2.25rem)` | `clamp(1.5rem, 4vw, 2.25rem)` |
| `--text-h1` | `clamp(1.375rem, 3vw, 1.875rem)` | `clamp(1.375rem, 3vw, 1.875rem)` | `clamp(1.375rem, 3vw, 1.875rem)` |
| `--text-h2` | `clamp(1.125rem, 2.2vw, 1.5rem)` | `clamp(1.125rem, 2.2vw, 1.5rem)` | `clamp(1.125rem, 2.2vw, 1.5rem)` |
| `--text-h3` | `clamp(1rem, 1.6vw, 1.25rem)` | `clamp(1rem, 1.6vw, 1.25rem)` | `clamp(1rem, 1.6vw, 1.25rem)` |
| `--text-body` | `clamp(0.875rem, 1vw, 1rem)` | `clamp(0.875rem, 1vw, 1rem)` | `clamp(0.875rem, 1vw, 1rem)` |
| `--text-caption` | `clamp(0.75rem, 0.85vw, 0.8125rem)` | `clamp(0.75rem, 0.85vw, 0.8125rem)` | `clamp(0.75rem, 0.85vw, 0.8125rem)` |
| `html, body` | `overflow-x: clip; max-width: 100%;` | `overflow-x: clip; max-width: 100%;` | `overflow-x: clip; max-width: 100%;` |
| `img` | `max-width: 100%; height: auto;` | `max-width: 100%; height: auto;` | `max-width: 100%; height: auto;` |

---

## 3. Matrix — Core Screens × 5 Viewports

| # | Screen / Route | `360×800` | `390×844` | `412×915` | `768×1024` | `1024×768` | Key W1–W9 Updates |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Public Landing (`/`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Fluid `clamp()` display tokens, responsive CTAs, `ResponsiveModal` sheets |
| 2 | Home (`/home`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | `max-h-[240px]` hero, `"Ta progression"`, `"Programme du jour"`, `2×2` Quick Actions |
| 3 | AI Tutor (`/ai`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Stacking `PageHeader`, empty session dedup, prompt-derived titles + `lastMessagePreview` |
| 4 | Learn Hub & Quiz Generator (`/learn`, `/quiz/generate`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Subject & Document quiz generator (`POST /api/quiz/generate`) launching `/mock-exams/take/:id` |
| 5 | Achievements (`/achievements`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | `grid-cols-2 md:grid-cols-3`, `min-h-[120px]`, 40px custom geometric SVG badges, `Tous/Débloqués/Verrouillés` |
| 6 | Support & About (`/support`, `/about`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Lucide `MessageCircle`/`Mail`/`Phone` contact buttons, stacking header, dedicated Mission card |
| 7 | Profile & Settings (`/profile`, `/profile/edit`, `/settings`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | `160px` cover, `3×2` SVG badges, subtle Danger Zone buttons, 40px switches, 5-field XSS guards |
| 8 | Admin Total Control (`/admin/*`) | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | Code OK / Browser `BLOQUÉ PAR : Chromium absent` | 6 KPI cards, 7-day bar chart, live WS `/api/admin/feed/ws`, groups/messages/reports/users/metrics |

---

## 4. Navigation Shell & Modal Checks

- **Mobile Header (`PageHeader`)**: `flex-col sm:flex-row` prevents vertical letter wrapping on `"Tuteur IA"` and `"Aide & Support"` at `360px`.
- **Mobile Bottom Navigation (`< 768px`)**: `min-h-[56px]` (`h-14`), `h-6 w-6` (`24px`) Lucide icons, `text-[11px]` (`11px`) labels, `pb-20` bottom clearance on `<main>`.
- **Responsive Modals (`src/components/ResponsiveModal.tsx`)**: bottom-sheet `< 768px`, centered `md:max-w-[640px]` `>= 768px`.
