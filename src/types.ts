export type ConfusionReason =
  | 'unclear'
  | 'missing'
  | 'cant-find'
  | 'too-big'
  | 'broken';

export const CONFUSION_REASONS: Record<
  ConfusionReason,
  { label: string; shortLabel: string; description: string }
> = {
  unclear: {
    label: 'Unclear wording',
    shortLabel: 'Unclear',
    description: 'I read it twice and still wasn’t sure what to do.',
  },
  missing: {
    label: 'Missing info',
    shortLabel: 'Missing info',
    description: 'Needed a detail, code, or landmark that wasn’t here.',
  },
  'cant-find': {
    label: 'Couldn’t find it',
    shortLabel: 'Couldn’t find',
    description: 'Looked for the button, door, or place and missed it.',
  },
  'too-big': {
    label: 'Step too big',
    shortLabel: 'Too big',
    description: 'Too many actions packed into one step.',
  },
  broken: {
    label: 'Something broke',
    shortLabel: 'Broke',
    description: 'The real world didn’t match the instructions.',
  },
};

export const CONFUSION_REASON_KEYS = Object.keys(
  CONFUSION_REASONS,
) as ConfusionReason[];

export interface GuideStep {
  id: string;
  text: string;
  hint?: string;
}

export type StepStatus = 'done' | 'lost' | 'dropped';

export interface StepEvent {
  stepId: string;
  status: StepStatus;
  durationMs: number;
  reason?: ConfusionReason;
  note?: string;
}

export type RunSource = 'sample' | 'you' | 'imported';

export interface TestRun {
  id: string;
  versionId: string;
  readerLabel: string;
  source: RunSource;
  completed: boolean;
  totalMs: number;
  createdAt: string;
  events: StepEvent[];
}

export interface GuideVersion {
  id: string;
  label: string;
  note?: string;
  createdAt: string;
  steps: GuideStep[];
}

export interface Guide {
  id: string;
  title: string;
  description: string;
  category: string;
  createdAt: string;
  isSample?: boolean;
  versions: GuideVersion[];
  runs: TestRun[];
}

export type AppTab = 'write' | 'read' | 'debug' | 'compare';

/** Payload encoded in `#g=...` share links */
export interface SharedGuidePayload {
  v: 1;
  gid: string;
  vid: string;
  vlabel: string;
  title: string;
  description: string;
  steps: GuideStep[];
}

/** Payload encoded in `#r=...` result return links */
export interface SharedResultPayload {
  v: 1;
  gid: string;
  vid: string;
  vlabel: string;
  readerLabel: string;
  completed: boolean;
  totalMs: number;
  createdAt: string;
  events: StepEvent[];
}
