import type {
  ConfusionReason,
  GuideStep,
  GuideVersion,
  StepEvent,
  TestRun,
} from '../types';

export type StepHealth = 'clear' | 'warn' | 'critical' | 'untested';

export interface StepNote {
  readerLabel: string;
  source: TestRun['source'];
  reason?: ConfusionReason;
  note: string;
  durationMs: number;
  status: StepEvent['status'];
}

export interface StepMetrics {
  step: GuideStep;
  index: number;
  attempts: number;
  doneCount: number;
  lostCount: number;
  droppedCount: number;
  silentStallCount: number;
  /** Fraction of attempts that tapped "I'm lost here" (0..1) */
  lostRate: number;
  /** Fraction of attempts that dropped off here (0..1) */
  dropRate: number;
  /** Fraction of attempts that finished without tapping lost but lingered over threshold */
  silentStallRate: number;
  /** Fraction of clean fast passes (0..1) */
  clearRate: number;
  avgMs: number;
  medianMs: number;
  maxMs: number;
  health: StepHealth;
  reasons: Partial<Record<ConfusionReason, number>>;
  topReason: ConfusionReason | null;
  notes: StepNote[];
  /** Composite confusion score (0..100) for ranking bottlenecks */
  frictionScore: number;
}

export interface VersionSummary {
  version: GuideVersion;
  runs: TestRun[];
  runCount: number;
  completedCount: number;
  completionRate: number;
  avgTotalMs: number;
  medianTotalMs: number;
  /** Share of all step attempts where reader tapped "I'm lost here" */
  stepLostRate: number;
  /** Share of runs that hit at least one "I'm lost here" */
  runsWithConfusionRate: number;
  silentStallStepsCount: number;
  totalLostTaps: number;
  baselineMedianMs: number;
  stallThresholdMs: number;
  stepMetrics: StepMetrics[];
  worstStep: StepMetrics | null;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0s';
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return sec === 0 ? `${min}m` : `${min}m ${sec}s`;
}

export function formatPct(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

export function computeVersionSummary(
  version: GuideVersion,
  allRuns: TestRun[],
  stallMultiplier = 2.0,
): VersionSummary {
  const runs = allRuns.filter((r) => r.versionId === version.id);
  const runCount = runs.length;

  // Baseline median from completed step timings (excluding extreme outliers naturally via median)
  const doneDurations: number[] = [];
  for (const run of runs) {
    for (const ev of run.events) {
      if (ev.status === 'done' && ev.durationMs > 0) {
        doneDurations.push(ev.durationMs);
      }
    }
  }

  const baselineMedianMs = doneDurations.length > 0 ? median(doneDurations) : 8000;
  // A step is a "silent stall" if done duration exceeds max(14s, baseline * multiplier)
  const stallThresholdMs = Math.max(
    14000,
    Math.round(baselineMedianMs * stallMultiplier),
  );

  let totalAttempts = 0;
  let totalLostTaps = 0;
  let silentStallStepsCount = 0;

  const stepMetrics: StepMetrics[] = version.steps.map((step, index) => {
    let attempts = 0;
    let doneCount = 0;
    let lostCount = 0;
    let droppedCount = 0;
    let silentStallCount = 0;
    const durations: number[] = [];
    const reasons: Partial<Record<ConfusionReason, number>> = {};
    const notes: StepNote[] = [];

    for (const run of runs) {
      const ev = run.events.find((e) => e.stepId === step.id);
      if (!ev) continue;
      attempts++;
      durations.push(ev.durationMs);

      if (ev.status === 'lost') {
        lostCount++;
        if (ev.reason) {
          reasons[ev.reason] = (reasons[ev.reason] ?? 0) + 1;
        }
      } else if (ev.status === 'dropped') {
        droppedCount++;
      } else {
        doneCount++;
        if (ev.durationMs >= stallThresholdMs) {
          silentStallCount++;
        }
      }

      if (ev.note && ev.note.trim()) {
        notes.push({
          readerLabel: run.readerLabel,
          source: run.source,
          reason: ev.reason,
          note: ev.note.trim(),
          durationMs: ev.durationMs,
          status: ev.status,
        });
      }
    }

    totalAttempts += attempts;
    totalLostTaps += lostCount;

    const lostRate = attempts > 0 ? lostCount / attempts : 0;
    const dropRate = attempts > 0 ? droppedCount / attempts : 0;
    const silentStallRate = attempts > 0 ? silentStallCount / attempts : 0;
    const clearCount = Math.max(0, doneCount - silentStallCount);
    const clearRate = attempts > 0 ? clearCount / attempts : 0;

    const avgMs =
      durations.length > 0
        ? durations.reduce((a, b) => a + b, 0) / durations.length
        : 0;
    const medMs = median(durations);
    const maxMs = durations.length > 0 ? Math.max(...durations) : 0;

    if (silentStallRate >= 0.25) {
      silentStallStepsCount++;
    }

    let health: StepHealth = 'untested';
    if (attempts > 0) {
      if (lostRate >= 0.35 || dropRate >= 0.25) {
        health = 'critical';
      } else if (lostRate >= 0.14 || silentStallRate >= 0.28 || dropRate > 0) {
        health = 'warn';
      } else {
        health = 'clear';
      }
    }

    let topReason: ConfusionReason | null = null;
    let topCount = 0;
    for (const [k, v] of Object.entries(reasons) as [ConfusionReason, number][]) {
      if (v > topCount) {
        topCount = v;
        topReason = k;
      }
    }

    const frictionScore = Math.min(
      100,
      Math.round(lostRate * 65 + dropRate * 75 + silentStallRate * 35),
    );

    return {
      step,
      index,
      attempts,
      doneCount,
      lostCount,
      droppedCount,
      silentStallCount,
      lostRate,
      dropRate,
      silentStallRate,
      clearRate,
      avgMs,
      medianMs: medMs,
      maxMs,
      health,
      reasons,
      topReason,
      notes,
      frictionScore,
    };
  });

  const completedRuns = runs.filter((r) => r.completed);
  const completedCount = completedRuns.length;
  const completionRate = runCount > 0 ? completedCount / runCount : 0;

  const totalDurations = completedRuns.map((r) => r.totalMs);
  const avgTotalMs =
    totalDurations.length > 0
      ? totalDurations.reduce((a, b) => a + b, 0) / totalDurations.length
      : runs.length > 0
        ? runs.reduce((a, r) => a + r.totalMs, 0) / runs.length
        : 0;
  const medianTotalMs = median(
    totalDurations.length > 0 ? totalDurations : runs.map((r) => r.totalMs),
  );

  const runsWithConfusion = runs.filter((r) =>
    r.events.some((e) => e.status === 'lost' || e.status === 'dropped'),
  ).length;

  const worstStep =
    stepMetrics.length > 0 && runCount > 0
      ? [...stepMetrics].sort(
          (a, b) => b.frictionScore - a.frictionScore || b.avgMs - a.avgMs,
        )[0]
      : null;

  return {
    version,
    runs,
    runCount,
    completedCount,
    completionRate,
    avgTotalMs,
    medianTotalMs,
    stepLostRate: totalAttempts > 0 ? totalLostTaps / totalAttempts : 0,
    runsWithConfusionRate: runCount > 0 ? runsWithConfusion / runCount : 0,
    silentStallStepsCount,
    totalLostTaps,
    baselineMedianMs,
    stallThresholdMs,
    stepMetrics,
    worstStep: worstStep && worstStep.attempts > 0 ? worstStep : null,
  };
}

export interface AlignedStepDiff {
  key: string;
  orderIndex: number;
  base: StepMetrics | null;
  target: StepMetrics | null;
  status: 'unchanged' | 'modified' | 'added' | 'removed';
  lostRateDelta: number | null;
  avgMsDelta: number | null;
  silentStallDelta: number | null;
}

export function alignVersionDiffs(
  baseSummary: VersionSummary,
  targetSummary: VersionSummary,
): AlignedStepDiff[] {
  const result: AlignedStepDiff[] = [];
  const usedTargetIds = new Set<string>();

  baseSummary.stepMetrics.forEach((baseMetric, idx) => {
    const exact = targetSummary.stepMetrics.find(
      (t) => t.step.id === baseMetric.step.id,
    );
    if (exact) {
      usedTargetIds.add(exact.step.id);
      const changed = baseMetric.step.text.trim() !== exact.step.text.trim();
      result.push({
        key: exact.step.id,
        orderIndex: idx,
        base: baseMetric,
        target: exact,
        status: changed ? 'modified' : 'unchanged',
        lostRateDelta:
          baseMetric.attempts > 0 && exact.attempts > 0
            ? exact.lostRate - baseMetric.lostRate
            : null,
        avgMsDelta:
          baseMetric.attempts > 0 && exact.attempts > 0
            ? exact.avgMs - baseMetric.avgMs
            : null,
        silentStallDelta:
          baseMetric.attempts > 0 && exact.attempts > 0
            ? exact.silentStallRate - baseMetric.silentStallRate
            : null,
      });
    } else {
      result.push({
        key: `removed-${baseMetric.step.id}`,
        orderIndex: idx,
        base: baseMetric,
        target: null,
        status: 'removed',
        lostRateDelta: null,
        avgMsDelta: null,
        silentStallDelta: null,
      });
    }
  });

  targetSummary.stepMetrics.forEach((targetMetric, idx) => {
    if (!usedTargetIds.has(targetMetric.step.id)) {
      result.push({
        key: `added-${targetMetric.step.id}`,
        orderIndex: idx + 0.5,
        base: null,
        target: targetMetric,
        status: 'added',
        lostRateDelta: null,
        avgMsDelta: null,
        silentStallDelta: null,
      });
    }
  });

  return result;
}
