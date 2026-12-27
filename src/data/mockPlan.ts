import type { LearningStep, ScenarioPreset, StudentProfile } from '../types/plan';

export const STUDENT_PROFILE: StudentProfile = {
  initials: 'AM',
  name: 'Alex Morgan',
  role: 'Aspiring Frontend Engineer',
  skills: ['HTML', 'CSS', 'JavaScript'],
  interest: 'Web Development',
  goal: 'Frontend Engineer',
  originalHours: 12,
};

export const BASELINE_STEPS: LearningStep[] = [
  {
    id: 'react-fundamentals',
    title: 'React fundamentals',
    category: 'Foundation',
    hours: 3,
    track: 'frontend',
    roadmapLabel: 'React Core',
    dependsOn: 'skills',
    url: 'https://roadmap.sh/react',
  },
  {
    id: 'react-portfolio',
    title: 'Build a React portfolio',
    category: 'Project',
    hours: 5,
    track: 'frontend',
    roadmapLabel: 'Portfolio',
    dependsOn: 'react-fundamentals',
    url: 'https://react.dev/learn',
  },
  {
    id: 'api-integration',
    title: 'Learn API integration',
    category: 'Practice',
    hours: 4,
    track: 'frontend',
    roadmapLabel: 'APIs & Fetch',
    dependsOn: 'react-fundamentals',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
  },
];

export const STEP_CATALOG: Record<string, LearningStep> = {
  pythonFundamentals: {
    id: 'python-fundamentals',
    title: 'Python fundamentals',
    category: 'New skill',
    hours: 2,
    track: 'robotics',
    roadmapLabel: 'Python',
    dependsOn: 'skills',
    url: 'https://roadmap.sh/python',
  },
  arduinoBasics: {
    id: 'arduino-robotics',
    title: 'Arduino & robotics basics',
    category: 'Hands-on',
    hours: 3,
    track: 'robotics',
    roadmapLabel: 'Arduino Lab',
    dependsOn: 'python-fundamentals',
    url: 'https://docs.arduino.cc/',
  },
  testReactComponent: {
    id: 'test-react-component',
    title: 'Test a React component',
    category: 'Practice',
    hours: 4,
    track: 'practice',
    roadmapLabel: 'UI Testing',
    dependsOn: 'react-fundamentals',
    url: 'https://testing-library.com/docs/react-testing-library/intro/',
  },
  miniComponent: {
    id: 'mini-component',
    title: 'Build one small component',
    category: 'Mini project',
    hours: 2,
    track: 'frontend',
    roadmapLabel: 'Mini Build',
    dependsOn: 'skills',
    url: 'https://react.dev/learn/your-first-component',
  },
  figmaToCode: {
    id: 'figma-to-code',
    title: 'Design tokens & Figma basics',
    category: 'New skill',
    hours: 2,
    track: 'design',
    roadmapLabel: 'UI & Figma',
    dependsOn: 'skills',
    url: 'https://roadmap.sh/design-system',
  },
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'robotics',
    label: 'Discovered Robotics',
    description: 'Shift focus toward hardware & Python at 8h/wk',
    hours: 8,
    trackHint: 'robotics',
  },
  {
    id: 'more-time',
    label: 'More study time',
    description: 'Open up 16h/wk to go deeper with testing',
    hours: 16,
    trackHint: 'practice',
  },
  {
    id: 'less-time',
    label: 'Less study time',
    description: 'Keep momentum with a lighter 6h/wk pace',
    hours: 6,
    trackHint: 'frontend',
  },
];

export const INITIAL_EXAMPLE_SCENARIO = 'robotics' as const;
export const MIN_HOURS = 2;
export const MAX_HOURS = 20;
