import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Play,
  Printer,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  CONFUSION_REASONS,
  type ConfusionReason,
  type Guide,
  type GuideVersion,
  type TestRun,
} from '../types';
import {
  computeVersionSummary,
  formatDuration,
  formatPct,
} from '../lib/analytics';
import { decodeSharedResult } from '../lib/codec';

interface ResultsViewProps {
  guide: Guide;
  activeVersion: GuideVersion;
  onSelectVersion: (versionId: string) => void;
  onEditStep: (stepId: string, versionId: string) => void;
  onTryIt: () => void;
  onImportRun: (run: TestRun, versionId: string) => void;
  onDeleteRun: (runId: string) => void;
  onClearSampleRuns: () => void;
  onNotify: (msg: string) => void;
}

export function ResultsView({
  guide,
  activeVersion,
  onSelectVersion,
  onEditStep,
  onTryIt,
  onImportRun,
  onDeleteRun,
  onClearSampleRuns,
  onNotify,
}: ResultsViewProps) {
  const [showMore, setShowMore] = useState(false);
  const [importText, setImportText] = useState('');

  const summary = computeVersionSummary(activeVersion, guide.runs);
  const worst = summary.worstStep;
  const sampleRunsCount = guide.runs.filter((r) => r.source === 'sample').length;

  // Tally overall confusion reasons across all steps
  const reasonTotals: Partial<Record<ConfusionReason, number>> = {};
  for (const m of summary.stepMetrics) {
    for (const [k, v] of Object.entries(m.reasons) as [ConfusionReason, number][]) {
      reasonTotals[k] = (reasonTotals[k] ?? 0) + v;
    }
  }
  const topReasons = (Object.entries(reasonTotals) as [ConfusionReason, number][]).sort(
    (a, b) => b[1] - a[1],
  );

  const handleImport = () => {
    const decoded = decodeSharedResult(importText);
    if (!decoded) {
      onNotify('That doesn’t look like a valid result link.');
      return;
    }
    const targetVer =
      guide.versions.find((v) => v.id === decoded.vid) ?? activeVersion;
    const isDup = guide.runs.some(
      (r) =>
        r.versionId === targetVer.id &&
        r.createdAt === decoded.createdAt &&
        r.totalMs === decoded.totalMs,
    );
    if (isDup) {
      onNotify(`Already added ${decoded.readerLabel}’s results.`);
      setImportText('');
      return;
    }
    onImportRun(
      {
        id: `imp-${Date.now().toString(36)}`,
        versionId: targetVer.id,
        readerLabel: decoded.readerLabel,
        source: 'imported',
        completed: decoded.completed,
        totalMs: decoded.totalMs,
        createdAt: decoded.createdAt,
        events: decoded.events,
      },
      targetVer.id,
    );
    setImportText('');
    onNotify(`Added ${decoded.readerLabel}’s run to ${targetVer.label}.`);
  };

  if (summary.runCount === 0) {
    return (
      <div className="editorial-card mx-auto max-w-xl rounded-2xl p-10 text-center space-y-4 animate-fade-in-up">
        <h2 className="font-serif text-3xl font-bold text-ink">No results yet</h2>
        <p className="text-sm text-muted">
          Try stepping through <strong>{activeVersion.label}</strong> yourself — or send the link from the Steps tab to a friend.
        </p>
        <button
          onClick={onTryIt}
          className="btn-terracotta inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
        >
          <Play className="h-4 w-4 fill-current" />
          Try it now
        </button>
      </div>
    );
  }

  const hasBigProblem =
    worst &&
    (worst.lostCount > 0 || worst.droppedCount > 0 || worst.silentStallCount > 0);
  const isLostProblem =
    hasBigProblem && worst.lostCount + worst.droppedCount > 0;

  const headline = hasBigProblem
    ? isLostProblem
      ? `Most people got stuck on Step ${worst.index + 1}.`
      : `Step ${worst.index + 1} slowed people down.`
    : 'Everyone sailed right through!';

  const subline = hasBigProblem
    ? isLostProblem
      ? `${worst.lostCount + worst.droppedCount} of ${worst.attempts} people hit a snag here and took about ${formatDuration(worst.avgMs)}.`
      : `Nobody tapped “I’m confused,” but ${worst.silentStallCount} of ${worst.attempts} people paused much longer than usual here (~${formatDuration(worst.avgMs)}).`
    : `All ${summary.runCount} people finished cleanly with no big snags.`;

  // Warm editorial banner colors (matching linen + terracotta + sage aesthetic)
  const heroTone = isLostProblem
    ? 'bg-accent text-white'
    : hasBigProblem
      ? 'bg-[#92400e] text-white'
      : 'bg-clear text-white';

  const HeroIcon = isLostProblem
    ? AlertCircle
    : hasBigProblem
      ? Clock
      : CheckCircle2;

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in-up">
      {/* Version toggle */}
      {guide.versions.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="editorial-card inline-flex rounded-full p-1">
            {guide.versions.map((ver) => {
              const count = guide.runs.filter((r) => r.versionId === ver.id).length;
              return (
                <button
                  key={ver.id}
                  onClick={() => onSelectVersion(ver.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    ver.id === activeVersion.id
                      ? 'bg-ink text-paper'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {ver.label} ({count})
                </button>
              );
            })}
          </div>
          {activeVersion.note && (
            <span className="hidden sm:inline text-xs text-subtle truncate">
              {activeVersion.note}
            </span>
          )}
        </div>
      )}

      {/* Editorial Takeaway Card */}
      <div className={`rounded-3xl p-6 sm:p-8 shadow-sm ${heroTone}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-white">
              <HeroIcon className="h-3.5 w-3.5" />
              Version {activeVersion.label} summary
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-[-0.02em] leading-tight">
              {headline}
            </h2>
            <p className="text-sm leading-relaxed text-white/90 max-w-md">
              {subline}
            </p>
          </div>

          {hasBigProblem && worst && (
            <button
              onClick={() => onEditStep(worst.step.id, activeVersion.id)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-paper px-5 py-3 text-sm font-semibold text-ink shadow-sm transition hover:bg-white"
            >
              <Wrench className="h-4 w-4 text-accent" />
              Fix Step {worst.index + 1}
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3">
            <div className="text-[11px] font-medium text-white/80">Finished</div>
            <div className="mt-0.5 text-lg sm:text-xl font-bold tabular-nums">
              {summary.completedCount} of {summary.runCount}
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3">
            <div className="text-[11px] font-medium text-white/80">Avg. time</div>
            <div className="mt-0.5 text-lg sm:text-xl font-bold tabular-nums">
              {formatDuration(summary.avgTotalMs)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3">
            <div className="text-[11px] font-medium text-white/80">Hit confusion</div>
            <div className="mt-0.5 text-lg sm:text-xl font-bold tabular-nums">
              {formatPct(summary.runsWithConfusionRate)}
            </div>
          </div>
        </div>
      </div>

      {/* Top confusion reasons mini-strip */}
      {topReasons.length > 0 && (
        <div className="editorial-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-subtle mr-1">
            Why people got stuck
          </span>
          {topReasons.map(([key, count]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-full bg-paper border border-line px-3 py-1 text-xs font-medium text-ink"
            >
              <span>{CONFUSION_REASONS[key].label}</span>
              <span className="rounded-full bg-accent-bg px-1.5 text-[11px] font-bold text-accent tabular-nums">
                {count}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Step-by-Step Breakdown */}
      <div className="space-y-3">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-subtle px-1">
          Every step, in order
        </h3>

        {summary.stepMetrics.map((m) => {
          const problemCount = m.lostCount + m.droppedCount;
          const statusLabel =
            m.attempts === 0
              ? 'Not reached yet'
              : problemCount > 0
                ? `${problemCount} of ${m.attempts} got confused`
                : m.silentStallCount > 0
                  ? `${m.silentStallCount} paused longer than usual`
                  : 'Smooth';

          const barColor =
            problemCount > 0
              ? 'bg-accent'
              : m.silentStallCount > 0
                ? 'bg-stall'
                : 'bg-clear';

          const badgeColor =
            problemCount > 0
              ? 'text-accent bg-accent-bg border-accent-border'
              : m.silentStallCount > 0
                ? 'text-stall bg-stall-bg border-stall-border'
                : 'text-clear bg-clear-bg border-clear-border';

          const numBadge =
            problemCount > 0
              ? 'bg-accent text-white'
              : m.silentStallCount > 0
                ? 'bg-stall text-white'
                : 'bg-clear text-white';

          const strugglePct =
            m.attempts > 0
              ? Math.round(
                  ((problemCount + m.silentStallCount) / m.attempts) * 100,
                )
              : 0;

          return (
            <div
              key={m.step.id}
              className="editorial-card editorial-card-hover rounded-2xl p-5 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${numBadge}`}
                  >
                    {m.index + 1}
                  </span>
                  <p className="text-[15px] font-medium leading-relaxed text-ink">
                    {m.step.text}
                  </p>
                </div>

                <button
                  onClick={() => onEditStep(m.step.id, activeVersion.id)}
                  className="shrink-0 rounded-lg border border-line bg-paper px-3 py-1 text-xs font-medium text-muted hover:bg-paper-deep hover:text-ink transition"
                >
                  Edit
                </button>
              </div>

              <div className="pl-9 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-semibold ${badgeColor}`}
                  >
                    {statusLabel}
                  </span>
                  <span className="font-medium text-subtle tabular-nums">
                    avg {formatDuration(m.avgMs)}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-paper-deep">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{
                      width: `${
                        problemCount > 0 || m.silentStallCount > 0
                          ? Math.max(12, strugglePct)
                          : 100
                      }%`,
                      opacity:
                        problemCount > 0 || m.silentStallCount > 0 ? 1 : 0.4,
                    }}
                  />
                </div>
              </div>

              {m.notes.length > 0 && (
                <div className="pl-9 pt-1 space-y-2">
                  {m.notes.map((n, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-xs text-ink/90"
                    >
                      <span className="font-semibold text-ink">
                        {n.readerLabel}:
                      </span>{' '}
                      “{n.note}”
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quiet collapsed section */}
      <div className="pt-2">
        <button
          onClick={() => setShowMore((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-subtle hover:bg-paper-deep hover:text-ink transition"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`}
          />
          More options (add a friend’s result, print, or remove runs)
        </button>

        {showMore && (
          <div className="editorial-card mt-3 rounded-2xl p-5 space-y-5 animate-fade-in-up">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Upload className="h-4 w-4 text-accent" />
                Add a friend’s result link
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste the link your friend sent back..."
                  className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-subtle focus:border-accent focus:bg-white focus:outline-none"
                />
                <button
                  onClick={handleImport}
                  className="btn-ink rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-muted">
                  People who tried {activeVersion.label}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline underline-offset-4"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / PDF
                  </button>
                  {sampleRunsCount > 0 && (
                    <button
                      onClick={onClearSampleRuns}
                      className="text-xs font-semibold text-lost hover:underline underline-offset-4"
                    >
                      Clear {sampleRunsCount} example {sampleRunsCount === 1 ? 'run' : 'runs'}
                    </button>
                  )}
                </div>
              </div>
              <div className="divide-y divide-line/80">
                {summary.runs.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-ink">
                        {run.readerLabel}
                      </span>
                      <span className="ml-2 text-subtle">
                        {formatDuration(run.totalMs)}
                        {run.source === 'sample'
                          ? ' · example'
                          : run.source === 'imported'
                            ? ' · from link'
                            : ''}
                      </span>
                    </div>
                    <button
                      onClick={() => onDeleteRun(run.id)}
                      className="rounded-lg p-1 text-subtle hover:bg-lost-bg hover:text-lost transition"
                      title="Delete run"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
