import { useState } from 'react';
import { ArrowRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { Guide } from '../types';
import { computeVersionSummary } from '../lib/analytics';

interface HomeViewProps {
  guides: Guide[];
  onOpenGuide: (guideId: string) => void;
  onDeleteGuide: (guideId: string) => void;
  onCreateNew: () => void;
  onResetExamples: () => void;
}

export function HomeView({
  guides,
  onOpenGuide,
  onDeleteGuide,
  onCreateNew,
  onResetExamples,
}: HomeViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:py-16 animate-fade-in-up">
      {/* Simple, friendly intro */}
      <div className="max-w-xl">
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-ink leading-[1.08]">
          Find out which step confuses people.
        </h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-muted">
          Write your instructions, share a link, and see where people slow down or get stuck. Rewrite that step and check if it got better.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper shadow-sm transition hover:bg-ink/90 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Create a guide
          </button>
        </div>
      </div>

      {/* Clean, roomy guide cards */}
      <div className="mt-12">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted">Your guides</h2>
          <button
            onClick={onResetExamples}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-subtle transition hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset examples
          </button>
        </div>

        {guides.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center space-y-4">
            <h3 className="font-serif text-2xl text-ink">No guides yet</h3>
            <p className="text-sm text-muted">
              Create your first guide, or load the 3 sample guides to explore how it works.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                onClick={onCreateNew}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper hover:bg-ink/90"
              >
                <Plus className="h-4 w-4" />
                Create a guide
              </button>
              <button
                onClick={onResetExamples}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-5 py-2.5 text-sm font-medium text-ink hover:bg-paper"
              >
                <RotateCcw className="h-4 w-4" />
                Restore examples
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {guides.map((guide) => {
              const firstVer = guide.versions[0];
              const latestVer = guide.versions[guide.versions.length - 1];
              const latestSummary = computeVersionSummary(latestVer, guide.runs);
              const firstSummary = computeVersionSummary(firstVer, guide.runs);
              const totalPeople = guide.runs.length;
              const hasTwoVersions = guide.versions.length >= 2;
              const isConfirming = confirmDeleteId === guide.id;

              // Plain-English one-line status
              let statusText = 'No one has tried this yet';
              let statusTone = 'text-subtle bg-paper';

              if (
                hasTwoVersions &&
                firstSummary.runCount > 0 &&
                latestSummary.runCount > 0
              ) {
                const oldLost = Math.round(firstSummary.stepLostRate * 100);
                const newLost = Math.round(latestSummary.stepLostRate * 100);
                statusText = `Updated to v${guide.versions.length} · confusion dropped ${oldLost}% → ${newLost}%`;
                statusTone = 'text-clear bg-clear-bg';
              } else if (
                latestSummary.worstStep &&
                latestSummary.worstStep.lostCount > 0
              ) {
                statusText = `Step ${latestSummary.worstStep.index + 1} confuses most people`;
                statusTone = 'text-lost bg-lost-bg';
              } else if (latestSummary.runCount > 0) {
                statusText = `Tried by ${totalPeople} ${totalPeople === 1 ? 'person' : 'people'}`;
                statusTone = 'text-clear bg-clear-bg';
              }

              return (
                <div
                  key={guide.id}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_3px_rgba(20,20,19,0.03)] transition hover:border-line-strong hover:shadow-md"
                >
                  <button
                    onClick={() => onOpenGuide(guide.id)}
                    className="flex-1 text-left space-y-2 min-w-0 focus:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-lg font-semibold text-ink group-hover:text-accent transition">
                        {guide.title}
                      </h3>
                      {guide.isSample && (
                        <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs text-subtle">
                          Example
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-muted">
                      {latestVer.steps.length} steps ·{' '}
                      {totalPeople === 0
                        ? 'Not tested yet'
                        : `${totalPeople} ${totalPeople === 1 ? 'person' : 'people'} tried it`}
                    </p>

                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${statusTone}`}
                    >
                      {statusText}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center justify-between sm:justify-end gap-2">
                    {isConfirming ? (
                      <div className="flex items-center gap-2 animate-fade-in-up">
                        <span className="text-xs text-muted">Delete?</span>
                        <button
                          onClick={() => {
                            onDeleteGuide(guide.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-full bg-lost px-3 py-1.5 text-xs font-semibold text-white hover:bg-lost/90"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => setConfirmDeleteId(guide.id)}
                          title="Delete guide"
                          aria-label={`Delete ${guide.title}`}
                          className="rounded-full p-2 text-subtle transition hover:bg-lost-bg hover:text-lost sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onOpenGuide(guide.id)}
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted transition hover:bg-paper hover:text-ink"
                        >
                          Open
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tiny 3-step explanation at the bottom */}
      <div className="mt-14 grid grid-cols-1 gap-6 border-t border-line pt-8 sm:grid-cols-3">
        <div>
          <div className="text-sm font-semibold text-ink">1. Write your steps</div>
          <p className="mt-1 text-sm text-muted leading-relaxed">
            Paste any set of directions or checklist. We break it into clear steps.
          </p>
        </div>
        <div>
          <div className="text-sm font-semibold text-ink">2. Let someone try it</div>
          <p className="mt-1 text-sm text-muted leading-relaxed">
            They see one step at a time and tap “Got it” or “I’m confused.”
          </p>
        </div>
        <div>
          <div className="text-sm font-semibold text-ink">3. Fix the tricky part</div>
          <p className="mt-1 text-sm text-muted leading-relaxed">
            See exactly where they paused, rewrite that step, and compare before &amp; after.
          </p>
        </div>
      </div>
    </div>
  );
}
