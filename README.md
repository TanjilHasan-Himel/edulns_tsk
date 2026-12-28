# EduLens — Adaptive Learning Planner

A single-page interactive demo of **"Google Maps for student journeys"** built for the EduLens Founding Internship Program (Frontend Engineer Intern Assessment).

## Problem It Solves

Static study plans break the moment a student's life changes — less study time before exams, a sudden interest shift toward robotics, or wanting to add a personal skill. EduLens lets students adjust their situation and **transparently see what stayed, what changed, what was paused, and why** — instead of silently swapping text on screen.

## Features

- **4 Real Student Tracks** — `Frontend Web` (**Tanjim Rahman**, editable name & final destination), `Python → Backend` (**Rafi Ahmed**, 12h prerequisite gate to Backend Concepts), `HSC Chemistry` (**Nusrat Jahan**, Ch. 1 scales from 4 days at `2h/day` to 8 days at `1h/day`), and `Video Editing` (**Samir Roy**).
- **Clean Default (`0` changes)** — Every track starts cleanly on its baseline route (`0 added · 0 deferred`) with clear feedback when draft changes are unapplied or nothing changed.
- **Life Update Interface** — Sample scenarios, `0.5–6h/day` daily pace slider (`6` study days/week), and optional word-boundary keyword note matcher.
- **Before & After Comparison (`Compare`)** — Side-by-side `A Original plan` vs `B Current / Updated plan` with `Retained`, `Added`, `Your step`, `Deferred`, `Skipped`, and `Done` badges plus 1-line reasons.
- **Connected Journey Map (`Timeline`)** — Ordered vertical trunk with real SVG branch connectors linking each milestone to sequential **Day 1 → Day N sub-topics** (no truncated labels), saved/paused branch cards, resource indicators, and an honest 3-state final destination gate (`Locked` / `Route ready` / `Unlocked`).
- **Student Control** — Pin / Unpin (preserves `Added` status and never silently drops pinned steps even when over budget), Skip / Restore, Mark Done / cross-out on both steps and sub-topics, Browse `From list` catalog picker, Custom Skill creator with safe `https://` allowlisted `roadmap.sh` / docs lookup, custom inline resource links, editable student name & final destination, and `Reset plan`.

## Tech Stack

- **React 19** + **TypeScript (strict, zero `any`)**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Vite 6** (zero extra runtime libraries)
- **Node 24** built-in `--experimental-strip-types` assert tests

## Quick Start (3 Commands)

```bash
npm install
npm run dev
npm run build
```

Run automated engine & security checks:

```bash
node --experimental-strip-types tests/engine.test.ts
```

## Architecture Overview

```text
src/
├── App.tsx                       # Thin page orchestrator & per-track state
├── index.css                     # Design tokens, selective Liquid Glass, motion
├── components/                   # Shared Icons (outline/filled pairs), SectionLabel
├── types/plan.ts                 # Strict TypeScript interfaces
├── data/tracks.ts                # 4 mock student tracks, sub-topics, unlock gates
├── engine/
│   ├── adaptPlan.ts              # Pure deterministic adaptation engine
│   ├── scheduleSubtree.ts        # Day 1..N pacing & 3-state milestone evaluator
│   ├── enrichCustomStep.ts       # Safe allowlist URL matcher & resource sanitizer
│   └── parseNote.ts              # Word-boundary keyword intent matcher
└── features/
    ├── hero/RouteHero.tsx        # Dark banner with live SVG route preview
    ├── profile/                  # TrackSwitcher, StudentCard (editable name & goal)
    ├── life-update/              # Scenarios, daily pace slider, optional note
    └── plan-comparison/          # PlanPanel, StepCard, SubtreeDrawer,
                                  # AddStepModal (Custom | From list), RoadmapView
tests/
└── engine.test.ts                # 14 zero-dependency assert checks
docs/
└── decisions/001-timeline-and-pacing.md
```

The adaptation engine (`src/engine/`) is completely pure and separated from React so swapping mock data for a real backend API later only changes the call in `src/App.tsx`.

## Live Preview

Try the deployed app directly at **https://edulns-tsk.vercel.app/**

- **Vercel:** Framework Preset `Vite` · Build `npm run build` · Output `dist` (no env vars required).
- **Cloudflare Pages:** Build `npm run build` · Output directory `dist` (no env vars required).

## Known Limitations

- Mock client-side data only; changes reset on page refresh (no database/auth by assessment scope).
- Free-text notes use deterministic keyword rules instead of a live LLM; custom skills outside the 4 tracks use a safe static URL allowlist + 3-part template breakdown.
- SVG `feDisplacementMap` refraction is progressive enhancement for Chromium browsers (Safari/Firefox gracefully fall back to frosted `backdrop-filter: blur()`).
- Sub-topic day splitting assumes uniform effort per topic rather than per-student mastery weights.
