# MINDORA — Design System & Accessibility Specification (Phase T)

> Production UI/UX standard for MINDORA web & mobile web (`src/`). Built around clarity, calm focus, tactile feedback, and WCAG 2.1 AAA readability.

---

## 1. Typography System (T1)

- **Primary Sans (`--font-display` & `--font-body`)**: `Manrope` (`@fontsource/manrope`, weights 400, 500, 600, 700, 800) paired with `Plus Jakarta Sans` fallback.
- **Monospace (`--font-mono`)**: `JetBrains Mono` for timers, XP counters, credit balances, SM-2 intervals, and numeric tables (`font-variant-numeric: tabular-nums`).
- **Heading Balance**: Headings apply `text-wrap: balance` to eliminate orphan words on mobile and desktop.

| Token | Size | Line Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `display` | `32px` (`2rem`) | `1.15` | `800` | `-0.025em` | Hero welcome titles, exam score summaries |
| `h1` | `24px` (`1.5rem`) | `1.25` | `700` | `-0.02em` | Screen titles (`PageHeader`) |
| `h2` | `20px` (`1.25rem`) | `1.3` | `700` | `-0.015em` | Section headers, modal titles |
| `h3` | `16px` (`1rem`) | `1.4` | `600` | `-0.01em` | Card titles, sub-headers |
| `body-lg` | `16px` (`1rem`) | `1.55` | `400` | `0` | Primary reading copy, chat prompts |
| `body` | `14px` (`0.875rem`) | `1.5` | `400` | `0` | Standard UI copy, descriptions |
| `body-sm` | `13px` (`0.8125rem`) | `1.45` | `400` | `0` | Metadata, helper text |
| `label` | `12px` (`0.75rem`) | `1.3` | `600` | `0.01em` | Form labels, nav labels, KPI captions |
| `caption` | `11px` (`0.6875rem`) | `1.25` | `500` | `0.02em` | Timestamps, secondary stats |

---

## 2. Spacing & Geometry Tokens (T2)

8px base scale enforced consistently across screens, cards, and navigation:

- `--space-1`: `4px` (tight icon-text gap)
- `--space-2`: `8px` (compact grid/chip gap)
- `--space-3`: `12px` (list item spacing, button horizontal padding)
- `--space-4`: `16px` (input padding, sub-grid gap)
- `--space-5`: `20px` (mobile horizontal screen padding)
- `--space-6`: `24px` (card padding `p-6`, section spacing, desktop padding)
- `--space-8`: `32px` (hero vertical rhythm)

### Border Radius

- `--radius-sm`: `8px` (small chips, compact buttons)
- `--radius-md`: `12px` (inputs, standard buttons, list rows)
- `--radius-lg`: `16px` (cards, modals)
- `--radius-xl`: `24px` (hero banners, onboarding sheets)
- `--radius-full`: `9999px` (avatars, status indicators)

---

## 3. Color Palette & Dark Mode AAA (T10)

### Brand & Semantic Accents

| Token | Light Mode | Dark Mode (AAA) | Purpose |
| :--- | :--- | :--- | :--- |
| Primary Brand | `#4F46E5` | `#818CF8` | Primary actions, active tabs, links |
| Secondary / Streak | `#F59E0B` | `#FBBF24` | Streaks, credits, highlights |
| Success | `#059669` | `#34D399` | Completed sessions, approved docs |
| Warning | `#D97706` | `#FBBF24` | Pending review, due reminders |
| Danger | `#DC2626` | `#F87171` | Errors, destructive actions |

### Surface & Text Hierarchy (Dark Mode Contrast >= 7:1)

- `--bg-primary`: Light `#F8FAFC` / Dark `#0A0E1A`
- `--bg-secondary`: Light `#FFFFFF` / Dark `#131824`
- `--bg-tertiary`: Light `#F1F5F9` / Dark `#1E2433`
- `--text-primary`: Light `#0F172A` / Dark `#FFFFFF`
- `--text-secondary`: Light `#475569` / Dark `#E2E8F0`
- `--text-tertiary`: Light `#64748B` / Dark `#94A3B8`
- `--border-subtle`: Light `#E2E8F0` / Dark `#2D3748`
- Theme switching transitions surface colors smoothly over `300ms`.

---

## 4. Micro-Interactions, Skeletons & Celebrations (T3, T4, T7, T11)

- **Buttons (`.btn-interactive`)**: Hover elevates `translateY(-1px)` + soft shadow; active press scales `0.97`; disabled uses `opacity: 0.5` and `cursor: not-allowed`; triggers subtle haptic (`10ms`) on touch devices.
- **Clickable Cards (`.card-interactive`)**: Hover `translateY(-2px)` + elevated shadow + indigo border tint; active `scale(0.99)`; keyboard accessible (`role="button"`, `tabIndex={0}`).
- **Skeleton Loaders (`.mindora-shimmer`)**: `1.5s` linear shimmer sweep replacing spinners on data-fetching views (`DashboardSkeleton`, `ChatSkeleton`, `PlannerSkeleton`, `LearnSkeleton`, `ProfileSkeleton`, `GroupsSkeleton`, `DmSkeleton`, `NotificationsSkeleton`).
- **Celebrations (`src/utils/feedback.ts`)**: Dual-burst `canvas-confetti` (160+ particles over ~2.5s) + optional Web Audio harmonic triad chime (toggleable in Settings) on Mock Exam >= 70%, Streak milestones (7d/30d/100d), Achievement unlocked, Battle victory, Contribution approved, First session completed, and Onboarding completion.
- **Screen & Modal Transitions**: `framer-motion` `AnimatePresence` (`200ms` fade+slide for screens, `250ms` scale+fade with `backdrop-blur-xs` for modals), wrapped in `<MotionConfig reducedMotion="user">`.

---

## 5. WCAG 2.1 AAA Accessibility (T12)

- **Keyboard Focus**: Global `:focus-visible` `outline: 2px solid` with `outline-offset: 2px`.
- **Touch Targets**: Primary actions, icon buttons, and bottom navigation items enforce `min-height: 48px` (`min-w-[44px]`/`48px`).
- **Live Regions**: `ToastContainer` uses `aria-live="polite"`; loading regions declare `aria-busy="true"`.
- **Motion Sensitivity**: All animations, shimmers, confetti, and transitions automatically honor `@media (prefers-reduced-motion: reduce)`.
- **Text Scaling**: Fluid `rem`-based typography verified up to 130% browser font scaling without horizontal clipping.

---

## 6. Mobile-Native Ergonomics & Store Compliance (WS3)

- **Principe Directeur N°1 (`OÙ / QUOI / COMMENT`)**: Every screen, banner, and empty or offline state immediately tells the student *where they are*, *what is possible or temporarily unavailable*, and *how to act or fall back* (e.g., Battles offline card pointing directly to *Retry* and offline *Mock Exams*).
- **Zero-Select Overflow Policy (`BottomSheetPicker`)**: Native `<select>` menus that clip or misalign on Android WebViews are replaced across Edit Profile, AI Tutor subject picker, Battle modal, and Leaderboard filters with `BottomSheetPicker` built on `ResponsiveModal` (`rounded-t-3xl` sheet on `<640px`, optional live search, `min-h-[52px]` tactile rows, active checkmark, subtle haptic feedback).
- **WhatsApp / Instagram Grouped Lists**: Profile quick links and Settings sections use `divide-y` white/dark cards with `min-h-[56px]` rows, `36x36px` (`h-9 w-9`) softly tinted rounded-xl icon tiles, two-line label + subtitle hierarchy, and crisp right chevrons.
- **Unboxed Metadata (`Zero-Pill Discipline`)**: Static tags (role markers, feedback types, queue status) use clean typography separated by middots (`·`) rather than decorative `rounded-full` borders.
- **Safe-Area Insets & Chrome Budget**: `viewport-fit=cover` with `.pt-safe` / `.pb-safe` utilities protects top Android status bars and bottom gesture bars across `LayoutShell` (`pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))]`) and `ResponsiveModal` sheets (`<=15%` persistent chrome height).
- **Store Guardrails (`AiConsentModal`, `ReportContentSheet`, `BlockUserConfirmSheet`)**:
  - Explicit **Apple 5.1.2(i)** disclosure naming **Google Gemini** and exact data shared before any online `/api/ai/*` request, reviewable and revocable in Settings.
  - Complete **Apple 1.2** UGC safety loop (message & profile/group reporting + bilateral immediate blocking with in-Settings unblock management).

---

## 7. Study Ergonomics, Virtual Keyboard Safety & Learning Analytics (WS2-B / WS3 Lot 2)

- **Zero-Select Study Flows**: Every study screen (`Planner`, `Flashcards`, `Past Papers`, `Contributions`, `AI Quiz Generator`, `Mock Exams`, and `Mistake Notebook`) replaces native `<select>` dropdowns with `BottomSheetPicker` or tactile segmented buttons (`min-h-[44px]`/`min-h-[48px]`).
- **Virtual Keyboard & Dynamic Viewport (`dvh`)**: `ResponsiveModal` and `BottomSheetPicker` constrain sheet heights with `max-h-[90dvh]` / `md:max-h-[85dvh]` / `max-h-[55dvh]`, paired with `type="search"` and `enterKeyHint` hints so Android WebView keyboards never clip submit actions.
- **SM-2 Visual Mastery & Forecast (`src/utils/sm2Stats.ts`)**: Deck cards and the SM-2 detail sheet present color-coded 3-segment mastery bars (*Mastered*, *In Progress*, *Due*), live retention %, Ease Factor, countdown to next review, and a 7-day workload bar forecast using tabular monospace numbers.
- **Targeted Mistake Remediation (`/mistakes`)**: Failed Mock Exam / Quiz questions flow directly into the Mistake Notebook with *Pending / Mastered / All* segmented filters, subject & source Bottom Sheets, and interactive question replay that flips cards to *Mastered* upon correct remediation.

---

## 8. Offline Study Export & Enriched Past Papers Search (WS2-B Batch 2)

- **Offline PDF & Text Study Export (`src/utils/studyExport.ts`)**: Generates valid multi-page A4 PDF sheets (with line wrapping and `Page X/Y` footers) and clean plain-text `.txt` revision sheets directly on-device with zero network requirement. On Capacitor native, writes to `@capacitor/filesystem` (`Directory.Cache` + persistent `Directory.Data/mindora_exports`) and invokes `@capacitor/share`; on Web, triggers a Blob download. Clear, visible `"Exporter en PDF"` / `"Exporter en fiche texte"` actions are surfaced inside `FlashcardsViews` (deck action + Manage Cards + SM-2 Stats modals) and `MistakeNotebookView`.
- **Enriched Past Papers Search, Filters & Sort (`src/screens/LearnAndPapersViews.tsx`)**: Full-width search bar (`type="search"`, `enterKeyHint="search"`) matching subject, exam board (`GCE`, `Bac`, `WAEC`, `BEPC`, `BTS`, `HND`), year, and country, paired with horizontal exam-board segments, three zero-`<select>` `BottomSheetPicker` selectors (Subject, Year, Sort by Relevance / Year / Subject), Favorites filter, empty state with one-tap reset, `h-11 w-11` action targets, and `dvh` + `pb-safe` preview modals.

---

## 9. Enriched Friend Battles & Local Study Reminders (WS2-C Batch 1)

- **Customizable 1v1 Friend Battles (`GamificationViews.tsx`, `HomeView.tsx`, `ProfileAndSettingsViews.tsx`, `server.ts`)**: Challenge modal (`ResponsiveModal`) uses friend-prioritized and subject `BottomSheetPicker` sheets plus a 3-choice tactile question count selector (`5 · 10 · 15` questions). Real-time/in-app `BATTLE_CHALLENGE` notifications cover *received*, *accepted*, and *finished* outcomes. Explicit offline banners (`"Défis en temps réel indisponibles hors-ligne"`) include a one-tap *Réessayer* CTA.
- **Win/Loss Head-to-Head History**: Battle stats (*Wins / Losses / Draws / Active*), status tabs (*All / Active / Completed*), per-friend `V-D` records on Home `"Mes amis"`, and `"Mes duels & scores"` profile links replace legacy `rounded-full` pills with clean textual indicators (`Zero-Pill Discipline`).
- **Scheduled Local Study Reminders (`src/utils/localReminders.ts`, `@capacitor/local-notifications`)**: Schedules daily reminders on Android (`mindora_study_reminders` channel, contextual message with due flashcards + mistakes count) with a client Web Notification / in-app fallback. Settings & Notifications screens expose an enable toggle, live copy preview, zero-`<select>` `BottomSheetPicker` time selector, and a 2-second `"Tester le rappel"` trigger.

---

## 10. Lot 8 — Notification Center, OS Permission Guidance, Zero Raw Dates & WCAG AA Pass

- **Categorized Notification Center (`/notifications`)**: `role="tablist"` filters (*Tout*, *Défis*, *Amis*, *Révisions*, *Communauté*, *Système*) with live unread counts per tab, day-grouped `<section>` headers (*Aujourd'hui*, *Hier*, formatted date), unitary *Marquer lu / non-lu* toggle (`POST /api/notifications/:id/unread`), *Tout marquer comme lu*, and pagination. Empty states include a one-tap filter reset CTA.
- **Denied Notification Permission Guidance (`localReminders.ts`, `NotificationsView`, `SettingsView`)**: Tracks permission prompts (`mindora_notif_permission_asked_v1`), prevents re-prompt loops when `denied`, and shows a clear warning banner opening a `ResponsiveModal` step-by-step OS guide (*Android 13+*, *iOS*, *Browser*).
- **Zero Native `<input type="date">`**: All 6 raw date inputs across `ProfileAndSettingsViews.tsx`, `AuthAndOnboarding.tsx`, `AdminContentAndBillingViews.tsx`, and `AdminAuditViews.tsx` now use `DatePickerSheet` / `InlineMonthCalendar` with `h-11` (`44px`) day cells, optional year-jump via `BottomSheetPicker` (zero `<select>`), `maxDate`, `allowClear`, and ARIA states.
- **WCAG AA & Keyboard Navigation Sweep**:
  - `.skip-to-content` keyboard link in `LayoutShell.tsx` targeting `#main-content`.
  - Global `overflow-wrap: break-word` safety for 200% browser/OS font scaling.
  - Upgraded `<44px` icon/action buttons and close buttons to `h-11 w-11` / `min-h-[44px]` across `LayoutShell`, `ChatWidgets`, `PdfCanvasViewer`, `PlannerCalendarWidgets`, `AiTutorView`, `FlashcardsViews`, `LearnAndPapersViews`, `AdminCommunityView`, `AdminAuditViews`, and `AdminPhaseRViews`, adding missing `aria-label` attributes.
  - Pluralized typing indicator in `ChatWidgets.tsx` with `role="status"` and `aria-live="polite"`.
- **Tablet Responsiveness (`768px+`)**: Sidebar width adapts cleanly via `md:w-56 lg:w-64` so portrait tablets retain comfortable reading width across primary and admin hubs while preserving `dvh` and safe-area insets.

