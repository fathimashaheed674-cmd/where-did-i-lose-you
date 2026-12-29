import { useState } from 'react';
import { X } from 'lucide-react';
import type { Guide, GuideStep } from '../types';
import { parseRawInstructions } from '../lib/codec';

interface NewGuideModalProps {
  onClose: () => void;
  onCreate: (guide: Guide) => void;
}

const TEMPLATES = [
  {
    label: 'Directions home',
    category: 'Directions',
    title: 'How to reach my place',
    raw: `1. Come to the main gate and tell the guard my flat number.\n2. Walk around the tall building, then turn left near the other door.\n3. Wait a few seconds for the buzzer and just push open the door.`,
  },
  {
    label: 'App / tech setup',
    category: 'Tech Setup',
    title: 'Set up the team VPN',
    raw: `1. Download the VPN config file from the portal.\n2. Open settings and import it, then check the DNS and cache.\n3. Enter your work email and just click connect.`,
  },
  {
    label: 'Form checklist',
    category: 'Onboarding',
    title: 'Register for the club event',
    raw: `1. Open the signup link and sign in with your student account.\n2. Fill out the form, attach your ID, and then wait for approval.\n3. Check your email soon for the confirmation.`,
  },
];

export function NewGuideModal({ onClose, onCreate }: NewGuideModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Guide');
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
      category,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]">
      <div className="editorial-card w-full max-w-md overflow-hidden rounded-3xl animate-fade-in-up">
        <div className="flex items-center justify-between border-b border-line px-6 pt-5 pb-4">
          <h2 className="font-serif text-2xl font-bold text-ink">
            New instruction test
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-subtle hover:bg-paper hover:text-ink transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-subtle">
              Quick starter
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setTitle(t.title);
                    setCategory(t.category);
                    setRawText(t.raw);
                    setError('');
                  }}
                  className="rounded-full border border-accent-border bg-accent-bg px-3 py-1 text-xs font-medium text-accent hover:bg-accent hover:text-white transition"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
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
              className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Paste your steps{' '}
              <span className="font-normal text-subtle">(optional)</span>
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={5}
              placeholder={`1. Come to the front gate\n2. Turn left past the park\n3. Ring bell #4`}
              className="w-full rounded-xl border border-line bg-paper p-3.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-lost">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-terracotta rounded-full px-6 py-2.5 text-sm font-semibold"
            >
              Create test
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
