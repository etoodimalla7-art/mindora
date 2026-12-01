# MINDORA — Smart Exam Prep & AI Study Companion (React Web)

MINDORA is a bilingual (**EN / FR**) exam preparation and AI study companion rewritten as a React + TypeScript + Vite + Tailwind CSS full-stack web application from the Android Jetpack Compose codebase (`com.mindora.app`).

## Features

- **Auth & 10-Step Academic Onboarding**: Welcome carousel, Sign In / Register / OTP verification, instant Demo Student login, and 10-step syllabus setup (Language, Country, Education System, Level, Subjects, Goal, Target Exam Date, Study Preferences, AI Style).
- **Dashboard & Progress Analytics**: Exam Readiness ring, exam countdown, streak and study-time KPIs, subject readiness progress bars, and Today's Study Queue.
- **Study Planner & Focus Timer**: Generate balanced multi-subject study plans and run a live countdown focus timer with session notes.
- **Gemini AI Tutor (`/api/ai/chat`)**: Server-side `@google/genai` (`gemini-4-hydrogen`) streaming SSE tutor with Document RAG citations, image exercise vision upload, deterministic arithmetic expression solver, browser speech dictation, text-to-speech playback, and response reporting.
- **SM-2 Spaced Repetition Flashcards**: SuperMemo-2 (`Sm2Engine`) scheduling, 3D flip review screen, manual card creation, and AI flashcard deck generation (`/api/ai/flashcards`).
- **Timed Mock Exams**: Interactive exam runner with countdown timer, question navigator, automated marking, and detailed explanations (`/api/ai/mock-exam`).
- **Past Papers, Study Documents & Community**: Filterable past paper browser with mark-scheme preview and offline toggle, document contribution awarding AI RAG credits, peer study groups chat, notifications, support desk tickets, and light/dark/system theming.

## Development & Build

```bash
npm install
npm run dev
```

The server listens on port `3000` (`0.0.0.0`) with Express API routes and Vite middleware.

```bash
npm run build
npm run start
```
