# ADR-001: Zero-Dependency Timeline, Sub-Tree Pacing & Selective Liquid Glass

## Status
Accepted

## Date
2026-12-27

## Context
EduLens is a single-page frontend intern assessment (~3–4 hour scope) where clarity, mobile responsiveness, clean React/TypeScript, and fast bundle delivery matter more than heavy tooling. We upgraded the planner from flat weekly cards for one student into:
- 4 multi-domain tracks (`frontend`, `python-backend`, `hsc-chemistry`, `video-editing`)
- Expandable Day 1 → Day N sub-trees paced from daily study hours (`0.5–6h/day`, `6` study days/week)
- A Loki-inspired branching `Timeline` tree with Nexus Event fork and prerequisite unlock gates
- Selective Liquid Glass styling on floating chrome

## Decision
1. **Pure client-side engine (`src/engine/`):** `adaptPlan.ts`, `scheduleSubtree.ts`, and `parseNote.ts` stay strictly pure and framework-free so swapping mock data for a real backend API later only changes the caller inside `src/App.tsx`.
2. **Word-boundary note matching:** `parseNote.ts` uses `\b...\b` regexes instead of `.includes()` after our engine self-check caught `"build"` falsely matching `"ui"` (`design`).
3. **Zero extra runtime packages:** We use native CSS transitions, inline SVG bezier connectors, and `node --experimental-strip-types tests/engine.test.ts` instead of adding Framer Motion, React Flow, Lucide, or Vitest.
4. **Selective Liquid Glass:** Frosted blur, specular inset rim highlights, and optional Chromium SVG `feDisplacementMap` refraction apply only to floating/chrome surfaces (sticky header, `Compare | Timeline` toggle, hero card, modal, node inspector). Dense reading cards stay crisp and opaque with `prefers-reduced-transparency` fallbacks.
5. **6 study days/week conversion:** `weeklyHours = dailyHours * 6` maps the default `2h/day` pace cleanly to the original `12h/week` budget while leaving 1 rest day per week.

## Consequences
- Production JS stays tiny (~90 KB gzipped) with `0` npm audit vulnerabilities.
- Non-trivial scheduling, unlock, and parser logic is verified directly by `tests/engine.test.ts`.
- Safari and Firefox gracefully fall back from SVG `feDisplacementMap` refraction to frosted `backdrop-filter: blur()`.
- Shortcut noted: topic splits assume uniform effort per sub-topic; a real backend would store per-student mastery weights and calendar availability.
