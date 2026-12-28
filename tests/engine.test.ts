import assert from 'node:assert/strict';
import { TRACK_BY_ID } from '../src/data/tracks.ts';
import { adaptPlan } from '../src/engine/adaptPlan.ts';
import {
  createStepResource,
  enrichCustomStep,
  matchSafeGuide,
  parseStepHours,
  sanitizeResourceUrl,
} from '../src/engine/enrichCustomStep.ts';
import { parseNote } from '../src/engine/parseNote.ts';
import {
  clampDailyHours,
  dailyToWeeklyHours,
  evaluateMilestone,
  scheduleSubtree,
} from '../src/engine/scheduleSubtree.ts';
import type { LearningStep } from '../src/types/plan.ts';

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

// 13. Milestone distinguishes "route ready" (scheduled) from "achieved" (actually done)
const feReadyNotDone = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2, note: '', isReset: true },
  EMPTY_CHOICES
);
assert.equal(feReadyNotDone.milestone.unlocked, true, 'prerequisites scheduled -> route ready');
assert.equal(feReadyNotDone.milestone.achieved, false, '0 done -> must NOT claim achieved yet');
assert.equal(feReadyNotDone.milestone.doneHours, 0);

const feAchieved = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2, note: '', isReset: true },
  { ...EMPTY_CHOICES, completedStepIds: ['react-fundamentals', 'api-integration'] }
);
assert.equal(feAchieved.milestone.achieved, true, 'both prereqs done -> achieved');
assert.equal(feAchieved.milestone.doneHours, 7);

// 14. Consecutive updates & negative/invalid hours never duplicate steps
assert.equal(clampDailyHours(-5), 0.5);
const multiUpdate = adaptPlan(
  feTrack,
  { scenarioId: 'robotics', dailyHours: 3, note: 'arduino robotics' },
  { ...EMPTY_CHOICES, pinnedIds: ['react-fundamentals', 'python-fundamentals'] }
);
const ids = multiUpdate.updatedSteps.map((s) => s.id);
assert.equal(new Set(ids).size, ids.length, 'updatedSteps must never contain duplicate IDs');

// 15. Unpinning a custom step: kept when budget allows, deferred cleanly when tight
const customStepFit: LearningStep = {
  id: 'custom-fit',
  title: 'Custom CSS Grid lab',
  category: 'Project',
  hours: 2,
  branch: 'custom',
  isCustom: true,
};
const unpinnedFits = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2.5, note: '' },
  { ...EMPTY_CHOICES, customSteps: [customStepFit] }
);
const fittedCustom = unpinnedFits.updatedSteps.find((s) => s.id === 'custom-fit');
assert.ok(fittedCustom, 'unpinned custom step must stay when weekly budget allows');
assert.equal(fittedCustom.status, 'custom');
assert.equal(fittedCustom.pinned, false);
assert.equal(unpinnedFits.deferredCustomSteps.length, 0);

const customStepTooBig: LearningStep = {
  id: 'custom-tight',
  title: 'Large custom build',
  category: 'Project',
  hours: 4,
  branch: 'custom',
  isCustom: true,
};
const unpinnedDeferred = adaptPlan(
  feTrack,
  { scenarioId: 'less-time', dailyHours: 0.5, note: '' },
  { ...EMPTY_CHOICES, customSteps: [customStepTooBig] }
);
assert.equal(unpinnedDeferred.updatedSteps.some((s) => s.id === 'custom-tight'), false);
assert.equal(unpinnedDeferred.deferredCustomSteps.length, 1);
assert.equal(unpinnedDeferred.deferredCustomSteps[0].id, 'custom-tight');
assert.equal(unpinnedDeferred.deferredCustomSteps[0].status, 'deferred');
assert.equal(unpinnedDeferred.deferredCustomSteps[0].pinned, false);
assert.ok(
  unpinnedDeferred.scheduleByStepId['custom-tight'],
  'deferred custom step must have a scheduleByStepId entry'
);
assert.equal(unpinnedDeferred.overBudgetHours, 0, 'unpinned deferred custom step must not inflate overBudgetHours');
assert.equal(
  unpinnedDeferred.counts.deferred,
  unpinnedDeferred.originalSteps.filter((s) => s.status === 'deferred').length + 1
);

// 16. Skipping a non-baseline branch step or custom step preserves restore + scheduleByStepId
const skippedBranch = adaptPlan(
  feTrack,
  { scenarioId: 'robotics', dailyHours: 2, note: '' },
  { ...EMPTY_CHOICES, skippedIds: ['python-fundamentals'] }
);
assert.equal(skippedBranch.updatedSteps.some((s) => s.id === 'python-fundamentals'), false);
assert.ok(
  skippedBranch.skippedSteps.some((s) => s.id === 'python-fundamentals'),
  'skipped branch step must surface in skippedSteps'
);
assert.ok(
  skippedBranch.scheduleByStepId['python-fundamentals'],
  'skipped branch step must have a scheduleByStepId entry'
);

const skippedCustom = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2.5, note: '' },
  {
    ...EMPTY_CHOICES,
    pinnedIds: ['custom-fit'],
    skippedIds: ['custom-fit'],
    customSteps: [customStepFit],
  }
);
assert.equal(skippedCustom.updatedSteps.some((s) => s.id === 'custom-fit'), false);
assert.equal(skippedCustom.deferredCustomSteps.length, 0);
assert.ok(skippedCustom.skippedSteps.some((s) => s.id === 'custom-fit'));
assert.ok(skippedCustom.scheduleByStepId['custom-fit']);

const restoredCustom = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2.5, note: '' },
  { ...EMPTY_CHOICES, pinnedIds: ['custom-fit'], customSteps: [customStepFit] }
);
assert.equal(restoredCustom.skippedSteps.length, 0);
assert.ok(restoredCustom.updatedSteps.some((s) => s.id === 'custom-fit' && s.pinned));

// 17. Duplicate pinnedIds guard & evaluateMilestone deduplication
const dupPinned = adaptPlan(
  feTrack,
  { scenarioId: null, dailyHours: 2, note: '' },
  { ...EMPTY_CHOICES, pinnedIds: ['react-fundamentals', 'react-fundamentals'] }
);
assert.equal(
  dupPinned.updatedSteps.filter((s) => s.id === 'react-fundamentals').length,
  1,
  'duplicate pinnedIds must not duplicate updatedSteps'
);
assert.equal(dupPinned.scheduledHours, 12, 'duplicate pinnedIds must not double-subtract weekly budget');

const dupMilestone = evaluateMilestone(
  feTrack.milestone,
  feTrack.baselineSteps,
  [...feTrack.baselineSteps, ...feTrack.baselineSteps],
  ['react-fundamentals', 'react-fundamentals', 'api-integration']
);
assert.equal(dupMilestone.completedHours, 7, 'duplicate catalog steps must not inflate completedHours');
assert.equal(dupMilestone.doneHours, 7, 'duplicate catalog steps must not inflate doneHours');
assert.equal(dupMilestone.requiredHours, 7);

// 18. createStepResource & parseStepHours validation, truncation, clamping, unique IDs
for (const badUrl of ['', '   ', 'javascript:alert(1)', 'data:text/html,x', 'ftp://files.example.com/a']) {
  const res = createStepResource(badUrl, 'Bad');
  assert.equal(res.resource, undefined, `expected rejection for ${badUrl}`);
  assert.ok(res.error, `expected error message for ${badUrl}`);
}

const longRes = createStepResource('https://example.com/very/long/path/to/documentation/guide-section');
assert.ok(longRes.resource);
assert.ok(!/^https?:\/\//.test(longRes.resource.label), 'fallback label must strip protocol');
assert.ok(longRes.resource.label.length <= 32, 'fallback label must be <= 32 chars');

const customLabelRes = createStepResource('https://react.dev/learn', '  React Docs  ');
assert.ok(customLabelRes.resource);
assert.equal(customLabelRes.resource.label, 'React Docs');
assert.notEqual(longRes.resource.id, customLabelRes.resource.id, 'resource IDs must be unique');

const hoursCases: Array<[string | number, number]> = [
  ['', 1],
  ['   ', 1],
  ['abc', 1],
  ['0', 1],
  ['-4', 1],
  [Number.NaN, 1],
  ['2.6', 3],
  ['25', 20],
  [20, 20],
];
for (const [raw, expected] of hoursCases) {
  assert.equal(parseStepHours(raw), expected, `parseStepHours(${String(raw)})`);
}

// 19. enrichCustomStep effectiveHours reconciliation
const sixSubTopics = enrichCustomStep('cx-3', 'Systems lab', 1, 's1, s2, s3, s4, s5, s6');
const sixSum = sixSubTopics.subTopics.reduce((sum, t) => sum + t.hours, 0);
assert.equal(sixSubTopics.subTopics.length, 6);
assert.equal(sixSubTopics.effectiveHours, 3, '6 sub-topics at 0.5h min must reconcile to 3h');
assert.equal(sixSubTopics.effectiveHours, sixSum);

const twoSubTopics = enrichCustomStep('cx-4', 'GraphQL basics', 3, 'Queries, Mutations');
assert.equal(
  twoSubTopics.effectiveHours,
  twoSubTopics.subTopics.reduce((sum, t) => sum + t.hours, 0)
);

const fiveHourTemplate = enrichCustomStep('cx-5', 'Rust CLI', 5);
assert.equal(
  fiveHourTemplate.effectiveHours,
  fiveHourTemplate.subTopics.reduce((sum, t) => sum + t.hours, 0)
);
assert.equal(fiveHourTemplate.effectiveHours, 5);

// 20. Cross-track adaptPlan branch coverage
const trackBranchCases: Array<{
  trackId: keyof typeof TRACK_BY_ID;
  scenarioId: string | null;
  dailyHours: number;
  note: string;
  expectedStepId: string;
}> = [
  { trackId: 'python-backend', scenarioId: 'backend-push', dailyHours: 2.5, note: '', expectedStepId: 'py-fastapi' },
  { trackId: 'python-backend', scenarioId: 'more-time', dailyHours: 3, note: '', expectedStepId: 'py-testing' },
  { trackId: 'hsc-chemistry', scenarioId: 'organic-preview', dailyHours: 2.5, note: '', expectedStepId: 'chem-organic' },
  { trackId: 'hsc-chemistry', scenarioId: 'exam-soon', dailyHours: 3, note: '', expectedStepId: 'chem-mcq-drill' },
  { trackId: 'video-editing', scenarioId: 'client-push', dailyHours: 2.5, note: '', expectedStepId: 'vid-motion' },
  { trackId: 'video-editing', scenarioId: null, dailyHours: 2.5, note: 'figma thumbnail hierarchy', expectedStepId: 'vid-thumbs' },
];
for (const tc of trackBranchCases) {
  const result = adaptPlan(
    TRACK_BY_ID[tc.trackId],
    { scenarioId: tc.scenarioId, dailyHours: tc.dailyHours, note: tc.note },
    EMPTY_CHOICES
  );
  const added = result.updatedSteps.find((s) => s.id === tc.expectedStepId);
  assert.ok(added, `${tc.trackId} expected branch step ${tc.expectedStepId}`);
  assert.equal(added.status, 'added');
}
const shortsTight = adaptPlan(
  TRACK_BY_ID['video-editing'],
  { scenarioId: 'shorts-pivot', dailyHours: 1.5, note: '' },
  EMPTY_CHOICES
);
assert.equal(shortsTight.activeBranch, 'video');
assert.equal(shortsTight.scheduledHours, 8);
assert.equal(shortsTight.counts.deferred, 1);

// 21. dailyToWeeklyHours boundary rounding
const weeklyCases: Array<[number, number]> = [
  [0, 3],
  [0.5, 3],
  [1.2, 6],
  [1.5, 9],
  [2, 12],
  [6, 36],
  [10, 36],
  [Number.NaN, 12],
];
for (const [daily, weekly] of weeklyCases) {
  assert.equal(dailyToWeeklyHours(daily), weekly, `dailyToWeeklyHours(${String(daily)})`);
}

// 22. scheduleSubtree fallback step & multi-day splitting at 0.5h/day
const splitFallback = scheduleSubtree(
  { id: 'c-split', title: 'Micro sprint', category: 'Mini project', hours: 1.5, branch: 'custom', isCustom: true },
  0.5
);
assert.equal(splitFallback.totalHours, 1.5);
assert.equal(splitFallback.totalDays, 3);
assert.deepEqual(
  splitFallback.days.map((d) => d.topics[0].partLabel),
  ['Part 1', 'Part 2', 'Part 3']
);
assert.ok(splitFallback.days.every((d) => d.hours === 0.5));

console.log('ALL 22 ENGINE CHECKS PASSED');
