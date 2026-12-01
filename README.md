# MINDORA — Smart Exam Prep (React Web Application)

MINDORA is an intelligent, bilingual (English & French) exam preparation web application rewritten into React, TypeScript, Vite, and Tailwind CSS.

## Features

- **Onboarding & Academic Profile**: 10-step onboarding wizard covering country, education system (Anglophone GCE, Francophone BEPC/Probatoire/Baccalauréat, International/IB), level, academic stream, subjects, target exam date, study windows, AI explanation style, and notification preferences.
- **Dashboard & Live Focus Timer**: Exam countdown, daily focus session card, weighted 4-axis Exam Readiness ring (`Knowledge`, `Practice`, `Retention`, `Consistency`), weak topics list, and a live 1-second session focus timer.
- **Bilingual AI Study Tutor**: Multi-turn streaming tutor with built-in recursive-descent math calculator, local RAG search over contributed study materials, image attachment preview, Web Speech API voice dictation, Text-to-Speech playback, conversation history drawer, and message reporting.
- **Study Planner**: Create Exam or Subject roadmaps with configurable horizon and daily study minutes, and track individual study sessions.
- **Past Papers & Document Reader**: Searchable archive of official papers with an in-app paginated Document Reader and `.txt` export.
- **SM-2 Flashcards**: Create decks, generate flashcards by topic, and review due cards with the SuperMemo-2 (`easeFactor`, `intervalDays`, `repetitions`) algorithm.
- **Timed Mock Exams**: Generate customizable exams, take timed simulations with auto-submit on expiry, and inspect score rings, topic breakdowns, and detailed answer corrections.
- **Study Materials, Study Groups & Progress Analytics**: Contribute notes (+5 credits) indexed for AI Tutor RAG, chat in peer study groups, track XP/streaks/30-day heatmap/topic mastery, manage notifications/support tickets, and preview subscription tiers.

## Development

```bash
npm install
npm run dev
```

## Build & Typecheck

```bash
npm run lint
npm run build
```
