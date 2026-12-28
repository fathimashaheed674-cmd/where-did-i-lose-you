import type { GuideStep } from '../types';

export type StepWarningKind =
  | 'too-long'
  | 'multi-action'
  | 'vague'
  | 'jargon'
  | 'too-short';

export interface StepWarning {
  kind: StepWarningKind;
  message: string;
  terms?: string[];
  /** Present when we can offer a clean 1-click split */
  splitSuggestion?: [string, string];
}

export interface StepCheckResult {
  stepId: string;
  warnings: StepWarning[];
  score: number; // 0..100 for this step
}

export interface GuideCheckSummary {
  score: number; // 0..100 overall clarity score
  flaggedCount: number;
  byStepId: Record<string, StepCheckResult>;
}

const VAGUE_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'a few seconds', regex: /\b(?:a )?few (?:seconds|minutes|moments)\b/i },
  { label: 'around', regex: /\baround\b/i },
  { label: 'maybe', regex: /\bmaybe\b/i },
  { label: 'somehow', regex: /\bsomehow\b/i },
  { label: 'somewhere', regex: /\bsomewhere\b/i },
  { label: 'stuff', regex: /\bstuff\b/i },
  { label: 'things', regex: /\bthings?\b/i },
  { label: 'soon', regex: /\bsoon\b/i },
  { label: 'a bit', regex: /\ba bit\b/i },
  { label: 'the tall building', regex: /\btall building\b/i },
  { label: 'the main gate', regex: /\bmain gate\b/i },
  { label: 'the other', regex: /\bthe other (?:one|side|door|button)\b/i },
  { label: 'just click', regex: /\bjust (?:click|tap|press|hit|open|go)\b/i },
];

const JARGON_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'WPS', regex: /\bWPS\b/ },
  { label: 'IP address', regex: /\bIP address\b/i },
  { label: 'DNS', regex: /\bDNS\b/ },
  { label: 'SSH', regex: /\bSSH\b/ },
  { label: 'API', regex: /\bAPI\b/ },
  { label: 'VPN', regex: /\bVPN\b/ },
  { label: 'repo', regex: /\brepo\b/i },
  { label: 'cache', regex: /\bcache\b/i },
  { label: 'config', regex: /\bconfig(?:uration)?\b/i },
  { label: 'CLI', regex: /\bCLI\b/ },
];

function trySplitStep(text: string): [string, string] | undefined {
  // Prefer crisp natural boundaries that leave two real phrases
  const splitters = [
    /,\s+and\s+then\s+/i,
    /,\s+then\s+/i,
    /\s+and\s+then\s+/i,
    /;\s+/,
    /\.\s+(?=[A-Z])/,
  ];

  for (const re of splitters) {
    const match = re.exec(text);
    if (!match || match.index < 12) continue;
    const first = text.slice(0, match.index).trim().replace(/[,;]+$/, '');
    const second = text.slice(match.index + match[0].length).trim();
    if (first.split(/\s+/).length >= 3 && second.split(/\s+/).length >= 3) {
      const capFirst = first.endsWith('.') || first.endsWith('!') || first.endsWith('?')
        ? first
        : `${first}.`;
      const capSecond = second.charAt(0).toUpperCase() + second.slice(1);
      return [capFirst, capSecond];
    }
  }
  return undefined;
}

export function checkStep(step: GuideStep): StepCheckResult {
  const text = step.text.trim();
  if (!text) {
    return { stepId: step.id, warnings: [], score: 100 };
  }

  const words = text.split(/\s+/).filter(Boolean);
  const warnings: StepWarning[] = [];
  let penalty = 0;

  if (words.length > 0 && words.length < 4) {
    warnings.push({
      kind: 'too-short',
      message: 'Very short — add a tiny detail so readers know exactly what to do.',
    });
    penalty += 12;
  }

  const splitSuggestion = trySplitStep(text);
  const connectorMatches = text.match(/\b(?:and then|then|after that|also)\b|,?\s+and\s+/gi) ?? [];

  if (words.length >= 36) {
    warnings.push({
      kind: 'too-long',
      message: `A bit long (${words.length} words) — shorter steps are much easier to follow.`,
      ...(splitSuggestion ? { splitSuggestion } : {}),
    });
    penalty += 24;
  } else if (splitSuggestion || connectorMatches.length >= 2) {
    warnings.push({
      kind: 'multi-action',
      message: 'Multiple actions packed together — readers often skip the second part.',
      ...(splitSuggestion ? { splitSuggestion } : {}),
    });
    penalty += 18;
  }

  const foundVague = VAGUE_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);
  if (foundVague.length > 0) {
    const shown = foundVague.slice(0, 2);
    warnings.push({
      kind: 'vague',
      terms: foundVague,
      message: `Vague wording (${shown.map((t) => `“${t}”`).join(', ')}) — name the exact landmark, color, or number.`,
    });
    penalty += Math.min(32, foundVague.length * 16);
  }

  const foundJargon = JARGON_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);
  // If user already added a plain-English tip, soften jargon warning
  if (foundJargon.length > 0 && !step.hint?.trim()) {
    const shown = foundJargon.slice(0, 2);
    warnings.push({
      kind: 'jargon',
      terms: foundJargon,
      message: `Technical term (${shown.map((t) => `“${t}”`).join(', ')}) — consider adding a quick tip below.`,
    });
    penalty += Math.min(20, foundJargon.length * 12);
  }

  return {
    stepId: step.id,
    warnings,
    score: Math.max(20, 100 - penalty),
  };
}

export function checkGuideSteps(steps: GuideStep[]): GuideCheckSummary {
  const byStepId: Record<string, StepCheckResult> = {};
  const nonEmpty = steps.filter((s) => s.text.trim().length > 0);

  if (nonEmpty.length === 0) {
    return { score: 100, flaggedCount: 0, byStepId };
  }

  let total = 0;
  let flaggedCount = 0;
  for (const s of nonEmpty) {
    const res = checkStep(s);
    byStepId[s.id] = res;
    total += res.score;
    if (res.warnings.length > 0) flaggedCount++;
  }

  return {
    score: Math.round(total / nonEmpty.length),
    flaggedCount,
    byStepId,
  };
}

/** Format guide steps into clean plain text ready for WhatsApp / Slack / Email */
export function formatGuideAsMessage(title: string, steps: GuideStep[]): string {
  const lines = steps
    .filter((s) => s.text.trim().length > 0)
    .map((s, idx) => {
      const tip = s.hint?.trim() ? `\n   Tip: ${s.hint.trim()}` : '';
      return `${idx + 1}. ${s.text.trim()}${tip}`;
    });

  return `${title.trim()}\n\n${lines.join('\n')}`;
}
