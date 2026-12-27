# Where Did I Lose You?

> **Find out which step confuses people — before they call you.**

Built for **Silicon Valley Buildathon**. A calm, zero-AI, zero-backend browser tool that tests human instructions the way developers test software.

## The Problem
When you send someone instructions — how to reach your apartment, submit a hackathon form, or connect a Wi-Fi printer — you never see *where* they got stuck. They just pause at step 3 and call you.

## How It Works (4 Simple Steps)
1. **1. Steps** — Write your steps like a simple note (or click *Paste a whole list* to auto-split numbered lists, bullets, or paragraphs). Add an optional tip under any step, save rewrites as a new version (`v2`, `v3`), and share via **Copy link**, **Preview**, or a scannable **QR code**.
2. **2. Try it** — Friends open your link (or you test it yourself) and see one calm step at a time with just two buttons: **Got it, next** and **I’m confused**. Reading time is measured quietly in the background so there’s no stressful ticking clock. If they get confused, they pick a quick reason, leave an optional note, optionally add their name, and send back a result link.
3. **3. Results** — Shows one plain-English takeaway at the top (*“Most people got stuck on Step 3.”* + **Fix Step 3** button), 3 simple summary numbers, and every step in order with a color bar and quotes right underneath. Even if someone never taps *“I’m confused,”* taking much longer than usual flags the step as having *“paused longer than usual.”* Less-common actions (*Add a friend’s result link*, *Clear example runs*, *Delete individual runs*) are tucked cleanly under **More options**.
4. **4. Before & After** — Clean side-by-side **Before** and **After** cards showing only what changed, paired with how confusion rate, average time, and completion changed after your rewrite.

## What Changed After Testing
Our first prototype worked well technically, but real testing immediately revealed a major flaw: it looked like a developer dashboard full of jargon (*“silent stall,” “step median,” “2.0× threshold,” “JSON export”*). You shouldn’t need a manual to understand a tool about clearer instructions.

So we rebuilt the entire interface in **plain English**:
- Replaced the dense multi-panel dashboard with a calm Home screen and a numbered 4-step flow (**1. Steps → 2. Try it → 3. Results → 4. Before & After**).
- Combined separate chart and diagnostic card lists into one simple card per step.
- Replaced inline word-diff strikethrough soup with clean side-by-side **Before** and **After** boxes.
- Hid the live countdown timer from readers so they aren’t rushed, while still measuring step time quietly behind the scenes.
- Tucked power-user controls (*Add a friend’s result link*, *Clear example runs*, *Show QR code*, *+ Add tip*) behind calm toggles.

## Running Locally
```bash
npm install
npm run dev
```

Build for production (static site — deploys in minutes to Vercel, Netlify, or GitHub Pages):
```bash
npm run build
npm run preview
```

## Notes on Data & Privacy
- **100% client-side** — no backend, no logins, no AI API keys.
- Share links encode the guide steps directly inside the URL hash; friend result links encode the run the same way (with duplicate detection so the same link isn’t counted twice).
- Guides persist locally in `localStorage`.
- Preloaded example guides are clearly badged **Example** and can be cleared per-guide (*Clear example runs*) or deleted at any time.

## Credits
- React 19, TypeScript, Vite, Tailwind CSS v4
- Icons by [Lucide](https://lucide.dev)
- QR codes via [qrcode.react](https://github.com/zpao/qrcode.react)
- Fonts: Instrument Serif & Inter (Google Fonts)
