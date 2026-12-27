import type { TrackId } from '../../types/plan';

export interface NoteIntent {
  track: TrackId | null;
  topics: string[];
  hasUnmatchedText: boolean;
}

const TRACK_KEYWORDS: Array<{ track: TrackId; label: string; words: string[] }> = [
  {
    track: 'robotics',
    label: 'Robotics',
    words: ['robot', 'robotics', 'arduino', 'hardware', 'sensor', 'esp32', 'python'],
  },
  {
    track: 'design',
    label: 'UI / Design',
    words: ['figma', 'design', 'ui', 'ux', 'wireframe', 'animation'],
  },
  {
    track: 'practice',
    label: 'Testing',
    words: ['test', 'testing', 'qa', 'jest', 'vitest', 'quality'],
  },
];

export function parseNote(rawNote: string): NoteIntent {
  const normalized = rawNote.trim().toLowerCase();
  if (!normalized) {
    return { track: null, topics: [], hasUnmatchedText: false };
  }

  const matchedTracks: TrackId[] = [];
  const topics: string[] = [];

  for (const rule of TRACK_KEYWORDS) {
    if (rule.words.some((word) => normalized.includes(word))) {
      matchedTracks.push(rule.track);
      topics.push(rule.label);
    }
  }

  return {
    track: matchedTracks[0] ?? null,
    topics,
    hasUnmatchedText: matchedTracks.length === 0,
  };
}
