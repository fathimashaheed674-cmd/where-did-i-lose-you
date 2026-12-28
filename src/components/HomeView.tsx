import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  FileText,
  MapPin,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wifi,
} from 'lucide-react';
import type { Guide } from '../types';
import { computeVersionSummary } from '../lib/analytics';

interface HomeViewProps {
  guides: Guide[];
  onOpenGuide: (guideId: string) => void;
  onDeleteGuide: (guideId: string) => void;
  onCreateNew: () => void;
  onResetExamples: () => void;
}

function guideVisual(guide: Guide) {
  switch (guide.category) {
    case 'Directions':
      return {
        icon: MapPin,
        bg: 'from-[#4f46e5] to-[#7c3aed]',
        glow: 'rgba(79,70,229,0.45)',
      };
    case 'Onboarding':
      return {
        icon: Compass,
        bg: 'from-[#059669] to-[#0d9488]',
        glow: 'rgba(5,150,105,0.45)',
      };
    case 'Tech Setup':
      return {
        icon: Wifi,
        bg: 'from-[#e11d48] to-[#f97316]',
        glow: 'rgba(225,29,72,0.42)',
      };
    default:
      return {
        icon: FileText,
        bg: 'from-[#2563eb] to-[#4f46e5]',
        glow: 'rgba(37,99,235,0.42)',
      };
  }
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
      {/* Expressive, warm hero */}
      <div className="max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-white px-3.5 py-1 text-xs font-semibold text-accent shadow-sm">
          <Sparkles className="h-3.5 w-3.5" />
          Simple · No logins · No AI needed
        </div>

        <h1 className="font-serif text-5xl sm:text-6xl tracking-tight text-ink leading-[1.04]">
          Find out which step{' '}
          <span className="text-gradient italic">confuses people.</span>
        </h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-muted max-w-xl">
          Write your instructions, share a link or QR code, and see where people slow down or get stuck. Rewrite that step and watch the difference.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            onClick={onCreateNew}
            className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Create a guide
          </button>
          {guides.length > 0 && (
            <button
              onClick={() => onOpenGuide(guides[0].id)}
              className="inline-flex items-center gap-2 rounded-full bg-white/85 border border-white px-5 py-3.5 text-sm font-semibold text-ink shadow-sm transition hover:bg-white hover:-translate-y-0.5"
            >
              See an example
              <ArrowRight className="h-4 w-4 text-accent" />
            </button>
          )}
        </div>
      </div>

      {/* Elevated glass guide cards */}
      <div className="mt-14">
        <div className="mb-4 flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-muted">Your guides</h2>
          <button
            onClick={onResetExamples}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1 text-xs font-medium text-muted transition hover:bg-white hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset examples
          </button>
        </div>

        {guides.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center space-y-4">
            <h3 className="font-serif text-3xl text-ink">No guides yet</h3>
            <p className="text-sm text-muted">
              Create your first guide, or load the 3 sample guides to explore how it works.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                onClick={onCreateNew}
                className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" />
                Create a guide
              </button>
              <button
                onClick={onResetExamples}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-line px-5 py-2.5 text-sm font-medium text-ink hover:bg-paper"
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
              const visual = guideVisual(guide);
              const Icon = visual.icon;

              let statusText = 'No one has tried this yet';
              let statusTone = 'text-muted bg-paper border-line';

              if (
                hasTwoVersions &&
                firstSummary.runCount > 0 &&
                latestSummary.runCount > 0
              ) {
                const oldLost = Math.round(firstSummary.stepLostRate * 100);
                const newLost = Math.round(latestSummary.stepLostRate * 100);
                statusText = `Updated to v${guide.versions.length} · confusion ${oldLost}% → ${newLost}%`;
                statusTone = 'text-clear bg-clear-bg border-clear-border';
              } else if (
                latestSummary.worstStep &&
                latestSummary.worstStep.lostCount > 0
              ) {
                statusText = `Step ${latestSummary.worstStep.index + 1} confuses most people`;
                statusTone = 'text-lost bg-lost-bg border-lost-border';
              } else if (latestSummary.runCount > 0) {
                statusText = `Tried by ${totalPeople} ${totalPeople === 1 ? 'person' : 'people'}`;
                statusTone = 'text-clear bg-clear-bg border-clear-border';
              }

              return (
                <div
                  key={guide.id}
                  className="glass-card group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl p-5 sm:p-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-18px_rgba(30,27,75,0.22)]"
                >
                  <button
                    onClick={() => onOpenGuide(guide.id)}
                    className="flex flex-1 items-start gap-4 text-left min-w-0 focus:outline-none"
                  >
                    <span
                      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${visual.bg} text-white`}
                      style={{ boxShadow: `0 10px 22px -10px ${visual.glow}` }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-ink group-hover:text-accent transition">
                          {guide.title}
                        </h3>
                        {guide.isSample && (
                          <span className="rounded-full bg-accent-bg border border-accent-border px-2.5 py-0.5 text-[11px] font-semibold text-accent">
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
                        className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${statusTone}`}
                      >
                        {statusText}
                      </span>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center justify-between sm:justify-end gap-2 pl-16 sm:pl-0">
                    {isConfirming ? (
                      <div className="flex items-center gap-2 animate-fade-in-up">
                        <span className="text-xs font-medium text-muted">Delete?</span>
                        <button
                          onClick={() => {
                            onDeleteGuide(guide.id);
                            setConfirmDeleteId(null);
                          }}
                          className="btn-danger rounded-full px-3.5 py-1.5 text-xs font-semibold"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-paper"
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
                          className="inline-flex items-center gap-1.5 rounded-full bg-paper/90 px-4 py-2 text-sm font-semibold text-ink transition group-hover:bg-accent group-hover:text-white"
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

      {/* Friendly 3-card how-it-works strip */}
      <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card-soft rounded-2xl p-5 space-y-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-xs font-bold text-white">
            1
          </span>
          <div className="text-sm font-bold text-ink">Write your steps</div>
          <p className="text-xs text-muted leading-relaxed">
            Paste any list or directions. We break it into clean, editable steps automatically.
          </p>
        </div>

        <div className="glass-card-soft rounded-2xl p-5 space-y-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#059669] to-[#0d9488] text-xs font-bold text-white">
            2
          </span>
          <div className="text-sm font-bold text-ink">Let someone try it</div>
          <p className="text-xs text-muted leading-relaxed">
            Share a link or QR code. They tap “Got it” or “I’m confused” one step at a time.
          </p>
        </div>

        <div className="glass-card-soft rounded-2xl p-5 space-y-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#e11d48] to-[#f97316] text-xs font-bold text-white">
            3
          </span>
          <div className="text-sm font-bold text-ink">Fix the tricky part</div>
          <p className="text-xs text-muted leading-relaxed">
            See where they stalled, rewrite that step, and compare before &amp; after side by side.
          </p>
        </div>
      </div>
    </div>
  );
}
