# EduLens — Adaptive Learning Planner

A single-page interactive demo of **"Google Maps for student journeys"** built with React, TypeScript, and Tailwind CSS. Update a student's situation (interest shift, weekly hours, or custom goal) and immediately see what stays, what changes, and why — in both a side-by-side comparison and a compact roadmap view.

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## What's Inside

- **Student profile & life update form** — Sample scenarios (`Discovered Robotics`, `More study time`, `Less study time`), `2–20h` weekly budget slider, and optional free-text note matcher (`robotics/Arduino`, `Figma/design`, `testing`).
- **Clear before & after comparison** — Column `A` (`Original plan`) vs Column `B` (`Example` / `Updated plan`) with status badges (`Retained`, `Added`, `Deferred`, `Skipped`, `Your step`) and a 1-line reason on every step.
- **Compact roadmap view** — Toggle to a connected skill-branch map (inspired by roadmap.sh) where clicking any node reveals its reason, guide link, and `Pin` / `Skip` / `Restore` actions.
- **Student controls** — Pin favorite steps across updates, skip & restore steps, add custom steps (`+ Add my step`) with over-budget warnings, and reset to baseline.
- **Live animated route hero** — Data-driven SVG branching diagram that redraws when the plan changes, respecting `prefers-reduced-motion`.

## Folder Structure

```text
src/
├── App.tsx                       # Thin page orchestrator & single state owner
├── index.css                     # Design tokens, typography, subtle animations
├── components/                   # Shared minimal UI primitives (Icons, SectionLabel)
├── types/plan.ts                 # Shared TypeScript types
├── data/mockPlan.ts              # Student profile, baseline steps, scenarios, catalog
├── engine/adaptPlan.ts           # Pure deterministic route-adaptation engine
└── features/
    ├── hero/RouteHero.tsx        # Dark banner with live SVG route preview
    ├── profile/StudentCard.tsx   # Student skills, interest, career goal
    ├── life-update/              # Scenario selector, hours slider, note parser
    └── plan-comparison/          # PlanPanel, StepCard, AddStepModal, RoadmapView
```
