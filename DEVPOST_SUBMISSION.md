# Silicon Valley Buildathon — Devpost Submission Draft

> Copy, tweak anything personal (your live URL, repo link, and screenshots/video), and submit before **Dec 29, 2026 @ 10:15 AM IST**.

## Project Name
**Where Did I Lose You?**

## Tagline (Short pitch)
Find out which step of your instructions confuses people — before they call you.

---

## Inspiration / The Problem
Every time you send someone instructions — how to reach your apartment, submit a hackathon form, or connect a printer — you never see *where* they got lost. They read steps 1 and 2 fine, stall silently on step 3, and call you.

Developers have unit tests and funnels to find where software breaks. Humans writing everyday instructions just guess.

## What It Does
**Where Did I Lose You?** lets you test human instructions in 4 simple steps — with zero AI, zero logins, and zero backend:

1. **1. Steps** — Paste any messy list or paragraph and we split it into clean, editable steps (with optional tips). Save rewrites as a new version (`v2`, `v3`) without losing history, then share a link or scannable **QR code**.
2. **2. Try it** — Readers open your link in a calm, one-step-at-a-time view with just two buttons: **Got it, next** and **I’m confused**. If they get stuck, they pick a quick reason (*Not clear*, *Missing a detail*, *Couldn’t find it*, *Too much at once*, *Didn’t match real life*), leave an optional note, optionally add their name, and send back a result link. Reading time is tracked quietly in the background so people aren’t rushed.
3. **3. Results** — Shows one plain-English takeaway at the top (*“Most people got stuck on Step 3.”* + **Fix Step 3** button), 3 simple summary numbers, and every step in order with a color bar and quotes right underneath. Even if someone never taps *“I’m confused,”* lingering much longer than usual flags that step automatically.
4. **4. Before & After** — Clean side-by-side **Before** and **After** cards showing what changed and whether confusion rate, average time, and completion actually improved.

## How We Built It
- **React 19 + TypeScript + Vite + Tailwind CSS v4**
- **100% client-side URL sharing:** Guide steps and friend results are encoded in Base64URL right inside the URL hash (`#g=...` and `#r=...`), so links work anywhere with zero server, zero accounts, and zero API keys.
- **Offline QR codes** via `qrcode.react` so anyone can scan and try a guide straight off your screen.
- **Deterministic step splitter** that parses numbered lists, bullet lists, paragraphs, and single-block sentences without AI.
- **Quiet timing + median-based pause detection** to catch steps that slowed people down even when nobody tapped *“I’m confused.”*
- **Duplicate-result protection & local persistence** via `localStorage`.

## What Changed After Testing (Iteration Story)
Testing our **v1** prototype taught us an ironic lesson: *our tool for making instructions clearer was itself too confusing!*
- **What broke in v1:** The first version opened straight into a dense developer-style dashboard full of jargon (*“silent stall,” “step median,” “2.0× threshold,” “JSON export”*), competing badges, a visible ticking clock during reading, and inline strikethrough diff clutter. First-time reviewers couldn’t tell where to start.
- **What we changed in v2:** We threw out the dashboard clutter and rebuilt the entire experience in plain English:
  - A calm Home screen with 3 clear example guides and one **Create a guide** button.
  - A numbered 4-step workflow (**1. Steps → 2. Try it → 3. Results → 4. Before & After**).
  - One unified card per step combining its status bar, timing, and reader quotes.
  - Side-by-side **Before** / **After** comparison boxes instead of dense inline diffs.
  - Hidden background timing so readers aren’t stressed by a clock.
  - Added delete-guide confirmation, clear-example-runs, optional friend names, duplicate-link protection, quiet `+ Add tip` toggles, and an offline QR code toggle for quick sharing.

## 90-Second Demo Walkthrough Script
1. **0:00–0:12 (Hook):** Open Home screen — *“Ever send someone directions and they still call you? This lets you test instructions before you send them.”*
2. **0:12–0:30 (Results):** Open **Reach My Apartment (Gate B → Flat 402)** — immediately point to the takeaway banner (*“Most people got stuck on Step 3”*) and the real-feeling quotes underneath.
3. **0:30–0:50 (Try it):** Click **2. Try it**, tap *Got it* on Steps 1–2, tap *I’m confused* on Step 3 with a quick note, finish, and click **See your results** to show your run appearing live.
4. **0:50–1:12 (Fix & Compare):** Click **Fix Step 3** (branches cleanly into a new version), then open **4. Before & After** on `v1 → v2` to show the confusion rate and average time dropping in half.
5. **1:12–1:30 (Share):** Open **1. Steps → Show QR code** to show zero-setup sharing (point out it works with zero AI, zero logins, and zero backend).

## Built With / Credits
- **Frameworks & tools:** React, TypeScript, Vite, Tailwind CSS
- **Icons:** [Lucide](https://lucide.dev)
- **QR generation:** [qrcode.react](https://github.com/zpao/qrcode.react)
- **Fonts:** Instrument Serif & Inter (Google Fonts)
- **Disclosure:** Preloaded guides include clearly labeled **Example** runs so judges can inspect Results and Before & After immediately without needing multiple friends online. Live runs and imported friend links are saved separately.

## Team Contribution
- **Fathima Shaheed** — Concept, product design, usability feedback & simplification pivot, testing, and submission.
