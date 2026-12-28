import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { Guide, GuideStep } from '../types';
import { parseRawInstructions } from '../lib/codec';

interface NewGuideModalProps {
  onClose: () => void;
  onCreate: (guide: Guide) => void;
}

export function NewGuideModal({ onClose, onCreate }: NewGuideModalProps) {
  const [title, setTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a short title.');
      return;
    }

    let steps: GuideStep[] = parseRawInstructions(rawText);
    if (steps.length === 0) {
      steps = [
        { id: `s${Date.now().toString(36).slice(-4)}1`, text: '' },
        { id: `s${Date.now().toString(36).slice(-4)}2`, text: '' },
      ];
    }

    const id = `guide-${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    onCreate({
      id,
      title: cleanTitle,
      description: '',
      category: 'Guide',
      createdAt: now,
      versions: [
        {
          id: `${id}-v1`,
          label: 'v1',
          createdAt: now,
          steps,
        },
      ],
      runs: [],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b1830]/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl glass-card animate-fade-in-up">
        <div className="flex items-center justify-between bg-gradient-to-r from-[#4f46e5]/10 via-[#7c3aed]/10 to-[#e11d48]/10 px-6 pt-5 pb-4 border-b border-line/60">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </span>
            <h2 className="font-serif text-2xl text-ink">Create a new guide</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-subtle hover:bg-white/80 hover:text-ink transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              What are these instructions for?
            </label>
            <input
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="e.g. How to find my house"
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-subtle shadow-2xs focus:border-accent focus:ring-2 focus:ring-accent/15 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Paste your steps{' '}
              <span className="font-normal text-subtle">(optional)</span>
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={5}
              placeholder={`1. Come to the front gate\n2. Turn left past the park\n3. Ring bell #4`}
              className="w-full rounded-xl border border-line bg-white p-3.5 text-sm text-ink placeholder:text-subtle shadow-2xs focus:border-accent focus:ring-2 focus:ring-accent/15 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-lost">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:bg-paper hover:text-ink transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary rounded-full px-6 py-2.5 text-sm font-semibold"
            >
              Create guide
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
