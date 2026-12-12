# FLOW — React Implementation Blueprint

**Status:** MVP implemented in this repository (v1.0.0).
**Platform:** Mobile-first React PWA, tuned for Android Chrome and the Samsung Galaxy S24.
**Scope:** Two fidgets, haptics, dim mode, session timer, silent reminders, local history, recovery, offline support, and a private-by-default data model.

This document is both the as-built architecture and the hand-off blueprint for the next iteration. The implementation deliberately stays small: no backend, no account system, no analytics, and no network dependency for core functionality.

---

## 1. Product constraints that shape the architecture

| Constraint | Consequence |
| --- | --- |
| Eyes-free use | No small controls in the interaction layer; session controls are behind a deliberate two-tap reveal. |
| One-handed thumb use | Full-screen pointer surfaces, pointer capture, large forgiving touch areas. |
| Haptics are inconsistent | Every vibration call is optional, rate-limited, and fails silently. The app remains complete without vibration. |
| Local-first | Zustand + `localStorage` for settings/active session; IndexedDB for history. No API calls. |
| Battery and 60 FPS | Canvas animation lives in `requestAnimationFrame`; high-frequency pointer data never enters React state or Zustand. |
| Screen-off limitation | Wake Lock is used where available. The app cannot guarantee haptics, touch, or the wake lock itself when the OS sleeps the device. |
| No medical claims | The app is framed as a sensory companion, not a treatment or medical device. |

### PWA versus native

The current PWA is appropriate for validating the feel of the interactions. If haptic quality and reliable eyes-free operation become the core product value, move the interaction layer to a native Android shell (or React Native/Capacitor with a native haptics bridge). The TypeScript contracts and gesture algorithms are intentionally framework-light so they can be reused.

---

## 2. Stack and decisions

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | React 19 + TypeScript | Strict typecheck is part of `npm run build`. |
| Build | Vite 8 | Static output in `dist/`. |
| Styling | Custom CSS layers + design tokens | Token-first rather than utility-first. This keeps the canvas UI and glass surfaces precise and avoids a large class surface for a small app. Tailwind can be layered on later without changing component contracts. |
| Animation | Motion (Framer Motion) | Used for route fades; CSS handles ambient/interface motion. |
| Canvas | Canvas 2D | Worry Stone and Infinite Dial. No WebGL required. |
| Gestures | Pointer Events + pointer capture | Touch, mouse, and stylus share one code path. |
| Haptics | Vibration API | Progressive enhancement only. |
| State | Zustand 5 | Settings and session state; high-frequency motion stays in class instances/refs. |
| Persistence | `localStorage` + IndexedDB | Settings/recovery snapshot vs. session history. |
| PWA | `vite-plugin-pwa` / Workbox | Manifest, icons, service worker, offline precache. |
| Testing | Vitest | Pure math, physics, haptics, and session calculations. |

**Why not put pointer positions in Zustand?** A pointer move can fire 60–240 times per second. Those updates belong in a mutable physics object read by the canvas loop. React should only see intentional state changes (screen, settings, session status).

---

## 3. Directory map

```text
src/
├── app/
│   ├── providers.tsx        # theme, haptics, bootstrap, toast
│   └── router.tsx           # screen switch + route transition
├── components/
│   ├── layout/PageHeader.tsx
│   ├── controls/{SegmentedControl,Toggle,Slider}.tsx
│   └── icons.tsx
├── features/
│   ├── home/
│   │   ├── HomePage.tsx
│   │   └── components/AmbientOrb.tsx
│   ├── worry-stone/
│   │   ├── WorryStone.tsx
│   │   ├── StoneCanvas.tsx
│   │   ├── stonePhysics.ts
│   │   └── useStoneGesture.ts
│   ├── infinite-dial/
│   │   ├── InfiniteDial.tsx
│   │   ├── DialCanvas.tsx
│   │   ├── dialMath.ts
│   │   ├── dialPhysics.ts
│   │   └── useDialGesture.ts
│   ├── session/
│   │   ├── SessionPage.tsx
│   │   ├── SessionTimer.tsx
│   │   └── SessionController.ts
│   ├── summary/SummaryPage.tsx
│   ├── settings/SettingsPage.tsx
│   └── history/HistoryPage.tsx
├── hooks/
│   ├── useHaptics.ts
│   ├── useWakeLock.ts
│   └── usePrefersReducedMotion.ts
├── services/
│   ├── haptics/HapticService.ts
│   ├── session/sessionMath.ts
│   └── storage/SessionRepository.ts
├── store/useFlowStore.ts
├── styles/{theme,globals}.css
├── types/index.ts
└── utils/format.ts
```

---

## 4. Type contracts

```ts
export const FIDGET_TYPES = ['worry-stone', 'infinite-dial'] as const
export type FidgetType = (typeof FIDGET_TYPES)[number]

export const HAPTIC_INTENSITIES = ['off', 'subtle', 'gentle'] as const
export type HapticIntensity = (typeof HAPTIC_INTENSITIES)[number]

export type ReminderMinutes = 0 | 15 | 30 | 60
export type Theme = 'obsidian' | 'lagoon'
export type AppScreen = 'home' | 'session' | 'summary' | 'settings' | 'history'

export interface FlowSettings {
  selectedFidget: FidgetType
  hapticIntensity: HapticIntensity
  hapticsEnabled: boolean
  dimScreen: boolean
  showSessionTimer: boolean
  gestureSensitivity: number   // 0.6–1.6
  theme: Theme
  reminderMinutes: ReminderMinutes
  reduceMotion: boolean
}

export interface SessionFeedback {
  engagement: 1 | 2 | 3 | 4 | 5
  comfort: 1 | 2 | 3 | 4 | 5
  wouldUseAgain: boolean
}

export interface MeetingSession {
  id: string
  startedAt: number
  endedAt: number
  durationSeconds: number
  fidgetType: FidgetType
  hapticIntensity: HapticIntensity
  feedback?: SessionFeedback
}

export interface ActiveSession {
  id: string
  startedAt: number
  fidgetType: FidgetType
  hapticIntensity: HapticIntensity
  pausedAt?: number
  pausedTotalMs: number
}
```

`ActiveSession` is deliberately separate from `MeetingSession`: it is a runtime/recovery record, not a completed history row. `finalizeSession()` converts one into the other.

---

## 5. Zustand store contract

**File:** `src/store/useFlowStore.ts`
**Persist key:** `flow.state.v1`
**Persisted fields:** `settings`, `activeSession`, `lastSession`
**Not persisted:** screen, notices, bootstrap flags, animation state.

| Action | Contract |
| --- | --- |
| `setScreen(screen)` | Navigate between the five screens. |
| `setFidget(fidget)` | Persist the interaction choice. |
| `updateSettings(patch)` | Merge a partial settings update and persist it. |
| `startSession()` | Create an `ActiveSession` from the current settings and open the session screen immediately. No countdown. |
| `pauseSession()` | Set `pausedAt`; freeze the clock and disable the fidget. |
| `resumeSession()` | Add the pause duration to `pausedTotalMs`; clear `pausedAt`. |
| `endSession()` | Finalize, store `lastSession`, clear `activeSession`, and route to summary. Returns the finished session. |
| `setLastSession(session)` | Replace the summary session after feedback is saved. |
| `bootstrap()` | Called once on mount. Resume a recent active session or clear a stale one (> 12 h). |
| `setNotice()` / `dismissRecovery()` | Transient UI messages and recovery toast state. |

**Invariant:** session time is derived from timestamps, not incremented counters. This survives reloads and backgrounding.

```ts
elapsed = (pausedAt ?? now) - startedAt - pausedTotalMs
```

---

## 6. Session lifecycle

```text
Home / idle
   │ startSession()
   ▼
Active ── pauseSession() ──► Paused
   │                            │ resumeSession()
   │◄───────────────────────────┘
   │ endSession() + repo.save()
   ▼
Summary ── saveSessionFeedback() ──► Home
   │
   └── skip ──► Home
```

Rules implemented:

- Start is synchronous and immediate; no countdown, no sound, no ad.
- The active screen has no bottom navigation.
- Session controls are hidden behind a grip. Ending requires at least two deliberate taps.
- Timer display is off by default (`showSessionTimer: false`).
- Silent reminders are on-screen only; no notifications or audio.
- A reload during a session resumes the session if it is less than 12 hours old.
- A completed session is written to IndexedDB before the user leaves the summary.
- Feedback is optional and updates the same history row.

---

## 7. Component contracts

### `HomePage`

- Reads `settings` and actions from Zustand.
- Renders the ambient orb, fidget selector (`role="radiogroup"`), quick haptics, start action, settings footer, and history link.
- Fidget selection and start both trigger an optional confirmation haptic.
- No network, account, or onboarding steps.

### `WorryStone`

```ts
interface WorryStoneProps {
  sensitivity: number
  reduceMotion: boolean
  enabled: boolean
}
```

Owns one `StonePhysics` instance for its lifetime. Attaches pointer handlers to a full-screen `.fidget-stage`. Renders `StoneCanvas`.

### `StonePhysics`

```ts
class StonePhysics {
  pressed: boolean
  angle: number
  pose: {
    x: number; y: number
    vx: number; vy: number
    deformation: number
    targetDeformation: number
  }
  grab(): void
  drag(dx: number, dy: number, sensitivity?: number): void
  release(): void
  step(dtSeconds: number): void
  reset(): void
}
```

- Drag delta feeds a clamped target (max radial offset 36 CSS px).
- Spring constants: stiffness 190, damping 20.
- Release sets target to zero; the spring returns in roughly 500–900 ms.
- Deformation is normalized from the drag magnitude and used by the canvas.
- No React updates in the hot path.

### `StoneCanvas`

- Full-screen DPR-aware canvas (`devicePixelRatio` capped at 2).
- Draws a 108-segment organic path, an outer glow, a teal radial body, inner moving gradients, a specular highlight, and a rim light.
- Idle wobble uses low-amplitude sine terms; `reduceMotion` scales these down to 18%.
- On release, the physics spring animates the return; the loop is always driven by `requestAnimationFrame`.

**Deformation model**

```text
radius(θ) = 1
  + idleWobble(θ, t)
  + deformation * 0.16 * cos(2(θ - dragAngle))
  + deformation * 0.035 * cos(θ - dragAngle)
```

### `InfiniteDial`

```ts
interface InfiniteDialProps {
  sensitivity: number
  reduceMotion: boolean
  enabled: boolean
}
```

Owns one `DialPhysics` instance. Renders `DialCanvas`; the full screen is the gesture area.

### `DialPhysics`

```ts
class DialPhysics {
  tickInterval: number // 22° in radians
  pose: { rotation: number; velocity: number; dragging: boolean; tickFlash: number }
  begin(angle, now): void
  reanchor(angle, now): void
  move(angle, now, sensitivity?): { ticks: number; delta: number }
  end(): void
  step(dtSeconds): void
}
```

### `SessionPage`

- Reads the active session and settings.
- Requests wake lock while active (released on pause).
- Renders the selected fidget with an `enabled` flag derived from pause state.
- Owns the hidden control panel, pause layer, recovery toast, silent reminders, and session timer.
- Ending calls `finishActiveSession()` from `SessionController`.

### `SessionController`

```ts
finishActiveSession(): Promise<MeetingSession | null>
saveSessionFeedback(session, feedback): Promise<MeetingSession>
```

- Finalizes the session, writes to IndexedDB, and surfaces a non-blocking notice on failure.
- Feedback updates the same row by ID; it never creates a duplicate.

### `SessionRepository`

IndexedDB database `flow`, version 1, object store `sessions`, key path `id`, index `startedAt`.

```ts
save(session): Promise<void>
getAll(): Promise<MeetingSession[]>   // newest first
get(id): Promise<MeetingSession | undefined>
remove(id): Promise<void>
clear(): Promise<void>
```

### `HapticService`

Singleton configured by `useHaptics()`.

| Intensity | Stone pulse | Stone cadence | Dial tick | Tick cadence |
| --- | --- | --- | --- | --- |
| Off | none | — | none | — |
| Subtle | 6 ms | 500 ms (2/s) | 4 ms | 150 ms |
| Gentle | 10 ms | 330 ms (3/s) | 7 ms | 90 ms |

The service is constructed with an injectable vibration function, which makes rate limiting unit-testable. It detects `navigator.vibrate`, catches every exception, and calls `vibrate(0)` when disabled.

### `useWakeLock`

- Requests `navigator.wakeLock.request('screen')` when a session is active.
- Re-requests on `visibilitychange` if the document becomes visible again.
- Releases on pause/unmount.
- Reports `idle | active | unsupported | denied` so the session panel can tell the truth about the platform.

---

## 8. Gesture algorithms

### 8.1 Worry Stone

```text
pointerdown:
  capture pointer
  physics.grab()
  record last point

pointermove:
  dx = clientX - lastX
  dy = clientY - lastY
  physics.drag(dx, dy, sensitivity)
  if now - lastHapticAttempt >= 110ms:
    hapticService.pulse(now)   // service applies the real cadence

pointerup / cancel / lost capture:
  physics.release()
```

`physics.drag()`:

```text
gain = 0.62 * sensitivity
target = clampVector(target + delta * gain, maxLength = 36)
deformationTarget = min(1, length(target) / 36)
angle = atan2(target.y, target.x)
```

`physics.step(dt)` integrates:

```text
ax = (targetX - x) * 190 - vx * 20
ay = (targetY - y) * 190 - vy * 20
vx += ax * dt; x += vx * dt
vy += ay * dt; y += vy * dt
deformation += (targetDeformation - deformation) * (1 - e^(-12 dt))
```

Haptics are **not** fired per pointer event. The 110 ms gesture gate is a cheap local guard; `HapticService` enforces the actual 330/500 ms cadence.

### 8.2 Infinite Dial

**Angle from pointer**

```ts
θ = Math.atan2(y - centerY, x - centerX)
```

**Boundary-safe delta**

```ts
function normalizeAngleDelta(delta: number) {
  return Math.atan2(Math.sin(delta), Math.cos(delta))
}
```

This returns a value in `(-π, π]`, so crossing 0°/360° never causes a full-turn jump.

**Accumulation**

```text
delta = normalizeAngleDelta(currentAngle - lastAngle) * sensitivity
rotation += delta
velocity = 0.58 * velocity + 0.42 * clamp(delta / dt, -14, 14)
tickRemainder += abs(delta)
while tickRemainder >= 22°:
  tickRemainder -= 22°
  emit one haptic tick
```

- `rotation` is never wrapped; the dial is infinite.
- Tick haptics are based on accumulated angular travel, not pointer-event count.
- The haptic service further rate-limits ticks.
- A 26 px dead zone around the center re-anchors the angle without rotating. This prevents the “tiny movement near the center = huge spin” problem.
- On release, rotational velocity continues with `velocity *= e^(-3.4 dt)` and stops below 0.025 rad/s.
- The fling velocity is capped at 14 rad/s.

**Rendering**

- Concentric rings at radii `1, 0.82, 0.63, 0.45, 0.3` of the dial radius.
- 60 radial detents rotate at 0.55× the dial speed.
- Three luminous accent arcs rotate at 0.75×.
- Counter-rotating dashed inner ring at −0.42×.
- Orbiting marker shows the current rotation.
- Tick flash adds a brief ring and marker pulse.
- Dial target diameter is roughly 280–320 CSS px on a phone.

---

## 9. Design tokens

**File:** `src/styles/theme.css`

```css
:root {
  --obsidian: #050708;
  --deep-teal: #062b2a;
  --teal: #00bfa5;
  --mint: #73e6d0;
  --muted: #a6b3b1;
  --white: #ffffff;

  --bg: #050708;
  --bg-soft: #071012;
  --bg-raised: #0a1416;
  --surface: rgba(255, 255, 255, 0.035);
  --surface-strong: rgba(255, 255, 255, 0.09);
  --text: #edf8f6;
  --text-soft: rgba(237, 248, 246, 0.62);
  --text-faint: rgba(237, 248, 246, 0.38);
  --line: rgba(115, 230, 208, 0.11);
  --line-strong: rgba(115, 230, 208, 0.26);
  --teal-glow: rgba(0, 191, 165, 0.32);

  --radius-sm: 10px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 28px;
  --radius-pill: 999px;

  --font-sans: 'Inter Variable', 'Inter', system-ui, sans-serif;
  --frame-width: 480px;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}
```

**Type scale**

| Role | Size / weight |
| --- | --- |
| Hero | 28–33 px / 560–600, tight tracking |
| Page title | 24–25 px / 560 |
| Body | 13–15 px / 400–500 |
| Secondary | 10.5–12.5 px / 400 |
| Labels | 9.5–11 px / 600, letter-spaced uppercase |

**Rules**

- Backgrounds are near-black with a single low-opacity teal bloom.
- Surfaces use 3.5–9% white/teal fills, 1 px low-alpha borders, 18–24 px radii.
- No sharp or aggressive motion; 180–280 ms transitions with `--ease-out`.
- Active interaction screens contain no typography by default.
- Dim mode applies `filter: brightness(0.72) saturate(0.95)` to the fidget layer while keeping controls readable.
- `prefers-reduced-motion` and the in-app Reduce Motion setting both suppress idle animation.

Theme variants: `obsidian` (default) and `lagoon` (deep teal-tinted surfaces). The theme is applied via `document.documentElement.dataset.theme`.

---

## 10. Persistence and recovery

### Settings and active session

Zustand `persist` writes to `localStorage` under `flow.state.v1`:

```ts
partialize: (state) => ({
  settings: state.settings,
  activeSession: state.activeSession,
  lastSession: state.lastSession,
})
```

Because `ActiveSession` stores `startedAt`, `pausedAt`, and `pausedTotalMs` instead of a live counter, reloads do not lose or double-count time.

### Recovery rules

- On boot, if `activeSession` exists and is younger than **12 hours**, route straight back to the session and show a quiet “Session recovered” toast.
- If it is older than 12 hours, discard it and show a short notice. A multi-hour stale lock is more likely a forgotten tab than a real meeting.
- Completed sessions live in IndexedDB and are never auto-deleted.
- There is no cloud sync and no export in v1.

### Privacy

- No microphone, camera, contacts, or location APIs.
- No meeting recording or audio processing.
- No account, ads, analytics, or third-party scripts.
- No session data leaves the device.
- PWA service worker caching only caches the app shell and assets.

---

## 11. PWA configuration

**File:** `vite.config.ts`

- `registerType: 'autoUpdate'`.
- Manifest: name, short name `FLOW`, standalone, portrait, theme/background `#050708`.
- Icons: 192 px, 512 px, 512 px maskable, Apple touch icon, SVG favicon.
- Workbox precaches JS, CSS, HTML, SVG, PNG, and WOFF2.
- `navigateFallback: 'index.html'` for a single-page app.
- Offline smoke test verified with Playwright: after first load, disabling the network and reloading still serves the app shell.

**Deployment note:** if the app is hosted under a sub-path, adjust `scope` and `start_url` (or Vite `base`) together.

---

## 12. Performance, accessibility, and reliability

| Area | Implementation |
| --- | --- |
| Interaction loop | Canvas `requestAnimationFrame`; DPR capped at 2. |
| React render pressure | Pointer math stays in `StonePhysics` / `DialPhysics`; no per-move `setState`. |
| Haptic flood control | Local gesture gate + service-level cadence limits. |
| Layout stability | `100dvh` / `100svh`, safe-area insets, no fixed desktop heights. |
| Reduced motion | System media query plus in-app toggle; idle amplitudes reduced, route motion disabled. |
| Offline | Workbox precache; no runtime network calls. |
| Data integrity | Timestamp-based durations; IndexedDB upsert by session ID. |
| Accessibility | Real buttons/radios/switches, `aria-checked`/`aria-pressed`, visible focus rings, labels on all fidgets. |
| Touch hygiene | `touch-action: none`, pointer capture, context-menu suppression, no text selection. |
| Key limitation | A PWA cannot control Android brightness or guarantee haptics with the screen off. Wake Lock is a request, not a guarantee. |

The app should always remain usable if `navigator.vibrate` or `navigator.wakeLock` is missing. Settings explains the haptic limitation instead of hiding it.

---

## 13. Testing plan

### Automated (current)

`npm test` runs 23 Vitest assertions across four suites:

- `dialMath.test.ts` — boundary normalization, pointer angle, degree conversion, direction, detents, dead-zone re-anchor, fling cap, sensitivity, settling.
- `stonePhysics.test.ts` — clamping, sensitivity, spring return, reset.
- `sessionMath.test.ts` — elapsed time, pause subtraction, paused ending, minimum duration.
- `HapticService.test.ts` — cadence, subtle/gentle differences, independent ticks, disabled/off behavior, stop.

`npm run build` runs `tsc -b` before the Vite build, so type errors fail the release build.

### Device test script (Samsung S24)

Run through this before calling a release candidate finished:

1. Install the PWA to the home screen; launch standalone.
2. Start a session in under 5 seconds; confirm no onboarding.
3. Hold the phone below desk level and use the Worry Stone without looking.
4. Confirm the stone deforms under a thumb drag and returns on release.
5. Test Off / Subtle / Gentle; confirm the pulse rate is not overwhelming.
6. Rotate the dial both ways across 0°/360°; confirm no jump and no runaway inertia.
7. Test with haptics disabled and with vibration unsupported/blocked.
8. Enable dim mode; confirm the screen is comfortable in low light.
9. Enable timer and 15/30/60-minute reminder; confirm the reminder is silent.
10. Pause/resume; confirm the timer excludes the pause.
11. Reload mid-session; confirm recovery and elapsed time.
12. Close the tab mid-session; reopen after a few minutes; confirm recovery.
13. End a session; confirm summary and local history entry.
14. Clear history; confirm it disappears.
15. Go offline, reload, and repeat steps 3–6.
16. Check wake lock behavior; note that the screen may still sleep.
17. Measure battery over a 20–30 minute session and watch for thermal throttling.
18. Run reduced-motion mode and confirm idle motion is calm.

### Product validation

Do not validate both fidgets only together. Compare:

- a meeting without FLOW,
- a meeting with Worry Stone,
- a meeting with Infinite Dial.

Ask whether the participant could keep listening without looking, whether the interaction was comfortable, whether haptics were too strong/frequent, whether it became distracting, and whether they would voluntarily use it again.

---

## 14. Six-week implementation checklist

### Week 1 — Foundation (M1)

- [x] Scaffold Vite + React + TypeScript.
- [x] Design tokens, dark theme, responsive app frame.
- [x] Home screen with logo, ambient orb, fidget selector, start action.
- [x] Settings and history screens.
- [x] Shallow screen routing; no bottom navigation in session.
- [x] Persist settings and selected fidget.
- **Exit criteria:** a working mobile interface that fits a 360 × 780 viewport without horizontal scroll.

### Week 2 — Worry Stone engine (M2)

- [x] Canvas blob with organic path, gradient body, rim and glow.
- [x] Pointer capture and drag tracking.
- [x] Spring physics and deformation.
- [x] Resting/idle movement.
- [x] Rate-limited haptic pulses.
- [x] Reduced-motion behavior.
- **Exit criteria:** the stone feels continuous at 60 FPS on the S24 and returns to rest after release.

### Week 3 — Infinite Dial (M3)

- [x] Dial canvas with concentric rings, detents, accent arcs, marker.
- [x] `atan2` angle tracking and boundary-safe deltas.
- [x] Unlimited accumulated rotation.
- [x] Center dead zone.
- [x] Angular haptic ticks + service rate limiting.
- [x] Inertia with capped velocity and settling.
- **Exit criteria:** both directions work; crossing 0° causes no jump; fast flicks do not spin forever.

### Week 4 — Session engine (M4)

- [x] Start/pause/resume/end lifecycle.
- [x] Timestamp-based timer.
- [x] Hidden controls and pause layer.
- [x] Dim mode.
- [x] Wake Lock with visibility re-request.
- [x] Recovery snapshot and 12-hour staleness rule.
- [x] Silent reminders.
- **Exit criteria:** reload mid-session resumes; pause excludes time; no accidental exit path.

### Week 5 — Persistence and PWA (M5)

- [x] IndexedDB session repository.
- [x] History screen and stats.
- [x] Summary feedback and upsert.
- [x] Manifest, icons, service worker.
- [x] Offline precache.
- [x] Local-only privacy copy.
- **Exit criteria:** installable on Android; offline reload works; history survives restart.

### Week 6 — Device testing and release candidate (M6)

- [ ] Full S24 haptics matrix (Off/Subtle/Gentle; moving vs. static; screen on).
- [ ] Under-desk usability sessions with adults with ADHD.
- [ ] Battery and thermal measurement.
- [ ] Check PWA behavior after Android kills/reloads the tab.
- [ ] Decide whether the next interaction layer needs a native haptics bridge.
- [ ] Freeze v1.0 parameters, then instrument only with opt-in local feedback.
- **Exit criteria:** the interactions feel good enough that users would choose them voluntarily; haptics are a bonus, not a dependency.

---

## 15. Acceptance criteria map

| ID | Requirement | Where it lives |
| --- | --- | --- |
| FLOW-01 | Start session opens selected fidget immediately | `startSession`, `Router`, `SessionPage` |
| FLOW-02 | Switch interaction before starting | `HomePage`, `settings.selectedFidget` |
| FLOW-03 | Worry Stone responds continuously | `useStoneGesture`, `StonePhysics` |
| FLOW-04 | Infinite Dial rotates both ways | `DialPhysics`, `normalizeAngleDelta` |
| FLOW-05 | Haptics respect intensity | `HapticService` profiles |
| FLOW-06 | Haptic toggle disables all vibration | `hapticsEnabled` + `HapticService` |
| FLOW-07 | Dim mode reduces luminance | `.session.is-dim` brightness filter |
| FLOW-08 | Session timer tracks elapsed time | `sessionMath.elapsedMs`, `SessionTimer` |
| FLOW-09 | End session saves locally | `SessionController`, `SessionRepository` |
| FLOW-10 | History displays previous sessions | `HistoryPage` |
| FLOW-11 | Core features work offline | Workbox precache; no runtime network |
| FLOW-12 | Recover after accidental reload | Zustand persisted `activeSession` + `bootstrap()` |

---

## 16. Open risks and next steps

1. **Haptic reliability is the biggest unknown.** Validate on the actual S24 in Chrome and in standalone PWA mode. Do not infer quality from desktop Chrome.
2. **Screen-off behavior cannot be solved in a PWA.** If users need true eyes-free use with the screen off, a native Android bridge is the next architectural step.
3. **Wake Lock is not guaranteed.** The session UI tells the user when it is unavailable rather than pretending.
4. **Dim mode is visual only.** A website cannot set system brightness; the filter is a luminance reduction, not a hardware brightness control.
5. **No export in v1.** If users want to keep history across devices, add an explicit local export/import before considering cloud sync.
6. **Native back gesture.** A future iteration should intercept the Android back gesture during a session (show controls instead of leaving) and add a deliberate exit confirmation.
7. **Validation is not clinical.** The current pulse rates and animation constants are design starting points, not clinically validated values.
