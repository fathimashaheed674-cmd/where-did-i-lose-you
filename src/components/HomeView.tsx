import { useState } from 'react';
import {
  ArrowRight,
  Copy,
  ExternalLink,
  Plus,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Guide } from '../types';
import { encodeSharedGuideUrl } from '../lib/codec';

type GuideTab = 'steps' | 'try' | 'results' | 'compare';

interface HomeViewProps {
  guides: Guide[];
  onOpenGuide: (guideId: string, initialTab?: GuideTab) => void;
  onDeleteGuide: (guideId: string) => void;
  onCreateNew: () => void;
  onResetExamples: () => void;
  onNotify: (msg: string) => void;
}

export function HomeView({
  guides,
  onOpenGuide,
  onDeleteGuide,
  onCreateNew,
  onResetExamples,
  onNotify,
}: HomeViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCopyShare = async (guide: Guide) => {
    const ver = guide.versions[guide.versions.length - 1];
    const url = encodeSharedGuideUrl({
      v: 1,
      gid: guide.id,
      vid: ver.id,
      vlabel: ver.label,
      title: guide.title,
      description: guide.description,
      steps: ver.steps,
    });
    try {
      await navigator.clipboard.writeText(url);
      onNotify(`Copied share link for "${guide.title}".`);
    } catch {
      onNotify('Open the test to copy its share link.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-20 animate-fade-in-up">
      {/* Exact warm editorial hero from the reference */}
      <div className="max-w-xl">
        <div className="mb-5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Usability testing, for humans
        </div>

        <h1 className="font-serif text-[52px] sm:text-[72px] font-bold tracking-[-0.03em] text-ink leading-[0.98]">
          Where did
          <br />
          I lose you?
        </h1>

        <p className="mt-6 text-[17px] sm:text-[18px] leading-[1.6] text-muted max-w-md">
          Paste your instructions, share a link, and watch exactly where people get stuck. Fix that step — then prove the rewrite worked.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center items-start gap-4">
          <button
            onClick={onCreateNew}
            className="btn-terracotta inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            New instruction test
          </button>

          {guides.length > 0 && (
            <button
              onClick={() => onOpenGuide(guides[0].id, 'results')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline-offset-4 hover:underline hover:text-accent transition px-1 py-1"
            >
              See a live example
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* YOUR TESTS section */}
      <section className="mt-16 sm:mt-20">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-subtle">
            Your tests
          </h2>
          <button
            onClick={onResetExamples}
            className="inline-flex items-center gap-1 text-xs font-medium text-subtle hover:text-ink transition"
          >
            <RotateCcw className="h-3 w-3" />
            Reset examples
          </button>
        </div>

        {guides.length === 0 ? (
          <div className="editorial-card rounded-2xl p-10 text-center space-y-4">
            <h3 className="font-serif text-2xl font-bold text-ink">
              No instruction tests yet
            </h3>
            <p className="text-sm text-muted">
              Create your first test, or restore the 3 example guides.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                onClick={onCreateNew}
                className="btn-terracotta inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" />
                New instruction test
              </button>
              <button
                onClick={onResetExamples}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink hover:bg-paper-deep transition"
              >
                <RotateCcw className="h-4 w-4" />
                Restore examples
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {guides.map((guide) => {
              const latestVer = guide.versions[guide.versions.length - 1];
              const vCount = guide.versions.length;
              const sCount = latestVer.steps.length;
              const isConfirming = confirmDeleteId === guide.id;

              return (
                <div
                  key={guide.id}
                  className="editorial-card editorial-card-hover group flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-2xl px-5 py-4 sm:px-6 sm:py-5"
                >
                  <button
                    onClick={() => onOpenGuide(guide.id, 'steps')}
                    className="min-w-0 flex-1 text-left focus:outline-none"
                  >
                    <h3 className="truncate text-[15px] sm:text-base font-semibold text-ink group-hover:text-accent transition">
                      {guide.title}
                    </h3>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-subtle">
                      {vCount} {vCount === 1 ? 'version' : 'versions'} · {sCount}{' '}
                      {sCount === 1 ? 'step' : 'steps'}
                      {guide.runs.length > 0
                        ? ` · ${guide.runs.length} ${guide.runs.length === 1 ? 'run' : 'runs'}`
                        : ''}
                    </p>
                  </button>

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
                        className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                      <button
                        onClick={() => handleCopyShare(guide)}
                        title="Copy share link"
                        aria-label={`Copy share link for ${guide.title}`}
                        className="rounded-lg p-2 text-subtle transition hover:bg-paper hover:text-ink"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onOpenGuide(guide.id, 'try')}
                        title="Try it"
                        aria-label={`Try ${guide.title}`}
                        className="rounded-lg p-2 text-subtle transition hover:bg-paper hover:text-ink"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onOpenGuide(guide.id, 'compare')}
                        title="Before & After"
                        aria-label={`Compare versions of ${guide.title}`}
                        className="rounded-lg p-2 text-subtle transition hover:bg-paper hover:text-ink"
                      >
                        <Scale className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(guide.id)}
                        title="Delete test"
                        aria-label={`Delete ${guide.title}`}
                        className="rounded-lg p-2 text-subtle transition hover:bg-lost-bg hover:text-lost sm:hidden sm:group-hover:inline-flex"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onOpenGuide(guide.id, 'results')}
                        className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs sm:text-sm font-medium text-ink transition hover:border-line-strong hover:bg-paper-deep"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-muted" />
                        Results
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
