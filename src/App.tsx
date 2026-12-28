import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Plus } from 'lucide-react';
import type { Guide, GuideStep, SharedGuidePayload, TestRun } from './types';
import { loadGuides, resetAllGuides, saveGuides } from './lib/storage';
import { decodeSharedGuide, decodeSharedResult } from './lib/codec';
import { HomeView } from './components/HomeView';
import { StepsView } from './components/StepsView';
import { TryView } from './components/TryView';
import { ResultsView } from './components/ResultsView';
import { BeforeAfterView } from './components/BeforeAfterView';
import { NewGuideModal } from './components/NewGuideModal';

type GuideTab = 'steps' | 'try' | 'results' | 'compare';

export default function App() {
  const [guides, setGuides] = useState<Guide[]>(() => loadGuides());
  const [openGuideId, setOpenGuideId] = useState<string | null>(null);
  const [activeVersionId, setActiveVersionId] = useState<string>('');
  const [tab, setTab] = useState<GuideTab>('results');
  const [focusStepId, setFocusStepId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sharedGuide, setSharedGuide] = useState<SharedGuidePayload | null>(null);
  const guidesRef = useRef(guides);

  const notify = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    guidesRef.current = guides;
  }, [guides]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    saveGuides(guides);
  }, [guides]);

  // Open shared guide links (`#g=...`) or import friend results (`#r=...`)
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (!hash) return;

      if (hash.startsWith('#g=')) {
        const parsed = decodeSharedGuide(hash);
        if (parsed) setSharedGuide(parsed);
        return;
      }

      if (hash.startsWith('#r=')) {
        const res = decodeSharedResult(hash);
        if (res) {
          const matchGuide = guidesRef.current.find((g) => g.id === res.gid);
          window.history.replaceState(null, '', window.location.pathname);

          if (!matchGuide) {
            notify('Open this result link in the same browser that created the guide.');
            return;
          }

          const matchVer =
            matchGuide.versions.find((v) => v.id === res.vid) ??
            matchGuide.versions[0];
          const isDup = matchGuide.runs.some(
            (r) =>
              r.versionId === matchVer.id &&
              r.createdAt === res.createdAt &&
              r.totalMs === res.totalMs,
          );

          if (!isDup) {
            setGuides((prev) =>
              prev.map((g) =>
                g.id === res.gid
                  ? {
                      ...g,
                      runs: [
                        ...g.runs,
                        {
                          id: `imp-${Date.now().toString(36)}`,
                          versionId: matchVer.id,
                          readerLabel: res.readerLabel,
                          source: 'imported',
                          completed: res.completed,
                          totalMs: res.totalMs,
                          createdAt: res.createdAt,
                          events: res.events,
                        },
                      ],
                    }
                  : g,
              ),
            );
          }

          setOpenGuideId(res.gid);
          setActiveVersionId(matchVer.id);
          setTab('results');
          notify(
            isDup
              ? `Already added ${res.readerLabel}’s results.`
              : `Added ${res.readerLabel}’s results!`,
          );
        }
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [notify]);

  const activeGuide = useMemo(
    () => (openGuideId ? guides.find((g) => g.id === openGuideId) ?? null : null),
    [guides, openGuideId],
  );

  const activeVersion = useMemo(() => {
    if (!activeGuide) return null;
    return (
      activeGuide.versions.find((v) => v.id === activeVersionId) ??
      activeGuide.versions[0]
    );
  }, [activeGuide, activeVersionId]);

  const handleOpenGuide = (guideId: string) => {
    const target = guides.find((g) => g.id === guideId);
    if (!target) return;
    setOpenGuideId(guideId);
    setActiveVersionId(target.versions[0]?.id ?? '');
    // Open straight to Results if people have tried it, otherwise Steps
    setTab(target.runs.length > 0 ? 'results' : 'steps');
    setFocusStepId(null);
  };

  const handleUpdateTitle = (title: string) => {
    if (!activeGuide) return;
    setGuides((prev) =>
      prev.map((g) => (g.id === activeGuide.id ? { ...g, title } : g)),
    );
  };

  const handleSaveSteps = (versionId: string, steps: GuideStep[]) => {
    if (!activeGuide) return;
    setGuides((prev) =>
      prev.map((g) =>
        g.id === activeGuide.id
          ? {
              ...g,
              versions: g.versions.map((v) =>
                v.id === versionId ? { ...v, steps } : v,
              ),
            }
          : g,
      ),
    );
  };

  const handleSaveNewVersion = (steps: GuideStep[]) => {
    if (!activeGuide) return;
    const nextNum = activeGuide.versions.length + 1;
    const newId = `${activeGuide.id}-v${nextNum}-${Date.now().toString(36).slice(-3)}`;
    setGuides((prev) =>
      prev.map((g) =>
        g.id === activeGuide.id
          ? {
              ...g,
              versions: [
                ...g.versions,
                {
                  id: newId,
                  label: `v${nextNum}`,
                  createdAt: new Date().toISOString(),
                  steps: steps.map((s) => ({ ...s })),
                },
              ],
            }
          : g,
      ),
    );
    setActiveVersionId(newId);
    notify(`Saved as v${nextNum}! Try it out to compare before & after.`);
  };

  const handleEditStepFromResults = (stepId: string, versionId: string) => {
    if (!activeGuide) return;
    const srcVer = activeGuide.versions.find((v) => v.id === versionId);
    if (!srcVer) return;
    const hasRuns = activeGuide.runs.some((r) => r.versionId === versionId);
    const isLatest =
      srcVer.id === activeGuide.versions[activeGuide.versions.length - 1].id;

    // Automatically branch a clean new version if people already tried the latest version
    if (hasRuns && isLatest) {
      const nextNum = activeGuide.versions.length + 1;
      const newId = `${activeGuide.id}-v${nextNum}-${Date.now().toString(36).slice(-3)}`;
      setGuides((prev) =>
        prev.map((g) =>
          g.id === activeGuide.id
            ? {
                ...g,
                versions: [
                  ...g.versions,
                  {
                    id: newId,
                    label: `v${nextNum}`,
                    createdAt: new Date().toISOString(),
                    steps: srcVer.steps.map((s) => ({ ...s })),
                  },
                ],
              }
            : g,
        ),
      );
      setActiveVersionId(newId);
      setFocusStepId(stepId);
      setTab('steps');
      notify(`Created v${nextNum} so your old results stay safe.`);
      return;
    }

    setActiveVersionId(srcVer.id);
    setFocusStepId(stepId);
    setTab('steps');
  };

  const handleAddRun = (run: TestRun, versionId?: string) => {
    if (!activeGuide) return;
    const finalRun = versionId ? { ...run, versionId } : run;
    setGuides((prev) =>
      prev.map((g) =>
        g.id === activeGuide.id ? { ...g, runs: [...g.runs, finalRun] } : g,
      ),
    );
  };

  const handleDeleteRun = (runId: string) => {
    if (!activeGuide) return;
    setGuides((prev) =>
      prev.map((g) =>
        g.id === activeGuide.id
          ? { ...g, runs: g.runs.filter((r) => r.id !== runId) }
          : g,
      ),
    );
    notify('Run removed.');
  };

  const handleClearSampleRuns = () => {
    if (!activeGuide) return;
    setGuides((prev) =>
      prev.map((g) =>
        g.id === activeGuide.id
          ? { ...g, runs: g.runs.filter((r) => r.source !== 'sample') }
          : g,
      ),
    );
    notify('Example runs cleared.');
  };

  const handleDeleteGuide = (guideId: string) => {
    setGuides((prev) => prev.filter((g) => g.id !== guideId));
    if (openGuideId === guideId) {
      setOpenGuideId(null);
      setActiveVersionId('');
    }
    notify('Guide deleted.');
  };

  const handleCreateGuide = (newGuide: Guide) => {
    setGuides((prev) => [newGuide, ...prev]);
    setOpenGuideId(newGuide.id);
    setActiveVersionId(newGuide.versions[0].id);
    setShowNewModal(false);
    setTab('steps');
  };

  const handleReset = () => {
    const fresh = resetAllGuides();
    setGuides(fresh);
    setOpenGuideId(null);
    notify('Examples restored.');
  };

  // Standalone friend view when opening a shared link
  if (sharedGuide) {
    return (
      <div className="min-h-screen app-canvas">
        <TryView
          standalone
          guideId={sharedGuide.gid}
          versionId={sharedGuide.vid}
          versionLabel={sharedGuide.vlabel}
          title={sharedGuide.title}
          steps={sharedGuide.steps}
          onExitStandalone={() => {
            setSharedGuide(null);
            window.history.replaceState(null, '', window.location.pathname);
          }}
          onNotify={notify}
        />
        {toast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-[#1b1830] px-4 py-2.5 text-xs font-medium text-white shadow-xl animate-fade-in-up">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            {toast}
          </div>
        )}
      </div>
    );
  }

  const tabs: { id: GuideTab; label: string }[] = [
    { id: 'steps', label: '1. Steps' },
    { id: 'try', label: '2. Try it' },
    { id: 'results', label: '3. Results' },
    { id: 'compare', label: '4. Before & After' },
  ];

  return (
    <div className="min-h-screen text-ink">
      {/* Frosted, modern single-line header */}
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/65 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {activeGuide ? (
              <button
                onClick={() => setOpenGuideId(null)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-line px-3.5 py-1.5 text-sm font-medium text-muted shadow-2xs transition hover:bg-white hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">All guides</span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f46e5] via-[#7c3aed] to-[#e11d48] text-xs font-extrabold text-white shadow-[0_6px_16px_-6px_rgba(79,70,229,0.7)]">
                  ?!
                </span>
                <span className="font-serif text-xl tracking-tight text-ink">
                  Where Did I Lose You?
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => setShowNewModal(true)}
            className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            New guide
          </button>
        </div>
      </header>

      {/* Either Home screen or Open Guide screen */}
      {!activeGuide || !activeVersion ? (
        <HomeView
          guides={guides}
          onOpenGuide={handleOpenGuide}
          onDeleteGuide={handleDeleteGuide}
          onCreateNew={() => setShowNewModal(true)}
          onResetExamples={handleReset}
        />
      ) : (
        <main className="mx-auto max-w-4xl px-5 py-8 pb-20 space-y-8">
          {/* Guide Title + Sleek Floating 4-Step Stepper */}
          <div className="space-y-5">
            <h1 className="font-serif text-3xl sm:text-5xl tracking-tight text-ink text-center leading-tight">
              {activeGuide.title}
            </h1>

            <div className="flex justify-center">
              <nav
                aria-label="Guide steps"
                className="glass-card inline-flex items-center gap-1 rounded-full p-1.5 overflow-x-auto max-w-full"
              >
                {tabs.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                        active
                          ? 'bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] text-white shadow-[0_6px_16px_-6px_rgba(79,70,229,0.65)]'
                          : 'text-muted hover:bg-accent-bg/70 hover:text-ink'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {tab === 'steps' && (
            <StepsView
              guide={activeGuide}
              activeVersion={activeVersion}
              focusStepId={focusStepId}
              onClearFocusStep={() => setFocusStepId(null)}
              onUpdateGuideTitle={handleUpdateTitle}
              onSaveSteps={handleSaveSteps}
              onSaveAsNewVersion={handleSaveNewVersion}
              onDeleteGuide={() => handleDeleteGuide(activeGuide.id)}
              onTryIt={() => setTab('try')}
              onNotify={notify}
            />
          )}

          {tab === 'try' && (
            <TryView
              guideId={activeGuide.id}
              versionId={activeVersion.id}
              versionLabel={activeVersion.label}
              title={activeGuide.title}
              steps={activeVersion.steps}
              onFinishSaveRun={(run) => handleAddRun(run)}
              onSeeResults={() => setTab('results')}
              onNotify={notify}
            />
          )}

          {tab === 'results' && (
            <ResultsView
              guide={activeGuide}
              activeVersion={activeVersion}
              onSelectVersion={setActiveVersionId}
              onEditStep={handleEditStepFromResults}
              onTryIt={() => setTab('try')}
              onImportRun={(run, vid) => {
                handleAddRun(run, vid);
                setActiveVersionId(vid);
              }}
              onDeleteRun={handleDeleteRun}
              onClearSampleRuns={handleClearSampleRuns}
              onNotify={notify}
            />
          )}

          {tab === 'compare' && (
            <BeforeAfterView
              guide={activeGuide}
              onFixIntoV2={(vid, stepId) => {
                if (stepId) {
                  handleEditStepFromResults(stepId, vid);
                } else {
                  const ver = activeGuide.versions.find((v) => v.id === vid);
                  if (ver) {
                    handleSaveNewVersion(ver.steps);
                    setTab('steps');
                  }
                }
              }}
              onTryVersion={(vid) => {
                setActiveVersionId(vid);
                setTab('try');
              }}
              onNotify={notify}
            />
          )}
        </main>
      )}

      {showNewModal && (
        <NewGuideModal
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateGuide}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-[#1b1830] px-4 py-2.5 text-xs font-medium text-white shadow-xl animate-fade-in-up">
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
