import type { BranchKind } from '../types/plan';

export interface NoteIntent {
  branch: BranchKind | null;
  topics: string[];
  hasUnmatchedText: boolean;
}

const BRANCH_KEYWORDS: Array<{
  branch: BranchKind;
  label: string;
  words: string[];
}> = [
  {
    branch: 'robotics',
    label: 'Robotics',
    words: ['robot', 'robotics', 'arduino', 'hardware', 'sensor', 'esp32'],
  },
  {
    branch: 'design',
    label: 'UI / Design',
    words: ['figma', 'design', 'ui', 'ux', 'wireframe', 'glass'],
  },
  {
    branch: 'practice',
    label: 'Testing & Drills',
    words: ['test', 'testing', 'qa', 'jest', 'vitest', 'mcq', 'drill', 'exam'],
  },
  {
    branch: 'backend',
    label: 'Backend',
    words: ['backend', 'api', 'fastapi', 'flask', 'database', 'sql', 'server'],
  },
  {
    branch: 'chemistry',
    label: 'Organic Chem',
    words: ['organic', 'chemistry', 'chem', 'hsc', 'reaction', 'bond', 'periodic'],
  },
  {
    branch: 'video',
    label: 'Motion & Reels',
    words: ['video', 'reel', 'shorts', 'motion', 'title', 'edit', 'editing', 'color'],
  },
];

const COMPILED_BRANCH_KEYWORDS = BRANCH_KEYWORDS.map((rule) => ({
  branch: rule.branch,
  label: rule.label,
  patterns: rule.words.map((word) => new RegExp(`\\b${word}\\b`, 'i')),
}));

export function parseNote(rawNote: string): NoteIntent {
  const normalized = rawNote.trim().toLowerCase();
  if (!normalized) {
    return { branch: null, topics: [], hasUnmatchedText: false };
  }

  const matchedBranches: BranchKind[] = [];
  const topics: string[] = [];

  for (const rule of COMPILED_BRANCH_KEYWORDS) {
    const matched = rule.patterns.some((pattern) => pattern.test(normalized));
    if (matched) {
      matchedBranches.push(rule.branch);
      topics.push(rule.label);
    }
  }

  return {
    branch: matchedBranches[0] ?? null,
    topics,
    hasUnmatchedText: matchedBranches.length === 0,
  };
}
