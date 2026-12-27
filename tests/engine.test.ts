import assert from 'node:assert/strict';
import { TRACK_BY_ID } from '../src/data/tracks.ts';
import { adaptPlan } from '../src/engine/adaptPlan.ts';
import { parseNote } from '../src/engine/parseNote.ts';
import { clampDailyHours, scheduleSubtree } from '../src/engine/scheduleSubtree.ts';

const EMPTY_CHOICES = { pinnedIds: [], skippedIds: [], customSteps: [] };

// 1. HSC Chemistry Ch. 1 (8h) dynamic day pacing
const chemTrack = TRACK_BY_ID['hsc-chemistry'];
const chemCh1 = chemTrack.baselineSteps[0];
assert.equal(scheduleSubtree(chemCh1, 2).totalDays, 4, '8h at 2h/day must be 4 days');
assert.equal(scheduleSubtree(chemCh1, 1).totalDays, 8, '8h at 1h/day must be 8 days');
assert.equal(scheduleSubtree(chemCh1, 4).totalDays, 2, '8h at 4h/day must be 2 days');
assert.equal(
  scheduleSubtree(chemCh1, 1).days[0].topics[0].partLabel,
  'Part 1',
  'split topic chunks must be labeled Part 1'
);

// 2. Daily hours boundary clamping
assert.equal(clampDailyHours(0), 0.5, 'clamp low boundary to 0.5h');
assert.equal(clampDailyHours(12), 6, 'clamp high boundary to 6h');
assert.equal(clampDailyHours(Number.NaN), 2, 'NaN falls back to 2h');

// 3. Python 12h prerequisite unlock gate -> Backend Concepts
const pyTrack = TRACK_BY_ID['python-backend'];
const pyUnlocked = adaptPlan(
  pyTrack,
  { scenarioId: null, dailyHours: 2, note: '', isReset: true },
  EMPTY_CHOICES
);
assert.equal(pyUnlocked.milestone.unlocked, true, '12h Python active must unlock Backend Concepts');
assert.equal(pyUnlocked.milestone.completedHours, 12);

const pyLocked = adaptPlan(
  pyTrack,
  { scenarioId: null, dailyHours: 2, note: '' },
  { pinnedIds: [], skippedIds: ['py-functions'], customSteps: [] }
);
assert.equal(pyLocked.milestone.unlocked, false, 'skipping 6h Python step must lock Backend Concepts');
assert.match(pyLocked.milestone.reason, /Functions, dicts & mini CLI/);

// 4. Pinning an added step preserves 'added' status and count
const feTrack = TRACK_BY_ID.frontend;
const feWithPinnedAdded = adaptPlan(
  feTrack,
  { scenarioId: 'robotics', dailyHours: 1.5, note: '' },
  { pinnedIds: ['python-fundamentals'], skippedIds: [], customSteps: [] }
);
const pinnedPy = feWithPinnedAdded.updatedSteps.find((s) => s.id === 'python-fundamentals');
assert.ok(pinnedPy, 'pinned added step must remain present');
assert.equal(pinnedPy.status, 'added', 'pinned non-baseline step keeps added status');
assert.equal(feWithPinnedAdded.counts.added, 2, 'added count includes pinned added step');

// 5. Over-budget pinned steps stay preserved with accurate warning delta
const overBudget = adaptPlan(
  feTrack,
  { scenarioId: 'less-time', dailyHours: 0.5, note: '' },
  {
    pinnedIds: ['react-portfolio'],
    skippedIds: [],
    customSteps: [
      { id: 'c1', title: 'Custom UI', category: 'Project', hours: 3, branch: 'custom', isCustom: true },
    ],
  }
);
assert.equal(overBudget.overBudgetHours, 2, '5h pinned in 3h weekly budget must report 2h over');
assert.match(overBudget.subline, /2h over budget/);

// 6. Custom step with no subTopics gets clean fallback schedule
const customSched = scheduleSubtree(
  { id: 'c2', title: 'Mini demo', category: 'Project', hours: 3, branch: 'custom', isCustom: true },
  1.5
);
assert.equal(customSched.totalDays, 2);

// 7. Empty and matched note parsing
assert.equal(parseNote('   ').branch, null);
assert.equal(parseNote('Learn Figma design tokens').branch, 'design');
assert.equal(parseNote('Build FastAPI backend').branch, 'backend');
assert.equal(parseNote('Build a guide').branch, null, 'substring "ui" in build/guide must not match design');
assert.equal(parseNote('Unrelated gardening').hasUnmatchedText, true);

// 8. Tight budget fallback
const tight = adaptPlan(
  feTrack,
  { scenarioId: 'less-time', dailyHours: 0.5, note: '' },
  { pinnedIds: [], skippedIds: ['react-fundamentals'], customSteps: [] }
);
assert.equal(tight.updatedSteps[0]?.id, 'mini-component', 'tight 3h budget with 3h skipped suggests 2h mini project');

console.log('ALL 8 ENGINE CHECKS PASSED');
