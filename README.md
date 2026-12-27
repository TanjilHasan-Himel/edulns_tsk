# EduLens — Adaptive Learning Planner

A single-page interactive demo of **"Google Maps for student journeys"** built with React 19, TypeScript, and Tailwind CSS v4 (zero extra runtime libraries).

Switch across real student domains (**Frontend Web**, **Python → Backend**, **HSC Chemistry**, **Video Editing**), shift daily study pace or goals, expand any milestone into a **Day 1 → Day N sub-tree**, and inspect a **Loki-inspired branching timeline** showing what stays, what pauses, and what unlocks next.

## Run Locally

```bash
npm install
npm run dev
```

Run checks and production build:

```bash
node --experimental-strip-types tests/engine.test.ts
npm run build
```

## Key Features

- **4 Real Student Tracks** — `Frontend Web` (`Alex Morgan`), `Python → Backend` (`Rafi Ahmed`, 12h unlocks Backend Concepts), `HSC Chemistry` (`Nusrat Jahan`, Ch. 1 dynamically stretches from 4 days at `2h/day` to 8 days at `1h/day`), and `Video Editing` (`Samir Roy`).
- **Proportional 4:8 Ratio Grid & Selective Liquid Glass** — Responsive `12`-column layout (`min-w-0` safe) with frosted translucency, specular rim highlights, optional Chromium SVG edge refraction, and `prefers-reduced-transparency` / `prefers-reduced-motion` fallbacks.
- **Expandable Day 1…N Sub-Trees** — Every step card expands into sequential daily study chunks calculated directly from your daily pace (`0.5–6h/day`, `6` study days/week).
- **Branching Timeline View** — Toggle `Compare | Timeline` to inspect the **Nexus Event** fork, active glowing trunk, paused/pruned dashed branch, prerequisite **Locked → Unlocked** milestone gate, and glass node inspector.
- **Student Control** — Scoped per-track `Pin` (keeps added steps as `Added`), `Skip` / `Restore`, `+ Add my step` custom modal with live over-budget warnings, and `Reset plan`.
- **Clean Icon System** — Cohesive geometric `24×24` outline/filled inline SVG pairs inspired by Cristian Muñoz's *7000 Free UI Icons* (CC BY 4.0) style.

## Folder Structure

```text
src/
├── App.tsx                       # Thin page orchestrator & per-track state
├── index.css                     # Design tokens, Liquid Glass layers, motion
├── components/                   # Icons (outline/filled pairs), SectionLabel
├── types/plan.ts                 # Strict shared TypeScript types
├── data/tracks.ts                # 4 student tracks, sub-topics, unlock gates
├── engine/
│   ├── adaptPlan.ts              # Pure adaptation engine (backend-ready)
│   ├── scheduleSubtree.ts        # Day 1..N pacing & prerequisite evaluator
│   └── parseNote.ts              # Word-boundary keyword intent matcher
└── features/
    ├── hero/RouteHero.tsx        # Dark banner with glass live route SVG
    ├── profile/                  # TrackSwitcher (2x2), StudentCard
    ├── life-update/              # Scenarios, daily pace slider, optional note
    └── plan-comparison/          # PlanPanel, StepCard, SubtreeDrawer,
                                  # AddStepModal, RoadmapView (Timeline tree)
tests/
└── engine.test.ts                # Zero-dependency Node 24 assert checks
docs/
└── decisions/001-timeline-and-pacing.md
```
