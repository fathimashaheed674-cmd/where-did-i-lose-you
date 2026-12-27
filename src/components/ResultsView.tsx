import { useState } from 'react';
import {
  ChevronDown,
  Play,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import type { Guide, GuideVersion, TestRun } from '../types';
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
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center space-y-4 animate-fade-in-up">
        <h2 className="font-serif text-3xl text-ink">No results yet</h2>
        <p className="text-sm text-muted">
          Try stepping through <strong>{activeVersion.label}</strong> yourself — or send the link from the Steps tab to a friend.
        </p>
        <button
          onClick={onTryIt}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper hover:bg-ink/90"
        >
          <Play className="h-4 w-4 fill-current" />
          Try it now
        </button>
      </div>
    );
  }

  // Plain-English takeaway sentence
  const hasBigProblem =
    worst && (worst.lostCount > 0 || worst.droppedCount > 0 || worst.silentStallCount > 0);
  const headline = hasBigProblem
    ? worst.lostCount + worst.droppedCount > 0
      ? `Most people got stuck on Step ${worst.index + 1}.`
      : `Step ${worst.index + 1} slowed people down.`
    : 'Everyone sailed right through!';

  const subline = hasBigProblem
    ? worst.lostCount + worst.droppedCount > 0
      ? `${worst.lostCount + worst.droppedCount} of ${worst.attempts} people hit a snag here and took about ${formatDuration(worst.avgMs)}.`
      : `Nobody tapped “I’m confused,” but ${worst.silentStallCount} of ${worst.attempts} people paused much longer than usual here (~${formatDuration(worst.avgMs)}).`
    : `All ${summary.runCount} people finished cleanly with no big snags.`;

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in-up">
      {/* Version toggle (only shown when more than 1 version exists) */}
      {guide.versions.length >= 2 && (
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-line bg-surface p-1">
            {guide.versions.map((ver) => {
              const count = guide.runs.filter((r) => r.versionId === ver.id).length;
              return (
                <button
                  key={ver.id}
                  onClick={() => onSelectVersion(ver.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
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

      {/* ONE Big Plain-English Takeaway Card */}
      <div
        className={`rounded-3xl border p-6 sm:p-8 ${
          hasBigProblem && worst.lostCount + worst.droppedCount > 0
            ? 'border-lost-border bg-lost-bg/60'
            : hasBigProblem
              ? 'border-stall-border bg-stall-bg/70'
              : 'border-clear-border bg-clear-bg/70'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl tracking-tight text-ink">
              {headline}
            </h2>
            <p className="text-sm leading-relaxed text-ink/75">{subline}</p>
          </div>

          {hasBigProblem && worst && (
            <button
              onClick={() => onEditStep(worst.step.id, activeVersion.id)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper transition hover:bg-ink/90"
            >
              <Wrench className="h-4 w-4" />
              Fix Step {worst.index + 1}
            </button>
          )}
        </div>

        {/* Simple 3-Number Summary */}
        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-ink/10 pt-5">
          <div>
            <div className="text-xs text-muted">Finished</div>
            <div className="mt-0.5 text-lg font-semibold text-ink">
              {summary.completedCount} of {summary.runCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted">Avg. time</div>
            <div className="mt-0.5 text-lg font-semibold text-ink">
              {formatDuration(summary.avgTotalMs)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted">Hit confusion</div>
            <div className="mt-0.5 text-lg font-semibold text-ink">
              {formatPct(summary.runsWithConfusionRate)}
            </div>
          </div>
        </div>
      </div>

      {/* Combined Step-by-Step Breakdown (one clean card per step!) */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted px-1">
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
              ? 'bg-lost'
              : m.silentStallCount > 0
                ? 'bg-stall'
                : 'bg-clear';

          const badgeColor =
            problemCount > 0
              ? 'text-lost bg-lost-bg'
              : m.silentStallCount > 0
                ? 'text-stall bg-stall-bg'
                : 'text-clear bg-clear-bg';

          // Visual fill represents share of people who struggled (or full subtle bar if smooth)
          const strugglePct =
            m.attempts > 0
              ? Math.round(
                  ((problemCount + m.silentStallCount) / m.attempts) * 100,
                )
              : 0;

          return (
            <div
              key={m.step.id}
              className="rounded-2xl border border-line bg-surface p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      problemCount > 0
                        ? 'bg-lost text-white'
                        : m.silentStallCount > 0
                          ? 'bg-stall text-white'
                          : 'bg-paper text-muted'
                    }`}
                  >
                    {m.index + 1}
                  </span>
                  <p className="text-[15px] leading-relaxed text-ink">
                    {m.step.text}
                  </p>
                </div>

                <button
                  onClick={() => onEditStep(m.step.id, activeVersion.id)}
                  className="shrink-0 text-xs font-medium text-muted hover:text-ink underline underline-offset-4"
                >
                  Edit
                </button>
              </div>

              {/* Simple Status Row + Visual Bar */}
              <div className="pl-9 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-0.5 font-medium ${badgeColor}`}>
                    {statusLabel}
                  </span>
                  <span className="text-subtle">
                    avg {formatDuration(m.avgMs)}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{
                      width: `${
                        problemCount > 0 || m.silentStallCount > 0
                          ? Math.max(10, strugglePct)
                          : 100
                      }%`,
                      opacity:
                        problemCount > 0 || m.silentStallCount > 0 ? 1 : 0.35,
                    }}
                  />
                </div>
              </div>

              {/* Friendly Reader Quotes */}
              {m.notes.length > 0 && (
                <div className="pl-9 pt-1 space-y-1.5">
                  {m.notes.map((n, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-paper px-3.5 py-2 text-xs text-ink/85"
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

      {/* Quiet collapsed section for less-common tools */}
      <div className="pt-2">
        <button
          onClick={() => setShowMore((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-subtle hover:text-ink"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`}
          />
          More options (add a friend’s result or remove a run)
        </button>

        {showMore && (
          <div className="mt-3 rounded-2xl border border-line bg-surface p-5 space-y-5 animate-fade-in-up">
            {/* Import friend's result link */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-sm font-medium text-ink">
                <Upload className="h-4 w-4 text-accent" />
                Add a friend’s result link
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste the link your friend sent back..."
                  className="flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                />
                <button
                  onClick={handleImport}
                  className="rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent/90"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Individual runs list */}
            <div className="space-y-2 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-muted">
                  People who tried {activeVersion.label}
                </div>
                {sampleRunsCount > 0 && (
                  <button
                    onClick={onClearSampleRuns}
                    className="text-xs font-medium text-lost hover:underline underline-offset-4"
                  >
                    Clear {sampleRunsCount} example {sampleRunsCount === 1 ? 'run' : 'runs'}
                  </button>
                )}
              </div>
              <div className="divide-y divide-line">
                {summary.runs.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <div>
                      <span className="font-medium text-ink">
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
                      className="rounded p-1 text-subtle hover:bg-lost-bg hover:text-lost"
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
