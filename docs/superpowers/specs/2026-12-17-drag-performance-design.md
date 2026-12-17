# Drag performance: why dragging drops frames, and the fix

_2026-12-17. Branch `fix/drag-performance`, stacked on `feature/hpi` (#83). Closes the `DEFERRED.md`
entry "Drag performance threshold is loose, and its calibration is approximate" for its "Do next"._

## The problem

`e2e/drag-performance.spec.ts` (the `chromium-perf` project) drags Widget 1 across a 30-widget
dashboard at 4× CPU (calibrated) and requires a p95 frame time under 34 ms. At the 2026-10-28
baseline no frame was dropped (p95 16.7–16.8 ms). On 2026-12-16 the check failed outright (p95
50 ms) and sat at 33.3 ms locally, one frame step from the limit.

## What was measured (2026-12-17, this machine, production build)

**Frames, unchanged code** (`fc25036`+aac76a3, a copy of the check that logs every frame, 6 runs):
3–5 frames of 33–50 ms per drag of 77–79 frames; p95 33.3 ms in 5 of 6 runs. Same as the 2026-12-16
report (`.worktrees/hpi/.superpowers/sdd/2026-12-16-flakes/e2e-report.md`): each long frame is a
`pointermove` handler that retargets, then `flushSync()`, then reads layout.

**Chromium traces of the same drag, unthrottled** (`devtools.timeline` with invalidation
tracking; one trace each, so the numbers are rough):

- The heavy part is **style recalculation**, not layout. Each retarget forces one recalc of
  **530–610 elements (4.6–6.9 ms)**, inside `Flip.play` (`src/lib/layout/flip.ts`), the
  first `getBoundingClientRect` after `flushSync`.
- What invalidates them: "Inline CSS style declaration was mutated" on ~20 widget frames
  (`<section>`), 2 declarations each. `WidgetFrame.svelte` places each frame with **custom
  properties** (`style:--col`, `--row`, `--prow`, read by `[grid-column:var(--col)]` etc.). Custom
  properties inherit, so changing one on a frame restyles **every element inside it**. A retarget
  pushes ~20 frames, so ~20 whole subtrees are restyled.
- **The same drag at the October baseline** (`cd7041e`, same probe): 556 page elements, **15 per
  frame**; each retarget's recalc 290–340 elements (2.7–4.3 ms). **Now: 857 elements, 24 per frame**;
  530–610 per recalc. What grew: each title bar gained the **Minimize** and **Fullscreen** buttons and
  their SVG paths (the taskbar and fullscreen work, from 2026-10-29). The custom-property placement
  itself dates from 2026-10-20, so the cost was there in October, at about half the size.
- **Second cost: `Flip.play` forces 20–30 small style+layout passes per retarget.** For each frame
  it cancels the running animation, reads the frame's box, then starts a new animation; each cancel
  or start invalidates style, so the next read forces another pass (0.1–0.3 ms each, ~3–4 ms in
  total unthrottled). 65 forced-update calls per retarget handler.

**Experiment (not the fix as written): register the three properties non-inheriting**
(`@property --col { syntax: "*"; inherits: false; }`, likewise `--row`, `--prow`, in `src/app.css`):

- Each retarget's big recalc: **27–31 elements, ~1.1 ms** (from 530–610, 4.6–6.9 ms).
- The check's copy, 6 runs: **no frame over 16.8 ms in any run**, p95 16.7–16.8 ms, the October
  baseline. Calibration 3.89–4.01×.
- The longest move handlers went from 12.6–14.8 ms to 7.7–9.6 ms unthrottled; 3–4.5 ms of what's
  left is the second cost above.

**Not checked:** a real low-end Chromebook (still open in `DEFERRED.md`); CI hardware (this PR's
`e2e-chromium` job will show it); Firefox and WebKit traces (`@property` has the same meaning
there, and is inside the supported floor: Firefox 128, Safari 16.4, `src/lib/browser-floor.ts`,
but I haven't profiled them).

## The fix

1. **Placement properties don't inherit.** Rename the frame's and drop target's placement
   properties to names that say what they are (`--frame-col`, `--frame-row`, `--frame-prow`) and
   register them in `src/app.css` with `@property … { syntax: "*"; inherits: false; }`. A frame's
   placement change then restyles the frame, not its contents. Nothing inside a frame reads them
   (checked: only `WidgetFrame.svelte` and `DashboardGrid.svelte`'s drop target use them).
2. **`Flip.play` reads every box in one pass.** Cancel all running animations, read every item's
   box (one forced style+layout), then start the new animations. Same animations, same
   `skip`/`sized`/jump rules; only the order of reads and writes changes.
3. **The pointer handler.** After 1 and 2, a retarget still forces one style+layout inside the
   handler: FLIP must read where frames landed after the change, before the frame paints, and the
   dragged frame's offset is read right after. That pass is the layout the frame needs anyway; it
   is no longer the whole dashboard's styles. Options, for the user:
   - **(a) Leave it in the handler** (recommended; **chosen by the user, 2026-12-17**). Chromium already delivers `pointermove` once per
     frame, just before `requestAnimationFrame`, so moving the work to a frame callback would run the
     same single pass a moment later and save little; it would also make the frame move a frame
     after the pointer event, which pen, touch and the E2E checks currently don't have to allow for.
   - **(b) Move the move handler's work into `requestAnimationFrame`** (store the pointer in the
     event, retarget and position once per frame). Literally "not in the pointer handler", at the
     cost above.

Dragging behaves exactly as now: keyboard moves, the drop target, undo, phones (one column,
`--frame-prow`) and pens are untouched; no timing changes with (a).

## Guards

- **A browser test** that a widget frame's placement doesn't reach its contents: the computed
  `--frame-col` of an element inside a frame is empty (it fails on the current code, where the
  child inherits the value). This names the mechanism, so a future frame property that inherits
  again is caught without a performance run.
- **`flip.browser.test.ts`**: the existing FLIP tests must still pass (same animations), plus one
  that `play` reads all boxes before it starts any animation, if it can be checked without timing
  (e.g. a spy on `getBoundingClientRect` and `animate` call order).
- **The drag performance check, unchanged**: threshold, calibration and reference stay as they are.

## Docs

- `DEFERRED.md`: the drag entry's "Do next" is done; keep the entry for what's still open (the
  loose threshold, JS-only calibration, the real Chromebook), with this cause and the new numbers.
- `DEFERRED.md`: a new entry for upgrading to `@sjvair/map-sdk` 1.4.0 (from the session prompt).
- `ARCHITECTURE.md`: one line in the layout section that frame placement uses non-inheriting
  registered properties, and why.

## Result (2026-12-17, as built)

Same probe and frame-logging copy of the check, this machine:

- Longest retarget handlers, unthrottled: 4.2–5.4 ms (from 12.6–14.8 ms), with 2–4 style and
  layout passes (from 20–30) and 0.3–1.6 ms of forced work. Each retarget's recalc: 27–31
  elements.
- 12 runs of the check's copy: no frame over 16.8 ms in 11; one 33.3 ms frame in one; p95
  16.7–16.8 ms. Calibration 3.80–4.28×. Unchanged code, 6 runs: 3–5 frames of 33–50 ms each,
  p95 33.3 ms in 5.
