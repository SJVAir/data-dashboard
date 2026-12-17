# Drag performance: plan

Spec: `docs/superpowers/specs/2026-12-17-drag-performance-design.md`. Branch `fix/drag-performance`
(from `feature/hpi`), PR base `feature/hpi`. Run the touched test files per task; full checks once
at the end.

1. **Placement test first.** In the WidgetFrame/DashboardGrid browser tests, add: an element inside
   a placed frame has an empty computed `--frame-col` / `--frame-row` / `--frame-prow`. Run it on
   the current code with the old names swapped in: it fails, as it should (the child inherits).
2. **Non-inheriting placement.** Rename `--col`/`--row`/`--prow` to `--frame-col`/`--frame-row`/
   `--frame-prow` in `WidgetFrame.svelte` and `DashboardGrid.svelte` (drop target); register the
   three in `src/app.css` with `@property` (`syntax: "*"`, `inherits: false`). Run the new test, the
   grid and frame browser tests, `npm run check`.
3. **`Flip.play` in one read pass.** Cancel all, read all boxes, then animate. Add a
   `flip.browser.test.ts` case that every `getBoundingClientRect` in `play` comes before the first
   `animate` (fails on the current code). Run `flip.browser.test.ts` and the grid tests.
4. **Pointer handler:** only if the user picks option (b): move the move handler's work into one
   `requestAnimationFrame` per frame, keeping keyboard, resize, autoscroll and touch/pen paths as
   they are; run `pointer-drag` tests and `e2e/arranging*.spec.ts`.
5. **Measure.** A temporary frame-logging copy of the check (not committed), 6 runs, before/after
   numbers into the spec; one Chromium trace for the per-retarget recalc. Then the real check
   (`--project=chromium-perf`) unchanged.
6. **Docs.** `DEFERRED.md`: update the drag entry (cause, numbers, what's still open) and add the
   map-sdk 1.4.0 entry; `ARCHITECTURE.md`: one line on non-inheriting placement properties.
7. **Full checks** (`npm run check`, `lint`, `test`, `test:e2e`), then push, open the PR stacked on
   #83, wait for CI (this PR's `e2e-chromium` and #83's `e2e-full (firefox)`), tell the coordinator.
8. **Delete the temporary probes** (`e2e/zz-*.spec.ts`, the scratch October worktree) after showing
   the user the list.
