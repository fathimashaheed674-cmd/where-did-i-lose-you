import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import {
  type ConfusionReason,
  type GuideStep,
  type SharedResultPayload,
  type StepEvent,
  type TestRun,
} from '../types';
import { encodeSharedResultUrl } from '../lib/codec';
import { formatDuration } from '../lib/analytics';

const SIMPLE_REASONS: { id: ConfusionReason; label: string }[] = [
  { id: 'unclear', label: 'Not clear' },
  { id: 'missing', label: 'Missing a detail' },
  { id: 'cant-find', label: 'Couldn’t find it' },
  { id: 'too-big', label: 'Too much at once' },
  { id: 'broken', label: 'Didn’t match real life' },
];

interface TryViewProps {
  guideId: string;
  versionId: string;
  versionLabel: string;
  title: string;
  steps: GuideStep[];
  standalone?: boolean;
  onFinishSaveRun?: (run: TestRun) => void;
  onSeeResults?: () => void;
  onExitStandalone?: () => void;
  onNotify: (msg: string) => void;
}

export function TryView({
  guideId,
  versionId,
  versionLabel,
  title,
  steps,
  standalone = false,
  onFinishSaveRun,
  onSeeResults,
  onExitStandalone,
  onNotify,
}: TryViewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [events, setEvents] = useState<StepEvent[]>([]);
  const [askingWhy, setAskingWhy] = useState(false);
  const [reason, setReason] = useState<ConfusionReason>('unclear');
  const [note, setNote] = useState('');
  const [finished, setFinished] = useState(false);
  const [completed, setCompleted] = useState(true);
  const [autoSaved, setAutoSaved] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);
  const [friendName, setFriendName] = useState('');

  // Measure reading time quietly in the background without stressing the reader
  const stepStartRef = useRef<number>(Date.now());

  useEffect(() => {
    setStepIndex(0);
    setEvents([]);
    setAskingWhy(false);
    setReason('unclear');
    setNote('');
    setFinished(false);
    setCompleted(true);
    setAutoSaved(false);
    setCopiedResult(false);
    setFriendName('');
    stepStartRef.current = Date.now();
  }, [guideId, versionId]);

  const currentStep = steps[stepIndex];
  const progress = finished
    ? 100
    : Math.round(((stepIndex + 1) / Math.max(1, steps.length)) * 100);

  const advance = (event: StepEvent, stoppedEarly = false) => {
    const nextEvents = [
      ...events.filter((e) => e.stepId !== event.stepId),
      event,
    ];
    setEvents(nextEvents);
    setAskingWhy(false);
    setReason('unclear');
    setNote('');
    stepStartRef.current = Date.now();

    const isDone = stoppedEarly || stepIndex + 1 >= steps.length;
    if (isDone) {
      const didComplete = !stoppedEarly;
      setCompleted(didComplete);
      setFinished(true);

      // Auto-save when testing locally so results show up instantly with zero extra clicks
      if (onFinishSaveRun) {
        const totalMs = nextEvents.reduce((acc, e) => acc + e.durationMs, 0);
        onFinishSaveRun({
          id: `run-${Date.now().toString(36)}`,
          versionId,
          readerLabel: 'You',
          source: 'you',
          completed: didComplete,
          totalMs,
          createdAt: new Date().toISOString(),
          events: nextEvents,
        });
        setAutoSaved(true);
      }
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  const elapsedNow = () => Math.max(1000, Date.now() - stepStartRef.current);

  const handleGotIt = () => {
    if (!currentStep) return;
    advance({
      stepId: currentStep.id,
      status: 'done',
      durationMs: elapsedNow(),
    });
  };

  const handleConfusedSubmit = (stoppedEarly = false) => {
    if (!currentStep) return;
    advance(
      {
        stepId: currentStep.id,
        status: stoppedEarly ? 'dropped' : 'lost',
        durationMs: elapsedNow(),
        reason,
        ...(note.trim() ? { note: note.trim() } : {}),
      },
      stoppedEarly,
    );
  };

  // Gentle keyboard shortcuts without visual clutter
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape' && askingWhy) setAskingWhy(false);
        return;
      }
      if (e.key === 'Escape' && askingWhy) {
        setAskingWhy(false);
      } else if (!askingWhy && e.key === 'Enter' && currentStep && tag !== 'BUTTON') {
        e.preventDefault();
        handleGotIt();
      } else if (!askingWhy && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setAskingWhy(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleBack = () => {
    if (stepIndex === 0) return;
    setStepIndex((i) => i - 1);
    setAskingWhy(false);
    stepStartRef.current = Date.now();
  };

  const handleRestart = () => {
    setStepIndex(0);
    setEvents([]);
    setAskingWhy(false);
    setNote('');
    setFinished(false);
    setCompleted(true);
    setAutoSaved(false);
    setCopiedResult(false);
    stepStartRef.current = Date.now();
  };

  const totalMs = events.reduce((acc, e) => acc + e.durationMs, 0);
  const confusedCount = events.filter(
    (e) => e.status === 'lost' || e.status === 'dropped',
  ).length;

  const resultPayload: SharedResultPayload = {
    v: 1,
    gid: guideId,
    vid: versionId,
    vlabel: versionLabel,
    readerLabel: standalone
      ? friendName.trim() || 'Friend'
      : friendName.trim() || 'You',
    completed,
    totalMs,
    createdAt: new Date().toISOString(),
    events,
  };

  const resultUrl = finished ? encodeSharedResultUrl(resultPayload) : '';

  const handleCopyResult = async () => {
    try {
      await navigator.clipboard.writeText(resultUrl);
      setCopiedResult(true);
      onNotify('Result link copied! Send it back to the person who wrote these steps.');
      setTimeout(() => setCopiedResult(false), 2200);
    } catch {
      onNotify('Select the link and copy it.');
    }
  };

  return (
    <div
      className={`mx-auto animate-fade-in-up ${
        standalone ? 'max-w-xl px-5 py-12 sm:py-20' : 'max-w-xl py-2'
      }`}
    >
      {standalone && (
        <div className="mb-8 flex items-center justify-between">
          <span className="font-serif text-xl text-ink">Where Did I Lose You?</span>
          {onExitStandalone && (
            <button
              onClick={onExitStandalone}
              className="text-xs font-medium text-muted hover:text-ink underline underline-offset-4"
            >
              Back to app
            </button>
          )}
        </div>
      )}

      {/* Calm, distraction-free card */}
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_8px_32px_-18px_rgba(20,20,19,0.16)]">
        {/* Progress bar */}
        <div className="h-1.5 w-full bg-paper">
          <div
            className="h-full bg-ink transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {!finished && currentStep && (
          <div className="p-7 sm:p-10">
            <div className="mb-6 flex items-center justify-between text-xs text-subtle">
              <span className="truncate font-medium text-muted">{title}</span>
              <span className="shrink-0 ml-3 font-medium">
                Step {stepIndex + 1} of {steps.length}
              </span>
            </div>

            <p className="text-2xl sm:text-[26px] font-medium leading-snug tracking-tight text-ink">
              {currentStep.text}
            </p>

            {currentStep.hint && (
              <p className="mt-4 text-sm text-muted leading-relaxed">
                Tip: {currentStep.hint}
              </p>
            )}

            {!askingWhy ? (
              <div className="mt-10 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleGotIt}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-ink px-6 py-4 text-base font-semibold text-paper transition hover:bg-ink/90 active:scale-[0.98]"
                >
                  <Check className="h-5 w-5" />
                  Got it, next
                </button>
                <button
                  onClick={() => setAskingWhy(true)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-lost-border bg-lost-bg px-6 py-4 text-base font-semibold text-lost transition hover:bg-lost/15 active:scale-[0.98]"
                >
                  <HelpCircle className="h-5 w-5" />
                  I’m confused
                </button>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-lost-border bg-lost-bg/60 p-5 space-y-4 animate-fade-in-up">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">
                    What was confusing?
                  </h3>
                  <button
                    onClick={() => setAskingWhy(false)}
                    className="text-xs font-medium text-muted hover:text-ink"
                  >
                    Never mind
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {SIMPLE_REASONS.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setReason(r.id)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                        reason === r.id
                          ? 'border-lost bg-lost text-white'
                          : 'border-lost-border bg-surface text-ink hover:border-lost'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  placeholder="Optional: tell them what threw you off..."
                  className="w-full rounded-xl border border-lost-border bg-surface p-3 text-sm text-ink placeholder:text-subtle focus:border-lost focus:outline-none"
                />

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => handleConfusedSubmit(false)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-lost px-5 py-3 text-sm font-semibold text-white hover:bg-lost/90"
                  >
                    Note it &amp; keep going
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleConfusedSubmit(true)}
                    className="rounded-xl border border-line-strong bg-surface px-4 py-3 text-xs font-medium text-muted hover:text-ink"
                  >
                    Stop here
                  </button>
                </div>
              </div>
            )}

            {stepIndex > 0 && (
              <button
                onClick={handleBack}
                className="mt-8 inline-flex items-center gap-1 text-xs font-medium text-subtle hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Go back
              </button>
            )}
          </div>
        )}

        {/* Friendly Finish Screen */}
        {finished && (
          <div className="p-7 sm:p-10 text-center space-y-5 animate-fade-in-up">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-clear-bg text-clear">
              <Check className="h-6 w-6" />
            </div>

            <div>
              <h2 className="font-serif text-3xl text-ink">
                {completed ? 'All done — thank you!' : 'Thanks for letting us know.'}
              </h2>
              <p className="mt-2 text-sm text-muted">
                You took{' '}
                <strong className="text-ink">{formatDuration(totalMs)}</strong> and flagged{' '}
                <strong className="text-ink">
                  {confusedCount === 0
                    ? 'no confusing steps'
                    : `${confusedCount} confusing ${confusedCount === 1 ? 'step' : 'steps'}`}
                </strong>
                .
              </p>
            </div>

            {autoSaved && onSeeResults && (
              <div className="pt-2">
                <button
                  onClick={onSeeResults}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-paper transition hover:bg-ink/90"
                >
                  See your results
                  <ArrowRight className="h-4 w-4" />
                </button>
                <p className="mt-2 text-xs text-subtle">
                  We saved your run automatically.
                </p>
              </div>
            )}

            {/* Friend return link with optional name */}
            <div
              className={`rounded-2xl border border-line bg-paper p-4 text-left space-y-3 ${
                standalone ? 'mt-4' : 'mt-6'
              }`}
            >
              <p className="text-xs font-medium text-ink">
                {standalone
                  ? 'Send this link back to the author so they can see where you got stuck:'
                  : 'Sharing across devices? Copy your result link:'}
              </p>

              {standalone && (
                <input
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  maxLength={32}
                  placeholder="Your name (optional)"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                />
              )}

              <div className="flex gap-2">
                <input
                  readOnly
                  value={resultUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 truncate rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted"
                />
                <button
                  onClick={handleCopyResult}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent/90"
                >
                  {copiedResult ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-subtle hover:text-ink pt-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
