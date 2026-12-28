import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  MessageSquareText,
  Play,
  TrendingDown,
  Wrench,
} from 'lucide-react';
import type { Guide } from '../types';
import {
  alignVersionDiffs,
  computeVersionSummary,
  formatDuration,
  formatPct,
} from '../lib/analytics';
import { checkGuideSteps, formatGuideAsMessage } from '../lib/stepCheck';

interface BeforeAfterViewProps {
  guide: Guide;
  onFixIntoV2: (versionId: string, stepId?: string) => void;
  onTryVersion: (versionId: string) => void;
  onNotify: (msg: string) => void;
}

export function BeforeAfterView({
  guide,
  onFixIntoV2,
  onTryVersion,
  onNotify,
}: BeforeAfterViewProps) {
  const [baseId, setBaseId] = useState(guide.versions[0]?.id ?? '');
  const [targetId, setTargetId] = useState(
    guide.versions[guide.versions.length - 1]?.id ?? '',
  );
  const [showUnchanged, setShowUnchanged] = useState(false);
  const [copiedImproved, setCopiedImproved] = useState(false);

  useEffect(() => {
    setBaseId(guide.versions[0]?.id ?? '');
    setTargetId(guide.versions[guide.versions.length - 1]?.id ?? '');
  }, [guide.id, guide.versions.length]);

  if (guide.versions.length < 2) {
    const only = guide.versions[0];
    const summary = computeVersionSummary(only, guide.runs);
    const worst = summary.worstStep;

    return (
      <div className="glass-card mx-auto max-w-xl rounded-3xl p-10 text-center space-y-4 animate-fade-in-up">
        <h2 className="font-serif text-4xl text-ink">
          Ready to make version 2?
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          {worst
            ? `Step ${worst.index + 1} gave people the most trouble. Rewrite it to create v2, and you’ll see the before & after comparison right here.`
            : 'Edit any step to save a new version, then compare before & after right here.'}
        </p>
        <button
          onClick={() => onFixIntoV2(only.id, worst?.step.id)}
          className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
        >
          <Wrench className="h-4 w-4" />
          {worst ? `Fix Step ${worst.index + 1} into v2` : 'Create version 2'}
        </button>
      </div>
    );
  }

  const baseVer =
    guide.versions.find((v) => v.id === baseId) ?? guide.versions[0];
  const targetVer =
    guide.versions.find((v) => v.id === targetId) ??
    guide.versions[guide.versions.length - 1];

  const baseSummary = computeVersionSummary(baseVer, guide.runs);
  const targetSummary = computeVersionSummary(targetVer, guide.runs);
  const allDiffs = alignVersionDiffs(baseSummary, targetSummary);
  const visibleDiffs = showUnchanged
    ? allDiffs
    : allDiffs.filter((d) => d.status !== 'unchanged');

  const hasBothRuns = baseSummary.runCount > 0 && targetSummary.runCount > 0;
  const oldLost = Math.round(baseSummary.stepLostRate * 100);
  const newLost = Math.round(targetSummary.stepLostRate * 100);
  const baseClarity = checkGuideSteps(baseVer.steps).score;
  const targetClarity = checkGuideSteps(targetVer.steps).score;

  const handleCopyImproved = async () => {
    try {
      await navigator.clipboard.writeText(
        formatGuideAsMessage(guide.title, targetVer.steps),
      );
      setCopiedImproved(true);
      onNotify(`Copied ${targetVer.label} as a clean message!`);
      setTimeout(() => setCopiedImproved(false), 2200);
    } catch {
      onNotify('Could not copy automatically.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in-up">
      {/* Selector Pill */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm">
        <select
          value={baseVer.id}
          onChange={(e) => setBaseId(e.target.value)}
          className="glass-card rounded-full px-4 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/25"
        >
          {guide.versions.map((v) => (
            <option key={v.id} value={v.id}>
              Before ({v.label})
            </option>
          ))}
        </select>
        <ArrowRight className="h-4 w-4 text-accent" />
        <select
          value={targetVer.id}
          onChange={(e) => setTargetId(e.target.value)}
          className="glass-card rounded-full px-4 py-2 text-sm font-semibold text-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
        >
          {guide.versions.map((v) => (
            <option key={v.id} value={v.id}>
              After ({v.label})
            </option>
          ))}
        </select>
      </div>

      {baseVer.id === targetVer.id && (
        <div className="glass-card-soft rounded-2xl p-4 text-center text-sm font-medium text-muted">
          Pick two different versions above to see what changed.
        </div>
      )}

      {/* Lush Gradient Outcome Hero */}
      {hasBothRuns && baseVer.id !== targetVer.id ? (
        <div className="rounded-[28px] bg-gradient-to-br from-[#047857] via-[#0d9488] to-[#4f46e5] p-6 sm:p-8 text-white shadow-[0_22px_50px_-22px_rgba(79,70,229,0.55)] text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-sm px-3.5 py-1 text-xs font-semibold">
            <TrendingDown className="h-3.5 w-3.5" />
            {baseVer.label} → {targetVer.label} impact
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl tracking-tight">
            {newLost < oldLost
              ? 'Your rewrite made it much clearer.'
              : targetSummary.avgTotalMs < baseSummary.avgTotalMs
                ? 'People finished faster.'
                : 'Here’s how the two versions compare.'}
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-2xl bg-white/18 backdrop-blur-sm border border-white/25 p-4">
              <div className="text-xs font-medium text-white/80">Confusion rate</div>
              <div className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                {oldLost}% → {newLost}%
              </div>
            </div>
            <div className="rounded-2xl bg-white/18 backdrop-blur-sm border border-white/25 p-4">
              <div className="text-xs font-medium text-white/80">Average time</div>
              <div className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                {formatDuration(baseSummary.avgTotalMs)} →{' '}
                {formatDuration(targetSummary.avgTotalMs)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/18 backdrop-blur-sm border border-white/25 p-4">
              <div className="text-xs font-medium text-white/80">Finished</div>
              <div className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                {formatPct(baseSummary.completionRate)} →{' '}
                {formatPct(targetSummary.completionRate)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/18 backdrop-blur-sm border border-white/25 p-4">
              <div className="text-xs font-medium text-white/80">Clarity check</div>
              <div className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                {baseClarity} → {targetClarity}
              </div>
            </div>
          </div>

          <div className="pt-1">
            <button
              onClick={handleCopyImproved}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#1b1830] shadow-md transition hover:scale-[1.03]"
            >
              {copiedImproved ? (
                <>
                  <Check className="h-3.5 w-3.5 text-clear" />
                  Copied {targetVer.label} message!
                </>
              ) : (
                <>
                  <MessageSquareText className="h-3.5 w-3.5 text-accent" />
                  Copy improved {targetVer.label} message
                </>
              )}
            </button>
          </div>
        </div>
      ) : !hasBothRuns ? (
        <div className="glass-card rounded-2xl border-stall-border bg-gradient-to-r from-amber-50 to-orange-50/70 p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-ink">
            <strong>{targetVer.label}</strong> hasn’t been tried yet — run through it to compare results.
          </p>
          <button
            onClick={() => onTryVersion(targetVer.id)}
            className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Try {targetVer.label}
          </button>
        </div>
      ) : null}

      {/* Side-by-Side Before & After Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-muted">
            What changed ({allDiffs.filter((d) => d.status !== 'unchanged').length} steps)
          </h3>
          <button
            onClick={() => setShowUnchanged((v) => !v)}
            className="rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-muted hover:bg-white hover:text-ink transition"
          >
            {showUnchanged ? 'Hide unchanged steps' : 'Show unchanged steps'}
          </button>
        </div>

        {visibleDiffs.length === 0 && (
          <p className="glass-card rounded-2xl p-6 text-center text-sm text-muted">
            No wording changes between {baseVer.label} and {targetVer.label}.
          </p>
        )}

        {visibleDiffs.map((item, idx) => (
          <div
            key={item.key}
            className="glass-card rounded-3xl p-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-bg border border-accent-border px-3 py-0.5 text-xs font-bold text-accent">
                Step {Math.floor(item.orderIndex) + 1 || idx + 1}
              </span>
              {item.base &&
                item.target &&
                item.base.attempts > 0 &&
                item.target.attempts > 0 && (
                  <span className="rounded-full bg-clear-bg border border-clear-border px-3 py-0.5 text-xs font-semibold text-clear tabular-nums">
                    Avg time: {formatDuration(item.base.avgMs)} →{' '}
                    {formatDuration(item.target.avgMs)}
                  </span>
                )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-lost-border bg-gradient-to-br from-rose-50 to-orange-50/40 p-4 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-lost">
                  Before ({baseVer.label})
                </span>
                <p className="text-sm font-medium leading-relaxed text-ink/85">
                  {item.base?.step.text ?? '— Did not exist —'}
                </p>
              </div>

              <div className="rounded-2xl border border-clear-border bg-gradient-to-br from-emerald-50 to-teal-50/40 p-4 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-clear">
                  After ({targetVer.label})
                </span>
                <p className="text-sm font-semibold leading-relaxed text-ink">
                  {item.target?.step.text ?? '— Removed —'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
