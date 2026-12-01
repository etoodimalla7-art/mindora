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
