import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lightbulb,
  Link2,
  MessageSquareText,
  Play,
  Plus,
  QrCode,
  Scissors,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Guide, GuideStep, GuideVersion } from '../types';
import { encodeSharedGuideUrl, parseRawInstructions } from '../lib/codec';
import { checkGuideSteps, formatGuideAsMessage } from '../lib/stepCheck';

interface StepsViewProps {
  guide: Guide;
  activeVersion: GuideVersion;
  focusStepId?: string | null;
  onClearFocusStep: () => void;
  onUpdateGuideTitle: (title: string) => void;
  onSaveSteps: (versionId: string, steps: GuideStep[]) => void;
  onSaveAsNewVersion: (steps: GuideStep[]) => void;
  onDeleteGuide: () => void;
  onTryIt: () => void;
  onNotify: (msg: string) => void;
}

const MAX_QR_URL_LENGTH = 2200;

export function StepsView({
  guide,
  activeVersion,
  focusStepId,
  onClearFocusStep,
  onUpdateGuideTitle,
  onSaveSteps,
  onSaveAsNewVersion,
  onDeleteGuide,
  onTryIt,
  onNotify,
}: StepsViewProps) {
  const [title, setTitle] = useState(guide.title);
  const [steps, setSteps] = useState<GuideStep[]>(activeVersion.steps);
  const [openTips, setOpenTips] = useState<Record<string, boolean>>({});
  const [dirty, setDirty] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const checkSummary = useMemo(() => checkGuideSteps(steps), [steps]);

  useEffect(() => {
    setTitle(guide.title);
    setSteps(activeVersion.steps.map((s) => ({ ...s })));
    const initialTips: Record<string, boolean> = {};
    for (const s of activeVersion.steps) {
      if (s.hint?.trim()) initialTips[s.id] = true;
    }
    setOpenTips(initialTips);
    setDirty(false);
    setConfirmDelete(false);
  }, [guide.id, activeVersion.id]);

  useEffect(() => {
    if (!focusStepId) return;
    const el = document.getElementById(`step-row-${focusStepId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const ta = el.querySelector('textarea');
      if (ta) setTimeout(() => ta.focus(), 200);
    }
    const timer = setTimeout(() => onClearFocusStep(), 3500);
    return () => clearTimeout(timer);
  }, [focusStepId, activeVersion.id, onClearFocusStep]);

  const hasRunsOnThisVersion = guide.runs.some(
    (r) => r.versionId === activeVersion.id,
  );
  const nextLabel = `v${guide.versions.length + 1}`;

  const cleanSteps = () =>
    steps
      .map((s) => {
        const text = s.text.trim();
        const hint = s.hint?.trim();
        return hint ? { id: s.id, text, hint } : { id: s.id, text };
      })
      .filter((s) => s.text.length > 0);

  const shareUrl = encodeSharedGuideUrl({
    v: 1,
    gid: guide.id,
    vid: activeVersion.id,
    vlabel: activeVersion.label,
    title: title.trim() || guide.title,
    description: guide.description,
    steps: cleanSteps().length > 0 ? cleanSteps() : activeVersion.steps,
  });

  const canShowQr = shareUrl.length <= MAX_QR_URL_LENGTH;

  const handleSave = () => {
    const cleaned = cleanSteps();
    if (cleaned.length === 0) {
      onNotify('Write at least one step first.');
      return;
    }
    onUpdateGuideTitle(title.trim() || guide.title);
    if (hasRunsOnThisVersion) {
      onSaveAsNewVersion(cleaned);
    } else {
      onSaveSteps(activeVersion.id, cleaned);
      onNotify('Changes saved.');
    }
    setSteps(cleaned);
    setDirty(false);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify('Link copied! Anyone can open it and try your steps.');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify('Select the link below and copy it.');
    }
  };

  const handleCopyMessage = async () => {
    const msg = formatGuideAsMessage(title.trim() || guide.title, cleanSteps());
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedMsg(true);
      onNotify('Copied clean numbered message — ready to paste into WhatsApp, Slack, or email.');
      setTimeout(() => setCopiedMsg(false), 2200);
    } catch {
      onNotify('Could not copy automatically.');
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    formatGuideAsMessage(title.trim() || guide.title, cleanSteps()),
  )}`;

  const handleSplitSingleStep = (stepId: string, pair: [string, string]) => {
    setSteps((prev) => {
      const idx = prev.findIndex((s) => s.id === stepId);
      if (idx === -1) return prev;
      const original = prev[idx];
      const next = [...prev];
      next.splice(
        idx,
        1,
        { ...original, text: pair[0] },
        { id: `s${Date.now().toString(36).slice(-5)}b`, text: pair[1] },
      );
      return next;
    });
    setDirty(true);
    onNotify('Split into 2 clearer steps!');
  };

  const handleSplitPaste = () => {
    const parsed = parseRawInstructions(pasteText);
    if (parsed.length === 0) {
      onNotify('Paste at least one line first.');
      return;
    }
    setSteps(parsed);
    setOpenTips({});
    setPasteText('');
    setShowPaste(false);
    setDirty(true);
    onNotify(`Split into ${parsed.length} steps.`);
  };

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setSteps(copy);
    setDirty(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in-up">
      {/* Title Card */}
      <div className="glass-card rounded-3xl p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-bg border border-accent-border px-2.5 py-0.5 text-xs font-semibold text-accent">
              Version {activeVersion.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                checkSummary.flaggedCount === 0
                  ? 'bg-clear-bg border-clear-border text-clear'
                  : 'bg-stall-bg border-stall-border text-stall'
              }`}
              title="Automatic pre-send check (no AI)"
            >
              {checkSummary.flaggedCount === 0 ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Clear ({checkSummary.score}/100)
                </>
              ) : (
                <>
                  <Lightbulb className="h-3.5 w-3.5" />
                  {checkSummary.flaggedCount} quick {checkSummary.flaggedCount === 1 ? 'tip' : 'tips'} · {checkSummary.score}/100
                </>
              )}
            </span>
          </div>
          <button
            onClick={() => setShowPaste((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-2 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {showPaste ? 'Close paste box' : 'Paste a whole list instead'}
          </button>
        </div>

        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDirty(true);
          }}
          placeholder="Guide title"
          className="w-full rounded-xl border border-transparent bg-transparent px-1 py-1 text-xl sm:text-2xl font-bold text-ink placeholder:text-subtle focus:border-accent/30 focus:bg-white focus:px-3 focus:outline-none transition"
        />
      </div>

      {/* Paste Box */}
      {showPaste && (
        <div className="glass-card rounded-3xl p-5 space-y-3 border-accent-border bg-gradient-to-br from-indigo-50/90 to-purple-50/80 animate-fade-in-up">
          <p className="text-sm font-semibold text-ink">
            Paste your instructions below and we’ll split them into steps:
          </p>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={4}
            placeholder={`1. Go to Gate B\n2. Walk past the fountain\n3. Take the right elevator`}
            className="w-full rounded-2xl border border-accent-border bg-white p-3.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/15 focus:outline-none"
          />
          <button
            onClick={handleSplitPaste}
            className="btn-primary rounded-full px-5 py-2 text-sm font-semibold"
          >
            Split into steps
          </button>
        </div>
      )}

      {/* Glass Step Cards */}
      <div className="space-y-3">
        {steps.map((step, idx) => {
          const isFocused = focusStepId === step.id;
          const tipOpen = Boolean(openTips[step.id]);
          return (
            <div
              key={step.id}
              id={`step-row-${step.id}`}
              className={`glass-card rounded-3xl p-4 sm:p-5 transition ${
                isFocused
                  ? 'ring-2 ring-lost/40 border-lost-border bg-gradient-to-r from-rose-50/90 to-white'
                  : 'hover:shadow-[0_14px_34px_-16px_rgba(30,27,75,0.18)]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <span
                  className={`mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm ${
                    isFocused
                      ? 'bg-gradient-to-br from-[#e11d48] to-[#f43f5e]'
                      : 'bg-gradient-to-br from-[#4f46e5] to-[#7c3aed]'
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="flex-1 min-w-0 space-y-2">
                  <textarea
                    value={step.text}
                    onChange={(e) => {
                      const text = e.target.value;
                      setSteps((prev) =>
                        prev.map((s) => (s.id === step.id ? { ...s, text } : s)),
                      );
                      setDirty(true);
                    }}
                    rows={Math.max(2, Math.ceil(step.text.length / 64))}
                    placeholder="Write one simple action..."
                    className="w-full resize-none bg-transparent py-0.5 text-[15px] font-medium leading-relaxed text-ink placeholder:text-subtle focus:outline-none"
                  />

                  {tipOpen ? (
                    <input
                      value={step.hint ?? ''}
                      onChange={(e) => {
                        const hint = e.target.value;
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.id === step.id ? { ...s, hint } : s,
                          ),
                        );
                        setDirty(true);
                      }}
                      placeholder="Optional tip shown under this step..."
                      className="w-full rounded-xl border border-line bg-white/90 px-3 py-1.5 text-xs text-muted placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenTips((prev) => ({ ...prev, [step.id]: true }))
                      }
                      className="text-xs font-medium text-subtle hover:text-accent transition"
                    >
                      + Add tip
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-0.5 shrink-0">
                  <button
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="rounded-lg p-1 text-subtle hover:bg-accent-bg hover:text-accent disabled:opacity-25 transition"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => move(idx, 1)}
                    disabled={idx === steps.length - 1}
                    title="Move down"
                    className="rounded-lg p-1 text-subtle hover:bg-accent-bg hover:text-accent disabled:opacity-25 transition"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (steps.length <= 1) return;
                      setSteps((prev) => prev.filter((s) => s.id !== step.id));
                      setDirty(true);
                    }}
                    disabled={steps.length <= 1}
                    title="Remove step"
                    className="rounded-lg p-1 text-subtle hover:bg-lost-bg hover:text-lost disabled:opacity-25 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isFocused && (
                <p className="mt-2.5 ml-11 text-xs font-semibold text-lost">
                  Rewrite this step so it’s clearer, then click Save below.
                </p>
              )}

              {/* Quiet Smart Pre-Send Check tips (zero AI) */}
              {checkSummary.byStepId[step.id]?.warnings.length > 0 && (
                <div className="mt-3 ml-11 space-y-2">
                  {checkSummary.byStepId[step.id].warnings.map((w, wi) => (
                    <div
                      key={wi}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stall-border/80 bg-stall-bg/75 px-3 py-2 text-xs text-amber-900"
                    >
                      <span className="inline-flex items-start gap-1.5 flex-1 min-w-0">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stall" />
                        <span>{w.message}</span>
                      </span>
                      {w.splitSuggestion && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSplitSingleStep(step.id, w.splitSuggestion!)
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white border border-stall-border px-2.5 py-1 text-[11px] font-semibold text-stall hover:bg-amber-50 transition"
                        >
                          <Scissors className="h-3 w-3" />
                          Split into 2
                        </button>
                      )}
                      {w.kind === 'jargon' && !tipOpen && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTips((prev) => ({ ...prev, [step.id]: true }))
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white border border-stall-border px-2.5 py-1 text-[11px] font-semibold text-stall hover:bg-amber-50 transition"
                        >
                          Add tip
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <button
          onClick={() => {
            setSteps((prev) => [
              ...prev,
              { id: `s${Date.now().toString(36).slice(-5)}`, text: '' },
            ]);
            setDirty(true);
          }}
          className="glass-card-soft flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-accent-border py-3.5 text-sm font-semibold text-accent transition hover:bg-white"
        >
          <Plus className="h-4 w-4" />
          Add another step
        </button>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          onClick={handleSave}
          disabled={!dirty}
          className="btn-primary rounded-full px-6 py-3 text-sm font-semibold"
        >
          {hasRunsOnThisVersion
            ? `Save as new version (${nextLabel})`
            : 'Save changes'}
        </button>
        <button
          onClick={onTryIt}
          className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-white px-5 py-3 text-sm font-semibold text-ink shadow-sm transition hover:bg-white hover:-translate-y-0.5"
        >
          <Play className="h-4 w-4 fill-accent text-accent" />
          Try it yourself
        </button>
      </div>

      {/* Share & QR Card */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f46e5] to-[#06b6d4] text-white shadow-sm">
              <Link2 className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold text-ink">Send to someone</h3>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowQr((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent-bg px-3 py-1 text-xs font-semibold text-accent hover:bg-accent/15 transition"
            >
              <QrCode className="h-3.5 w-3.5" />
              {showQr ? 'Hide QR' : 'QR code'}
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Preview
            </a>
          </div>
        </div>

        <p className="text-sm text-muted">
          Copy this link and send it to a friend. They’ll see one step at a time and can tap where they get confused.
        </p>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 truncate rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs text-muted focus:outline-none"
          />
          <button
            onClick={handleCopyLink}
            className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy link
              </>
            )}
          </button>
        </div>

        {showQr && (
          <div className="rounded-2xl border border-line bg-white/80 p-5 flex flex-col items-center gap-3 animate-fade-in-up">
            {canShowQr ? (
              <>
                <div className="rounded-2xl bg-white p-3.5 shadow-md border border-line/60">
                  <QRCodeSVG
                    value={shareUrl}
                    size={176}
                    level="L"
                    bgColor="#ffffff"
                    fgColor="#1b1830"
                  />
                </div>
                <p className="text-xs font-medium text-muted text-center">
                  Point any phone camera here to open these steps.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted text-center">
                This guide is too long to fit in a QR code — use Copy link instead.
              </p>
            )}
          </div>
        )}

        {/* Quick ready-to-send text & WhatsApp options */}
        <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-paper transition"
          >
            {copiedMsg ? (
              <>
                <Check className="h-3.5 w-3.5 text-clear" />
                Copied message
              </>
            ) : (
              <>
                <MessageSquareText className="h-3.5 w-3.5 text-accent" />
                Copy as message
              </>
            )}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-clear-border bg-clear-bg px-3.5 py-1.5 text-xs font-semibold text-clear hover:bg-emerald-100 transition"
          >
            <Send className="h-3.5 w-3.5" />
            Send on WhatsApp
          </a>
        </div>
      </div>

      {/* Quiet delete guide action */}
      <div className="flex justify-center pt-2">
        {confirmDelete ? (
          <div className="glass-card inline-flex items-center gap-2 rounded-full border-lost-border px-4 py-2 text-xs">
            <span className="font-semibold text-lost">Delete this guide?</span>
            <button
              onClick={onDeleteGuide}
              className="btn-danger rounded-full px-3 py-1 font-semibold"
            >
              Yes, delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="rounded-full px-2.5 py-1 font-medium text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-subtle transition hover:bg-lost-bg hover:text-lost"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete this guide
          </button>
        )}
      </div>
    </div>
  );
}
