import assert from 'node:assert/strict';
import { TRACK_BY_ID } from '../src/data/tracks.ts';
import { adaptPlan } from '../src/engine/adaptPlan.ts';
import {
  enrichCustomStep,
  matchSafeGuide,
  sanitizeResourceUrl,
} from '../src/engine/enrichCustomStep.ts';
import { parseNote } from '../src/engine/parseNote.ts';
import { clampDailyHours, scheduleSubtree } from '../src/engine/scheduleSubtree.ts';

const EMPTY_CHOICES = {
  pinnedIds: [],
  skippedIds: [],
  customSteps: [],
  completedStepIds: [],
  completedTopicIds: [],
  resourcesByStepId: {},
};

// 1. All 4 tracks start clean (0 added / 0 deferred) by default
for (const track of Object.values(TRACK_BY_ID)) {
  assert.equal(track.defaultExampleScenarioId, null, `${track.id} must start clean`);
  const base = adaptPlan(
    track,
    { scenarioId: null, dailyHours: track.profile.originalDailyHours, note: '', isReset: true },
    EMPTY_CHOICES
  );
  assert.equal(base.counts.added, 0, `${track.id} baseline has 0 added`);
  assert.equal(base.counts.deferred, 0, `${track.id} baseline has 0 deferred`);
}

// 2. HSC Chemistry Ch. 1 (8h) dynamic day pacing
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

// 3. Daily hours boundary clamping
assert.equal(clampDailyHours(0), 0.5, 'clamp low boundary to 0.5h');
assert.equal(clampDailyHours(12), 6, 'clamp high boundary to 6h');
assert.equal(clampDailyHours(Number.NaN), 2, 'NaN falls back to 2h');

// 4. Python 12h prerequisite unlock gate (active OR completed counts)
const pyTrack = TRACK_BY_ID['python-backend'];
const pyLocked = adaptPlan(
  pyTrack,
  { scenarioId: null, dailyHours: 2, note: '' },
  { ...EMPTY_CHOICES, skippedIds: ['py-functions'] }
);
assert.equal(pyLocked.milestone.unlocked, false, 'skipping 6h Python step must lock Backend Concepts');
assert.match(pyLocked.milestone.reason, /Functions, dicts & mini CLI/);

const pyUnlockedByDone = adaptPlan(
  pyTrack,
  { scenarioId: null, dailyHours: 2, note: '' },
  { ...EMPTY_CHOICES, skippedIds: ['py-functions'], completedStepIds: ['py-functions'] }
);
assert.equal(pyUnlockedByDone.milestone.unlocked, true, 'completed prerequisite still unlocks milestone');

// 5. Pinning an added step preserves 'added' status and count
const feTrack = TRACK_BY_ID.frontend;
const feWithPinnedAdded = adaptPlan(
  feTrack,
  { scenarioId: 'robotics', dailyHours: 1.5, note: '' },
  { ...EMPTY_CHOICES, pinnedIds: ['python-fundamentals'] }
);
const pinnedPy = feWithPinnedAdded.updatedSteps.find((s) => s.id === 'python-fundamentals');
assert.ok(pinnedPy, 'pinned added step must remain present');
assert.equal(pinnedPy.status, 'added', 'pinned non-baseline step keeps added status');
assert.equal(feWithPinnedAdded.counts.added, 2, 'added count includes pinned added step');

// 6. Over-budget pinned steps stay preserved with accurate warning delta
const overBudget = adaptPlan(
  feTrack,
  { scenarioId: 'less-time', dailyHours: 0.5, note: '' },
  {
    ...EMPTY_CHOICES,
    pinnedIds: ['react-portfolio'],
    customSteps: [
      { id: 'c1', title: 'Custom UI', category: 'Project', hours: 3, branch: 'custom', isCustom: true },
    ],
  }
);
assert.equal(overBudget.overBudgetHours, 2, '5h pinned in 3h weekly budget must report 2h over');
assert.match(overBudget.subline, /2h over budget/);

// 7. Custom step enricher (safe allowlist URLs, comma sub-topics, 3-part template, cap at 6)
assert.equal(matchSafeGuide('Learn Java OOP')?.url, 'https://roadmap.sh/java');
assert.equal(matchSafeGuide('Pottery basics'), undefined);
assert.ok(!matchSafeGuide('javascript:alert(1)')?.url.startsWith('javascript:'));

const enrichedTemplate = enrichCustomStep('cx-1', 'Learn Java', 6);
assert.equal(enrichedTemplate.isTemplate, true);
assert.equal(enrichedTemplate.url, 'https://roadmap.sh/java');
assert.equal(enrichedTemplate.subTopics.length, 3);

const enrichedCustom = enrichCustomStep('cx-2', 'Docker lab', 4, 'a, b, c, d, e, f, g, h');
assert.equal(enrichedCustom.isTemplate, false);
assert.equal(enrichedCustom.url, 'https://roadmap.sh/docker');
assert.equal(enrichedCustom.subTopics.length, 6, 'sub-topics capped at 6');

// 8. Custom step with no subTopics gets clean fallback schedule
const customSched = scheduleSubtree(
  { id: 'c2', title: 'Mini demo', category: 'Project', hours: 3, branch: 'custom', isCustom: true },
  1.5
);
assert.equal(customSched.totalDays, 2);

// 9. Done count tracks active completed steps cleanly
const withDone = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2, note: '', isReset: true },
  { ...EMPTY_CHOICES, completedStepIds: ['react-fundamentals'] }
);
assert.equal(withDone.doneSteps, 1);
assert.equal(withDone.totalSteps, 3);

// 10. Empty and matched note parsing (word-boundary safe)
assert.equal(parseNote('   ').branch, null);
assert.equal(parseNote('Learn Figma design tokens').branch, 'design');
assert.equal(parseNote('Build FastAPI backend').branch, 'backend');
assert.equal(parseNote('Build a guide').branch, null, 'substring "ui" in build/guide must not match design');
assert.equal(parseNote('Unrelated gardening').hasUnmatchedText, true);

// 11. Resource URL sanitizer strictly blocks unsafe schemes
assert.equal(sanitizeResourceUrl('https://roadmap.sh/java'), 'https://roadmap.sh/java');
assert.equal(sanitizeResourceUrl('http://example.com/guide'), 'http://example.com/guide');
assert.equal(sanitizeResourceUrl('javascript:alert(1)'), undefined);
assert.equal(sanitizeResourceUrl('data:text/html,<h1>x</h1>'), undefined);
assert.equal(sanitizeResourceUrl('not-a-url'), undefined);
assert.equal(sanitizeResourceUrl('   '), undefined);

// 12. Default frontend student name is Bangladeshi
assert.equal(TRACK_BY_ID.frontend.profile.name, 'Tanjim Rahman');

console.log('ALL 12 ENGINE CHECKS PASSED');
