# FLOW — Meeting Fidget Companion

A quiet, local-first sensory companion for adults with ADHD. Two eyes-free fidgets, optional haptics, a session timer, and on-device history. No account, ads, analytics, or network dependency.

![FLOW home screen](docs/screenshots/home.webp)

## Screens

| Worry Stone | Infinite Dial | Settings |
| --- | --- | --- |
| ![Worry Stone](docs/screenshots/worry-stone.webp) | ![Infinite Dial](docs/screenshots/infinite-dial.webp) | ![Settings](docs/screenshots/settings.webp) |

## What is implemented

- **Worry Stone** — a canvas-rendered organic teal blob that follows a thumb drag, deforms, and springs back to rest. Rate-limited gentle pulses; no per-pointer-event vibration.
- **Infinite Dial** — an unbounded rotary knob with boundary-safe `atan2` math, 22° haptic detents, a center dead zone, and damped inertia.
- **Meeting sessions** — immediate start, pause/resume, silent reminders, optional timer, dim mode, wake lock, and reload recovery.
- **Haptics** — Off / Subtle / Gentle, global enable/disable, rate limiting, and graceful fallback when the Vibration API is missing.
- **Local history** — IndexedDB sessions with optional engagement/comfort feedback and a nightly-friendly summary.
- **PWA** — installable, offline shell, local Inter font, portrait manifest, maskable icons.
- **Privacy-first** — no mic, camera, location, contacts, accounts, ads, or sync. Sessions never leave the device.

## Run it

```bash
npm install
npm run dev
```

Open the dev server on your phone, or use Chrome DevTools device emulation at ~390 × 844.

```bash
npm run build     # typecheck + production build + service worker
npm run preview   # serve the production build
npm test          # Vitest: gesture math, physics, haptics, session time
npm run lint
```

## Architecture

```text
React 19 + TypeScript + Vite 8
├── Zustand          settings, session lifecycle, recovery snapshot
├── Canvas 2D        Worry Stone + Infinite Dial rendering
├── Pointer Events   pointer-captured, touch/mouse/stylus gestures
├── Vibration API    rate-limited progressive enhancement
├── IndexedDB        local session history
├── Motion           short route transitions
└── vite-plugin-pwa  manifest, icons, Workbox offline precache
```

The high-frequency gesture path never enters React or Zustand. Pointer deltas update a mutable physics model, and the canvas loop reads that model once per frame. The full component contracts, algorithms, design tokens, acceptance criteria, and a six-week development checklist are in [`docs/IMPLEMENTATION_BLUEPRINT.md`](docs/IMPLEMENTATION_BLUEPRINT.md).

## PWA caveats

- Haptics depend on Android browser/OEM behavior. `navigator.vibrate` is not equivalent to a native Android haptics API.
- A website cannot change the system brightness. Dim mode reduces visual luminance in CSS.
- Wake Lock is requested where supported, but the OS can still sleep the screen. The app cannot guarantee touch or haptics with the screen off.
- If eyes-free reliability with the screen off becomes essential, move the interaction layer to a native Android or Capacitor shell with a native haptics bridge.

## Device testing

The current build has been smoke-tested at a 390 × 844 mobile viewport, including offline reload and mid-session recovery. Before release, test on a real Samsung Galaxy S24: haptic strength and cadence, under-desk usability, dim mode, wake lock, battery over 20–30 minutes, and the PWA after Android reclaims the tab.

See the device test script in the blueprint.

## Not a medical device

FLOW is a sensory companion, not a treatment. The interaction parameters are starting points for experimentation, not clinically validated values. If a session ever feels distracting, put it down.
