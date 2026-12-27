import type {
  SharedGuidePayload,
  SharedResultPayload,
  StepEvent,
  GuideStep,
  ConfusionReason,
  StepStatus,
} from '../types';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function encodeJson(obj: unknown): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

function decodeJson(token: string): unknown {
  const bytes = base64UrlToBytes(token.trim());
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

const VALID_STATUSES: StepStatus[] = ['done', 'lost', 'dropped'];
const VALID_REASONS: ConfusionReason[] = [
  'unclear',
  'missing',
  'cant-find',
  'too-big',
  'broken',
];

export function encodeSharedGuide(payload: SharedGuidePayload): string {
  return `g=${encodeJson(payload)}`;
}

export function encodeSharedGuideUrl(payload: SharedGuidePayload): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#${encodeSharedGuide(payload)}`;
}

export function decodeSharedGuide(hashOrToken: string): SharedGuidePayload | null {
  try {
    const clean = hashOrToken.replace(/^#/, '').trim();
    const token = clean.startsWith('g=') ? clean.slice(2) : clean;
    const raw = decodeJson(token) as Partial<SharedGuidePayload>;
    if (
      !raw ||
      typeof raw.title !== 'string' ||
      typeof raw.gid !== 'string' ||
      typeof raw.vid !== 'string' ||
      !Array.isArray(raw.steps) ||
      raw.steps.length === 0
    ) {
      return null;
    }
    const steps: GuideStep[] = raw.steps
      .filter((s) => s && typeof s.id === 'string' && typeof s.text === 'string')
      .map((s) => ({
        id: s.id,
        text: s.text,
        ...(typeof s.hint === 'string' && s.hint.trim() ? { hint: s.hint.trim() } : {}),
      }));
    if (steps.length === 0) return null;

    return {
      v: 1,
      gid: raw.gid,
      vid: raw.vid,
      vlabel: typeof raw.vlabel === 'string' ? raw.vlabel : 'v1',
      title: raw.title,
      description: typeof raw.description === 'string' ? raw.description : '',
      steps,
    };
  } catch {
    return null;
  }
}

export function encodeSharedResult(payload: SharedResultPayload): string {
  return `r=${encodeJson(payload)}`;
}

export function encodeSharedResultUrl(payload: SharedResultPayload): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#${encodeSharedResult(payload)}`;
}

export function decodeSharedResult(input: string): SharedResultPayload | null {
  try {
    let token = input.trim();
    const hashIdx = token.indexOf('#r=');
    if (hashIdx !== -1) {
      token = token.slice(hashIdx + 3);
    } else if (token.startsWith('#')) {
      token = token.slice(1);
    }
    if (token.startsWith('r=')) {
      token = token.slice(2);
    }
    // Trim any extra query/hash fragment
    const ampIdx = token.indexOf('&');
    if (ampIdx !== -1) token = token.slice(0, ampIdx);

    const raw = decodeJson(token) as Partial<SharedResultPayload>;
    if (
      !raw ||
      typeof raw.gid !== 'string' ||
      typeof raw.vid !== 'string' ||
      !Array.isArray(raw.events) ||
      raw.events.length === 0
    ) {
      return null;
    }

    const events: StepEvent[] = raw.events
      .filter(
        (e) =>
          e &&
          typeof e.stepId === 'string' &&
          VALID_STATUSES.includes(e.status) &&
          typeof e.durationMs === 'number' &&
          Number.isFinite(e.durationMs),
      )
      .map((e) => ({
        stepId: e.stepId,
        status: e.status,
        durationMs: Math.max(0, Math.round(e.durationMs)),
        ...(e.reason && VALID_REASONS.includes(e.reason) ? { reason: e.reason } : {}),
        ...(typeof e.note === 'string' && e.note.trim() ? { note: e.note.trim().slice(0, 280) } : {}),
      }));

    if (events.length === 0) return null;

    return {
      v: 1,
      gid: raw.gid,
      vid: raw.vid,
      vlabel: typeof raw.vlabel === 'string' ? raw.vlabel : 'v1',
      readerLabel:
        typeof raw.readerLabel === 'string' && raw.readerLabel.trim()
          ? raw.readerLabel.trim().slice(0, 40)
          : 'Friend',
      completed: Boolean(raw.completed),
      totalMs:
        typeof raw.totalMs === 'number' && Number.isFinite(raw.totalMs)
          ? Math.max(0, Math.round(raw.totalMs))
          : events.reduce((acc, ev) => acc + ev.durationMs, 0),
      createdAt:
        typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      events,
    };
  } catch {
    return null;
  }
}

export function parseRawInstructions(raw: string): GuideStep[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // If the text looks like numbered or bulleted list items, join continuation lines
  const listMarker = /^(?:\d+[.)]\s*|step\s*\d+\s*[:.-]\s*|[-*•]\s+)/i;
  const hasListMarkers = lines.some((l) => listMarker.test(l));

  let chunks: string[] = [];
  if (hasListMarkers) {
    for (const line of lines) {
      if (listMarker.test(line)) {
        chunks.push(line.replace(listMarker, '').trim());
      } else if (chunks.length > 0) {
        chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${line}`;
      } else {
        chunks.push(line);
      }
    }
  } else if (trimmed.includes('\n\n')) {
    chunks = trimmed
      .split(/\r?\n\s*\r?\n/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  } else if (lines.length >= 2) {
    chunks = lines;
  } else {
    // Split single dense paragraph by sentences so pasting works effortlessly
    chunks = trimmed
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 2);
  }

  return chunks
    .filter(Boolean)
    .slice(0, 24)
    .map((text, idx) => ({
      id: `s${Date.now().toString(36).slice(-4)}${idx + 1}`,
      text,
    }));
}
