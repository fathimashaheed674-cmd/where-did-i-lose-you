import { useEffect, useState } from 'react';
import { ArrowRight, Play, Wrench } from 'lucide-react';
import type { Guide } from '../types';
import {
  alignVersionDiffs,
  computeVersionSummary,
  formatDuration,
  formatPct,
} from '../lib/analytics';

interface BeforeAfterViewProps {
  guide: Guide;
  onFixIntoV2: (versionId: string, stepId?: string) => void;
  onTryVersion: (versionId: string) => void;
}

export function BeforeAfterView({
  guide,
  onFixIntoV2,
  onTryVersion,
}: BeforeAfterViewProps) {
  const [baseId, setBaseId] = useState(guide.versions[0]?.id ?? '');
  const [targetId, setTargetId] = useState(
    guide.versions[guide.versions.length - 1]?.id ?? '',
  );
  const [showUnchanged, setShowUnchanged] = useState(false);

  useEffect(() => {
    setBaseId(guide.versions[0]?.id ?? '');
    setTargetId(guide.versions[guide.versions.length - 1]?.id ?? '');
  }, [guide.id, guide.versions.length]);

  // Single version friendly prompt
  if (guide.versions.length < 2) {
    const only = guide.versions[0];
    const summary = computeVersionSummary(only, guide.runs);
    const worst = summary.worstStep;

    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center space-y-4 animate-fade-in-up">
        <h2 className="font-serif text-3xl text-ink">
          Ready to make version 2?
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          {worst
            ? `Step ${worst.index + 1} gave people the most trouble. Rewrite it to create v2, and you’ll see the before & after comparison right here.`
            : 'Edit any step to save a new version, then compare before & after right here.'}
        </p>
        <button
          onClick={() => onFixIntoV2(only.id, worst?.step.id)}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper hover:bg-ink/90"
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

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in-up">
      {/* Simple selector */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        <select
          value={baseVer.id}
          onChange={(e) => setBaseId(e.target.value)}
          className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium text-ink focus:border-accent focus:outline-none"
        >
          {guide.versions.map((v) => (
            <option key={v.id} value={v.id}>
              Before ({v.label})
            </option>
          ))}
        </select>
        <ArrowRight className="h-4 w-4 text-subtle" />
        <select
          value={targetVer.id}
          onChange={(e) => setTargetId(e.target.value)}
          className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium text-ink focus:border-accent focus:outline-none"
        >
          {guide.versions.map((v) => (
            <option key={v.id} value={v.id}>
              After ({v.label})
            </option>
          ))}
        </select>
      </div>

      {/* Notice when same version is selected */}
      {baseVer.id === targetVer.id && (
        <div className="rounded-2xl border border-line bg-paper p-4 text-center text-sm text-muted">
          Pick two different versions above to see what changed.
        </div>
      )}

      {/* Big Friendly Outcome Card */}
      {hasBothRuns && baseVer.id !== targetVer.id ? (
        <div className="rounded-3xl border border-clear-border bg-clear-bg/70 p-6 sm:p-8 text-center space-y-4">
          <h2 className="font-serif text-3xl text-ink">
            {newLost < oldLost
              ? 'Your rewrite made it much clearer.'
              : targetSummary.avgTotalMs < baseSummary.avgTotalMs
                ? 'People finished faster.'
                : 'Here’s how the two versions compare.'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-2xl bg-surface/80 p-4">
              <div className="text-xs text-muted">Confusion rate</div>
              <div className="mt-1 text-lg font-semibold text-ink">
                {oldLost}% → <span className="text-clear">{newLost}%</span>
              </div>
            </div>
            <div className="rounded-2xl bg-surface/80 p-4">
              <div className="text-xs text-muted">Average time</div>
              <div className="mt-1 text-lg font-semibold text-ink">
                {formatDuration(baseSummary.avgTotalMs)} →{' '}
                <span className="text-clear">
                  {formatDuration(targetSummary.avgTotalMs)}
                </span>
              </div>
            </div>
            <div className="rounded-2xl bg-surface/80 p-4">
              <div className="text-xs text-muted">Finished</div>
              <div className="mt-1 text-lg font-semibold text-ink">
                {formatPct(baseSummary.completionRate)} →{' '}
                <span className="text-clear">
                  {formatPct(targetSummary.completionRate)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : !hasBothRuns ? (
        <div className="rounded-2xl border border-stall-border bg-stall-bg p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink">
            <strong>{targetVer.label}</strong> hasn’t been tried yet — run through it to compare results.
          </p>
          <button
            onClick={() => onTryVersion(targetVer.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-paper"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Try {targetVer.label}
          </button>
        </div>
      ) : null}

      {/* Clean Side-by-Side Before & After Boxes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-medium text-muted">
            What changed ({allDiffs.filter((d) => d.status !== 'unchanged').length} steps)
          </h3>
          <button
            onClick={() => setShowUnchanged((v) => !v)}
            className="text-xs font-medium text-subtle hover:text-ink underline underline-offset-4"
          >
            {showUnchanged ? 'Hide unchanged steps' : 'Show unchanged steps'}
          </button>
        </div>

        {visibleDiffs.length === 0 && (
          <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-muted">
            No wording changes between {baseVer.label} and {targetVer.label}.
          </p>
        )}

        {visibleDiffs.map((item, idx) => (
          <div
            key={item.key}
            className="rounded-2xl border border-line bg-surface p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">
                Step {Math.floor(item.orderIndex) + 1 || idx + 1}
              </span>
              {item.base &&
                item.target &&
                item.base.attempts > 0 &&
                item.target.attempts > 0 && (
                  <span className="text-xs font-medium text-clear">
                    Avg time: {formatDuration(item.base.avgMs)} →{' '}
                    {formatDuration(item.target.avgMs)}
                  </span>
                )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Before */}
              <div className="rounded-xl bg-lost-bg/60 p-4 space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-lost">
                  Before ({baseVer.label})
                </span>
                <p className="text-sm leading-relaxed text-ink/85">
                  {item.base?.step.text ?? '— Did not exist —'}
                </p>
              </div>

              {/* After */}
              <div className="rounded-xl bg-clear-bg/70 p-4 space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-clear">
                  After ({targetVer.label})
                </span>
                <p className="text-sm leading-relaxed text-ink">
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
