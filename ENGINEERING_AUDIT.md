# Engineering Audit & Refactoring Report — EduLens (`edulens-adaptive-planner`)

## 1. Audit Summary

- **Files inspected**: **30** non-generated repository files (excluding `node_modules/`, `.git/`, `dist/`, and `tsconfig.tsbuildinfo`):
  - **20** source files under `src/` (`src/main.tsx`, `src/index.css`, `src/App.tsx`, `src/types/plan.ts`, `src/data/tracks.ts`, `src/components/Icons.tsx`, `src/components/SectionLabel.tsx`, `4` engine modules in `src/engine/`, and `9` feature components across `src/features/hero/`, `src/features/profile/`, `src/features/life-update/`, and `src/features/plan-comparison/`).
  - **1** test suite (`tests/engine.test.ts`).
  - **9** root, config, and documentation files (`.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `README.md`, `AI_WORKFLOW.md`, `docs/decisions/001-timeline-and-pacing.md`).
- **Major architectural findings**:
  - The planning domain is cleanly decoupled into pure deterministic TypeScript modules (`adaptPlan`, `scheduleSubtree`, `parseNote`, `enrichCustomStep`) with zero React coupling and zero external runtime dependencies beyond `react` (`^19.0.0`) and `react-dom` (`^19.0.0`).
  - Strict TypeScript compilation (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `allowImportingTsExtensions: true`) is active with zero `any`, zero `@ts-ignore`, and zero non-erasable TypeScript syntax (`enum`, `namespace`, parameter properties), preserving compatibility with Node `--experimental-strip-types`.
  - Existing uncommitted user work across 10 files (`AI_WORKFLOW.md`, `README.md`, `src/App.tsx`, `src/components/Icons.tsx`, `src/engine/scheduleSubtree.ts`, `src/features/life-update/LifeUpdateForm.tsx`, `src/features/plan-comparison/PlanPanel.tsx`, `src/features/plan-comparison/RoadmapView.tsx`, `src/types/plan.ts`, and `tests/engine.test.ts` checks 1–14) was preserved intact, including `hasPendingChanges`/`Draft` state, 3-state milestone evaluation (`unlocked` vs `achieved`/`doneHours`), `FlagIconFallback`, connected trunk-to-subtopic `RoadmapView`, and honest `[YOUR ANSWER]` placeholders in `AI_WORKFLOW.md`.
- **Important quality issues uncovered**:
  - State & data integrity gaps: unpinning a custom step silently dropped it from all visible plan lists while leaving it orphaned in `choices.customSteps`; skipping a non-baseline or custom step hid it from `RoadmapView` and omitted `scheduleByStepId`; `pinnedIds` and `evaluateMilestone` lacked ID deduplication guards; and `StudentCard`/`AddStepModal` could leak draft state across track switches.
  - Accessibility & interaction defects: `AddStepModal` lacked a keyboard `Tab`/`Shift+Tab` focus trap, focus restoration on close, `role="tabpanel"`/`aria-controls` wiring, and `<label>`s on resource inputs; collapsed `aria-hidden="true"` drawers in `SubtreeDrawer` and `LifeUpdateForm` lacked `inert`; `PlanPanel` remounted `StepCard` when toggling Pin (dropping keyboard focus) and exposed `aria-valuenow > aria-valuemax` when over budget; `RoadmapView` nested `<h4>` inside `<button>` and left pruned-node inspection unreachable; and placeholder opacity (`placeholder:text-muted/70`) lowered contrast.
  - Duplication & minor bugs: duplicated `roundHalf` and resource creation/sanitization logic across modules, un-reconciled custom step `effectiveHours` vs `AddStepModal` `overBy` preview, numeric `<input>` snapping `""` to `0`, repeated `RegExp` compilation on note/title inputs, dead `additionIds` pass in `adaptPlan.ts`, tight Hero SVG pill width, and shared `EMPTY_CHOICES` reference in `App.tsx`.

---

## 2. Issues Found

### High Severity

| # | File / Location | Problem | Why It Matters | Recommended Fix |
| --- | --- | --- | --- | --- |
| 1 | `src/engine/adaptPlan.ts`, `src/types/plan.ts`, `src/features/plan-comparison/RoadmapView.tsx` | `adaptPlan` only included `choices.customSteps` when their ID appeared in `choices.pinnedIds`. Unpinning a custom step removed its ID from `pinnedIds` without adding it to `skippedIds`, silently deleting it from all rendered lists while leaving it orphaned in `choices.customSteps`. | Users clicking `Pinned` -> `Pin` on a custom step lost their step entirely with no way to restore or re-pin it. | Schedule unpinned, non-skipped `customSteps` via `pushIfFits`; surface over-budget unpinned custom steps in `PlanResult.deferredCustomSteps` (`status: 'deferred'`, `pinned: false`) without inflating `overBudgetHours`, and render them in `RoadmapView` with `Pin to route`. |
| 2 | `src/features/plan-comparison/RoadmapView.tsx`, `src/engine/adaptPlan.ts` | `RoadmapView` merged only `plan.updatedSteps` and `plan.originalSteps`, and `adaptPlan` populated `scheduleByStepId` only from `[...updatedSteps, ...originalSteps]`. | Skipping a branch-added step (e.g., `python-fundamentals`, `py-fastapi`, `chem-mcq-drill`) or custom step made it vanish from `RoadmapView`'s `Paused / Skipped Branch` and lack a `scheduleByStepId` entry. | Populate `scheduleByStepId` for `[...updatedSteps, ...originalSteps, ...skippedSteps, ...deferredCustomSteps]`, and merge `plan.skippedSteps` + `plan.deferredCustomSteps` into `RoadmapView`'s `combinedMap`. |
| 3 | `src/features/plan-comparison/PlanPanel.tsx` (`StepCard` in Column B) | `StepCard` used `key={`${step.id}-${plan.weeklyHours}-${step.pinned}`}`. | Toggling Pin changed `step.pinned`, forcing React to unmount/remount the card, dropping keyboard focus to `document.body`, replaying entrance animation, and wiping open `SubtreeDrawer` draft state. | Use stable `key={step.id}`. |
| 4 | `src/App.tsx`, `src/features/profile/StudentCard.tsx` | `<StudentCard>` was not keyed by `activeTrackId`. | Opening `Edit name & destination` on one track and switching tracks left `editing = true` with the prior track's drafts; saving overwrote the new track's profile. | Key `<StudentCard key={activeTrackId} ... />` in `src/App.tsx`. |
| 5 | `src/features/plan-comparison/AddStepModal.tsx`, `src/App.tsx` | `AddStepModal` lacked a `Tab`/`Shift+Tab` focus trap, did not restore focus on close, omitted `aria-controls`/`role="tabpanel"` on tabs, lacked labels on resource inputs, stored `hours` as `number` (`Number('') === 0` / `NaN`), and kept stale draft values on close or track switch. | Violates ARIA dialog keyboard expectations, blocks clean editing of hours, and leaks stale custom step inputs across opens/tracks. | Add focus save/restore + `Tab`/`Shift+Tab` trap, wire `role="tabpanel"`/`aria-controls`/`aria-labelledby`, add `sr-only` `<label>`s, store `hoursInput` as `string`, reset draft state in `handleClose`, and key `<AddStepModal key={activeTrackId} ... />`. |
| 6 | `src/features/plan-comparison/SubtreeDrawer.tsx`, `src/features/life-update/LifeUpdateForm.tsx` | Collapsed containers set `aria-hidden={!isOpen}` / `aria-hidden={!noteOpen}` without `inert`. | When `SubtreeDrawer` is collapsed while its inline `Add link` form is open, `<input>`s and buttons inside the hidden subtree remain keyboard-focusable inside an `aria-hidden="true"` region. | Add `inert={!isOpen}` on `SubtreeDrawer` and `inert={!noteOpen}` on `LifeUpdateForm`'s collapsed note container. |

### Medium Severity

| # | File / Location | Problem | Why It Matters | Recommended Fix |
| --- | --- | --- | --- | --- |
| 7 | `src/engine/adaptPlan.ts`, `src/engine/scheduleSubtree.ts` | `adaptPlan` did not check `usedIds.has(id)` in the `pinnedIds` loop, kept a dead `additionIds` Set + post-loop assignment, and repeated `activeBranch !== 'core' && !isBaseline && activeBranch === 'robotics'`. `evaluateMilestone` did not deduplicate `reqSteps` by ID. | Duplicate `pinnedIds` could duplicate steps and double-subtract weekly budget; duplicate `allKnownSteps` entries could inflate prerequisite hour totals. | Guard `pinnedIds` with `if (usedIds.has(id) || skippedSet.has(id)) continue;`, remove dead `additionIds` pass, simplify condition, and deduplicate `reqSteps` by ID in `evaluateMilestone`. |
| 8 | `src/features/plan-comparison/RoadmapView.tsx` | Used `useEffect` to sync `selectedId` after render, wrapped `<h4>` inside `<button type="button" aria-expanded={isSelected}>`, and rendered `prunedNodes` as non-interactive `<div>`s leaving the skipped-node inspector unreachable. | Extra render cycle on track switch, invalid HTML5 heading-inside-button nesting, mismatched ARIA state (`aria-expanded` vs `aria-pressed`), and dead inspector UI for pruned/deferred steps. | Derive `effectiveSelectedId` during render without `useEffect`, replace `<h4>` inside `<button>` with `<span>` and `aria-pressed`, and make pruned/deferred nodes selectable into the inspector. |
| 9 | `src/engine/enrichCustomStep.ts`, `src/features/plan-comparison/AddStepModal.tsx`, `src/features/plan-comparison/SubtreeDrawer.tsx` | Duplicated `roundHalf` and resource URL sanitization/label fallback logic; `SubtreeDrawer` inline resource inputs lacked `<label>`s; and `enrichCustomStep` with `1h` and `>2` sub-topics rounded each sub-topic to `>=0.5h` (`2h–3h` total) while `AddStepModal` previewed `1h`. | Duplicate business logic and inconsistent budget preview vs card `hours` vs `SubtreeDrawer` `totalHours`. | Export `roundHalf` from `scheduleSubtree.ts`, reuse it in `enrichCustomStep.ts`, extract `createStepResource` + `parseStepHours`, add `effectiveHours` to `enrichCustomStep` and use it in `AddStepModal` for both preview and submit, and add `sr-only` `<label>`s in `SubtreeDrawer`. |
| 10 | `src/features/plan-comparison/PlanPanel.tsx`, `src/features/plan-comparison/StepCard.tsx`, `src/engine/parseNote.ts`, `src/features/life-update/LifeUpdateForm.tsx` | `PlanPanel` `progressbar` set `aria-valuenow={plan.scheduledHours}` exceeding `aria-valuemax={plan.weeklyHours}` when over budget; `StepCard` action row lacked `flex-wrap` for 375px viewports; `parseNote` and `enrichCustomStep` re-compiled `RegExp` per call; `LifeUpdateForm` had a redundant `noteIntent.hasUnmatchedText ? track.noteHint : track.noteHint` ternary. | Invalid WAI-ARIA range value on over-budget plans, horizontal crowding on small phones, unnecessary regex allocations per keystroke, and dead branch expression. | Clamp `aria-valuenow` to `Math.min(plan.scheduledHours, plan.weeklyHours)` with `aria-valuetext`, add `flex-wrap` to `StepCard`'s action row, pre-compile `RegExp` patterns at module load, and simplify the `noteHint` ternary. |
| 11 | `src/features/life-update/LifeUpdateForm.tsx`, `src/features/plan-comparison/AddStepModal.tsx`, `src/features/hero/RouteHero.tsx` | `placeholder:text-muted/70` reduced placeholder contrast below ~4.5:1 on light surfaces; Hero SVG branch badge `<rect x="252" width="180">` was tight for longer labels like `TESTING & DRILLS · 3H/DAY`. | Harder-to-read form placeholders and cramped SVG badge text on longer track/topic labels. | Use `placeholder:text-muted` on inputs/textareas and widen Hero SVG pill to `x="234" width="206"` centered at `x="337"`. |

### Low Severity

| # | File / Location | Problem | Why It Matters | Recommended Fix |
| --- | --- | --- | --- | --- |
| 12 | `src/App.tsx`, `tsconfig.json` | `INITIAL_CHOICES_BY_TRACK` and `handleReset` shallow-spread a shared `EMPTY_CHOICES` object; `tsconfig.json` includes only `["src"]`, meaning `tests/engine.test.ts` is executed under Node `--experimental-strip-types`. | Shared reference arrays/records would be fragile if ever mutated; standalone `tsc` on `tests/` without tsconfig flags can mislead. | Replace `EMPTY_CHOICES` with `createEmptyChoices(): UserChoices` in `src/App.tsx`, and document the Node `--experimental-strip-types` test execution model. |

---

## 3. Changes Implemented

- **Removed / Dead Code Cleaned**:
  - Removed dead `additionIds` Set and post-loop `step.status = 'added'` pass in `src/engine/adaptPlan.ts`.
  - Removed `useEffect` selection sync and unused `useEffect` import in `src/features/plan-comparison/RoadmapView.tsx`.
  - Removed redundant `noteIntent.hasUnmatchedText ? track.noteHint : track.noteHint` ternary in `src/features/life-update/LifeUpdateForm.tsx`.
- **Consolidated Duplicates**:
  - Exported `roundHalf` from `src/engine/scheduleSubtree.ts` and imported it in `src/engine/enrichCustomStep.ts` (with `.ts` extension for Node strip-types compatibility).
  - Extracted `createStepResource` (with monotonic counter + `Date.now()` IDs and `sanitizeResourceUrl`) and `parseStepHours` into `src/engine/enrichCustomStep.ts` and reused them in both `AddStepModal.tsx` and `SubtreeDrawer.tsx`.
- **Simplifications & Performance**:
  - Pre-compiled word-boundary `RegExp` patterns once at module load in `src/engine/parseNote.ts` (`COMPILED_BRANCH_KEYWORDS`) and `src/engine/enrichCustomStep.ts` (`COMPILED_GUIDES`).
  - Simplified `!isBaseline && activeBranch === 'robotics'` in `src/engine/adaptPlan.ts` and derived `effectiveSelectedId` directly during render in `src/features/plan-comparison/RoadmapView.tsx`.
- **Architecture, Bug Fixes & TypeScript**:
  - Added `deferredCustomSteps: PlannedStep[]` to `PlanResult` in `src/types/plan.ts`.
  - Updated `src/engine/adaptPlan.ts` to guard `pinnedIds` against duplicates (`usedIds.has(id)`), schedule unpinned non-skipped `customSteps` via `pushIfFits` or surface them in `deferredCustomSteps` (updating `counts.deferred` without inflating `overBudgetHours`), and compute `scheduleByStepId` across `[...updatedSteps, ...originalSteps, ...skippedSteps, ...deferredCustomSteps]`.
  - Deduplicated `reqSteps` by `s.id` inside `evaluateMilestone` (`src/engine/scheduleSubtree.ts`).
  - Added `effectiveHours` to `enrichCustomStep` (`src/engine/enrichCustomStep.ts`) and wired `AddStepModal.tsx` to use `effectiveHours` for both the `overBy` budget preview and submitted `LearningStep.hours`, using string `hoursInput` state.
  - Replaced shared `EMPTY_CHOICES` with `createEmptyChoices()` and keyed `<StudentCard key={activeTrackId} ... />` and `<AddStepModal key={activeTrackId} ... />` in `src/App.tsx`.
- **Accessibility & UI State Fixes**:
  - Fixed `StepCard` key in `PlanPanel.tsx` (`key={step.id}`) so toggling Pin preserves focus and drawer state; clamped `progressbar` `aria-valuenow` and added `aria-valuetext`; wired `role="tabpanel"`/`aria-controls`/`aria-labelledby` for `Compare | Timeline`.
  - Added `flex-wrap` to `StepCard.tsx`'s action row and inner button group for `375px` viewports.
  - Added `inert={!isOpen}` to `SubtreeDrawer.tsx` and `inert={!noteOpen}` to `LifeUpdateForm.tsx`, plus `sr-only` `<label>`s and `placeholder:text-muted` on inputs.
  - Implemented focus save/restore, `Tab`/`Shift+Tab` focus trap, `role="tabpanel"`/`aria-controls`/`aria-labelledby`, and full draft reset on close/cancel in `AddStepModal.tsx`.
  - Updated `RoadmapView.tsx` to replace `<h4>` inside `<button>` with `<span>` and `aria-pressed`, include `skippedSteps` + `deferredCustomSteps` in `combinedMap`/`prunedNodes`, allow inspecting pruned/deferred nodes, and expose `Pin to route` on deferred custom steps.
  - Widened the active branch SVG pill in `src/features/hero/RouteHero.tsx`.
- **Added Automated Tests (`tests/engine.test.ts`, checks 15–22)**:
  - Preserved all 14 existing assertions and added 8 focused tests covering: (15) unpinning custom steps (fitted vs `deferredCustomSteps` without inflating `overBudgetHours`), (16) skipping/restoring branch and custom steps with `scheduleByStepId`, (17) duplicate `pinnedIds` guard and `evaluateMilestone` deduplication, (18) `createStepResource` and `parseStepHours` validation/clamping/unique IDs, (19) `enrichCustomStep` `effectiveHours` reconciliation (`1h` + 6 sub-topics = `3h`), (20) cross-track `adaptPlan` branch coverage across `python-backend`, `hsc-chemistry`, and `video-editing`, (21) `dailyToWeeklyHours` boundary rounding, and (22) `scheduleSubtree` fallback step multi-day splitting (`Part 1`/`Part 2`/`Part 3`) at `0.5h/day`.
- **Preservation Guarantee (R4)**:
  - Kept `AI_WORKFLOW.md` `[YOUR ANSWER]` placeholders untouched, preserved all prior uncommitted user work across 10 files, and added zero runtime or dev dependencies.

---

## 4. Verification

### Automated Tests, TypeScript Check, Build & Dependency Audit

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Engine unit & integration suite | `node --experimental-strip-types tests/engine.test.ts` | **Passed** (exit `0`, `ALL 22 ENGINE CHECKS PASSED`) | Covers 14 baseline checks + 8 new business-logic checks. |
| TypeScript & Vite production build | `npm run build` (`tsc -b && vite build`) | **Passed** (exit `0`, 45 modules transformed, `dist/` built cleanly) | Zero TS errors under `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`. |
| Production dependency audit | `npm audit --omit=dev` | **Passed** (exit `0`, `found 0 vulnerabilities`) | Zero unrequested packages added; `package.json` and `package-lock.json` unchanged. |
| ESLint | *(Skipped — not installed)* | **Intentionally skipped** | `tsconfig.json` strict flags + React 19 TypeScript definitions already enforce unused locals/params, switch exhaustiveness, and type safety across the 20 `src/` files without adding ESLint plugin bloat. |

### Browser & UI Verification

Real headless Chromium verification via Chrome DevTools Protocol (CDP) was executed against `npm run preview -- --port 4173 --strictPort`:
- **15/15 scripted UI/a11y checks + additional edge-case checks passed**:
  - **Console / Runtime errors**: `0` console errors, `0` warnings, `0` uncaught page exceptions.
  - **Responsive layout**: `0px` horizontal overflow (`scrollWidth <= innerWidth`) verified at both desktop (`1440×900`) and mobile (`375×812`) across Compare and Timeline views.
  - **Track switching isolation**: Opening `StudentCard` edit mode on one track and switching tracks cleanly reset the editor without leaking drafts.
  - **Keyboard focus preservation on Pin**: Pressing `Enter` on Pin in Column B preserved focus on the same step button even when pinning reordered steps.
  - **Collapsed drawer `inert`**: Collapsed `LifeUpdateForm` note drawer and `SubtreeDrawer` had `inert` set so nested inputs/buttons were not keyboard-reachable.
  - **`AddStepModal` keyboard & validation**: Verified `Tab`/`Shift+Tab` focus trap inside the modal, `1h` + 6 sub-topics reconciling `effectiveHours = 3h` across preview, card, and drawer, `javascript:` URL rejection (`alert` shown), `Escape` focus return to `+ Add my step`, and clean draft reset on reopen.
  - **`RoadmapView` pruned/deferred recovery & Reset**: Verified inspecting skipped/deferred nodes in the inspector, pinning a deferred custom step back onto the active route via `Pin to route`, and restoring the baseline with `Reset plan`.
- **Unexecuted browser checks**: Manual screen-reader speech verification (NVDA/JAWS/VoiceOver) and visual rendering checks in Firefox and Safari were not executed in this Windows CLI environment.

---

## 5. Deferred Issues

- **ESLint tooling**: Intentionally omitted from `package.json` to avoid unnecessary dev-dependency bloat for a 20-file strict TypeScript codebase.
- **Test file type-checking in `tsconfig.json`**: `tests/` remains outside `tsconfig.json`'s `include: ["src"]` so `tsc -b` / `vite build` stays scoped to app source while `tests/engine.test.ts` runs directly via `node --experimental-strip-types` with explicit `.ts` imports.
- **Cross-browser & assistive-technology manual testing**: Visual verification of the Chromium-targeted SVG `<filter id="liquid-glass-refraction">` fallback in Safari/Firefox and live screen-reader announcements in NVDA/VoiceOver are deferred to manual QA.
