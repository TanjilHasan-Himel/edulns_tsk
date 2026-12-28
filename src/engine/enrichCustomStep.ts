import { roundHalf } from './scheduleSubtree.ts';
import type { StepResource, SubTopic } from '../types/plan';

interface GuideRule {
  keywords: string[];
  label: string;
  url: string;
}

// Static allowlist of verified docs/roadmaps — zero dynamic external fetching or unsafe URLs.
const GUIDE_ALLOWLIST: GuideRule[] = [
  { keywords: ['java'], label: 'roadmap.sh/java', url: 'https://roadmap.sh/java' },
  { keywords: ['typescript', 'ts'], label: 'roadmap.sh/typescript', url: 'https://roadmap.sh/typescript' },
  { keywords: ['node', 'nodejs', 'express'], label: 'roadmap.sh/nodejs', url: 'https://roadmap.sh/nodejs' },
  { keywords: ['docker', 'container'], label: 'roadmap.sh/docker', url: 'https://roadmap.sh/docker' },
  { keywords: ['sql', 'postgres', 'postgresql', 'database'], label: 'roadmap.sh/sql', url: 'https://roadmap.sh/sql' },
  { keywords: ['rust'], label: 'roadmap.sh/rust', url: 'https://roadmap.sh/rust' },
  { keywords: ['golang', 'go'], label: 'roadmap.sh/golang', url: 'https://roadmap.sh/golang' },
  { keywords: ['flutter', 'dart'], label: 'roadmap.sh/flutter', url: 'https://roadmap.sh/flutter' },
  { keywords: ['python'], label: 'roadmap.sh/python', url: 'https://roadmap.sh/python' },
  { keywords: ['react'], label: 'roadmap.sh/react', url: 'https://roadmap.sh/react' },
  { keywords: ['figma', 'design'], label: 'roadmap.sh/design-system', url: 'https://roadmap.sh/design-system' },
  { keywords: ['git', 'github'], label: 'roadmap.sh/git-github', url: 'https://roadmap.sh/git-github' },
  { keywords: ['arduino', 'robotics', 'esp32'], label: 'docs.arduino.cc', url: 'https://docs.arduino.cc/' },
  { keywords: ['blender', '3d'], label: 'docs.blender.org', url: 'https://docs.blender.org/manual/en/latest/' },
  { keywords: ['physics'], label: 'khanacademy.org/physics', url: 'https://www.khanacademy.org/science/physics' },
  { keywords: ['math', 'calculus'], label: 'khanacademy.org/math', url: 'https://www.khanacademy.org/math' },
  { keywords: ['chemistry', 'hsc'], label: 'khanacademy.org/chemistry', url: 'https://www.khanacademy.org/science/chemistry' },
];

const COMPILED_GUIDES = GUIDE_ALLOWLIST.map((rule) => ({
  label: rule.label,
  url: rule.url,
  patterns: rule.keywords.map((kw) => new RegExp(`\\b${kw}\\b`, 'i')),
}));

let nextResourceSeq = 1;

export function sanitizeResourceUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function createStepResource(
  rawUrl: string,
  rawLabel?: string
): { resource?: StepResource; error?: string } {
  const safeUrl = sanitizeResourceUrl(rawUrl);
  if (!safeUrl) {
    return { error: 'Enter a valid https:// or http:// link.' };
  }
  const label =
    rawLabel?.trim() || safeUrl.replace(/^https?:\/\//, '').slice(0, 32);
  const id = `res-${Date.now()}-${nextResourceSeq++}`;
  return {
    resource: {
      id,
      label,
      url: safeUrl,
    },
  };
}

export function parseStepHours(raw: string | number): number {
  const numeric = typeof raw === 'number' ? raw : Number(raw.trim());
  if (!Number.isFinite(numeric) || numeric <= 0) return 1;
  return Math.max(1, Math.min(20, Math.round(numeric)));
}

export function matchSafeGuide(title: string): { label: string; url: string } | undefined {
  const normalized = title.trim().toLowerCase();
  if (!normalized) return undefined;

  for (const rule of COMPILED_GUIDES) {
    const matched = rule.patterns.some((pattern) => pattern.test(normalized));
    if (matched) return { label: rule.label, url: rule.url };
  }
  return undefined;
}

/**
 * Builds clean Day 1..N sub-topics from optional comma-separated input
 * or a sensible 3-part template when left blank.
 */
export function enrichCustomStep(
  stepId: string,
  title: string,
  hours: number,
  rawSubTopics?: string
): { url?: string; subTopics: SubTopic[]; isTemplate: boolean; effectiveHours: number } {
  const safeHours = parseStepHours(hours);
  const guide = matchSafeGuide(title);

  const parsed = (rawSubTopics ?? '')
    .split(',')
    .map((item) => item.trim().slice(0, 48))
    .filter(Boolean)
    .slice(0, 6);

  const isUserProvided = parsed.length > 0;
  const labels = isUserProvided
    ? parsed
    : [
        `${title}: core basics`,
        `${title}: hands-on practice`,
        `${title}: mini wrap-up`,
      ];

  const count = labels.length;
  const baseShare = Math.floor((safeHours * 2) / count) / 2;
  let remaining = safeHours;

  const subTopics: SubTopic[] = labels.map((label, idx) => {
    const isLast = idx === count - 1;
    const chunk = isLast
      ? Math.max(0.5, roundHalf(remaining))
      : Math.max(0.5, roundHalf(baseShare > 0 ? baseShare : 0.5));
    remaining = Math.max(0.5, roundHalf(remaining - chunk));

    return {
      id: `${stepId}-sub-${idx + 1}`,
      title: label,
      hours: chunk,
      outcome: isUserProvided
        ? 'Your custom topic — check off once finished.'
        : idx === 0
          ? 'Understand core ideas and setup.'
          : idx === 1
            ? 'Build or solve guided exercises.'
            : 'Review notes and finish one small deliverable.',
    };
  });

  const effectiveHours = roundHalf(
    subTopics.reduce((sum, topic) => sum + topic.hours, 0)
  );

  return {
    url: guide?.url,
    subTopics,
    isTemplate: !isUserProvided,
    effectiveHours,
  };
}
