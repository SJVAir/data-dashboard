# HPI on the Map follows Where: implementation plan

**Goal:** the Map's HPI shading and least-healthy outline cover only the tracts of the places in Where.

**Spec:** `docs/superpowers/specs/2026-12-15-hpi-spec-2-portal-and-map-design.md` → "Amendment
(2026-12-16): HPI follows Where" (approved by the user, 2026-12-16, with choice (b) for a school or
point). Read it first; it binds.

**Branch:** `feature/hpi` (worktree `.worktrees/hpi`). One task, test-first. Commit when its tests
pass.

## Global constraints

- Metadata is the source of truth; no hardcoded labels. Any new UI text goes through Paraglide
  (`messages/en.json`, then `npm run paraglide`). Expect none: the Map's existing "add a place"
  prompt is reused.
- The Where rules for a school and a point must be the sites' rules exactly. Share the code with
  `locationAreas` (`src/lib/widgets/map/data/locations.ts`), don't copy it.
- Areas → tracts by `hpiTractsIn(areas, false, signal)` (`src/lib/data/hpi-tracts.ts`), the Ranked
  tracts rule (contained for county/tract, overlaps otherwise).
- The Valley-wide loads in `HPIBlock` (shapes, meta, names, values) stay as they are and memoized; a
  change of Where must not refetch them.
- No flakes (CLAUDE.md "No flakes"): no fixed waits; don't poll inside a fake-timer window.

## Task 1: HPI follows Where

**Files:**
- Modify: `src/lib/widgets/map/data/locations.ts`: extract the Where → region refs step from
  `locationAreas` into an exported function, and have `locationAreas` use it, so its behaviour is
  unchanged.
- Create: `src/lib/widgets/map/data/hpi-where.ts`, the Where's tract codes.
- Modify: `src/lib/widgets/map/data/hpi-block.svelte.ts`: the block filters to the codes.
- Modify: `src/lib/widgets/map/data/loaded.svelte.ts`: pass the Where to the block.
- Modify: `src/lib/widgets/map/MapWidget.svelte`: HPI without a Where waits for a place.
- Tests: `src/lib/widgets/map/data/locations.test.ts` (unchanged behaviour still passes),
  `src/lib/widgets/map/data/hpi-where.test.ts` (new), `hpi-block.svelte.browser.test.ts`,
  `map-widget.browser.test.ts` (the HPI describe), `e2e/map.spec.ts` or `e2e/hpi.spec.ts` (one E2E).

**Interfaces:**
- `whereRegionRefs(data: WidgetDataConfig, signal?: AbortSignal): Promise<RegionRef[] | { unavailable: UnavailableReason }>`
  in `locations.ts`. A selection gives its areas; a region place gives itself; a school gives the
  first of its fallback keys the server resolves; a point gives `placeRegion` for the Map's main
  layer (`DEFAULT_LAYER` without one); no Where gives `[]`; `default-place` gives `place-unsupported`.
  These are the reasons `locationAreas` gives today.
- `hpiWhereCodes(data: WidgetDataConfig, signal?: AbortSignal, deps?): Promise<ReadonlySet<string> | { unavailable: UnavailableReason }>`
  in `hpi-where.ts`. No Where gives an empty set. Otherwise `hpiTractsIn(refs, false, signal)` →
  the codes of its tracts. It rejects as `hpiTractsIn` does when no area is found. `deps` lets tests
  stub refs and tracts.
- `HPIBlockInput` gains `where: WidgetDataConfig` and `whereKey: string` (`JSON.stringify(widgetWhere(data))`,
  as `loaded.svelte.ts`'s `#whereKey`). `HPIDeps` gains `codes(data, signal)`, by default
  `hpiWhereCodes`.

**Behaviour:**
1. The block fetches the Where's codes when it's on and `whereKey` changes, aborting the last
   request. It keeps the Valley-wide `#held` as it is, and `shadingFeatures` and `outlineFeatures`
   keep only shapes whose code is in the set.
2. While the codes load, the shading's status is `loading`. A rejected codes load sets
   `state = "error"`, which the widget shows as today's HPI note with Retry, and `retry()` asks
   again. `{ unavailable }` draws no tracts and isn't an error: the frame already says why (for
   example, a point outside the Valley).
3. `tract(code)` (the card) is unchanged: it answers for any loaded tract.
4. In `MapWidget.svelte`, HPI counts as drawing only with a Where: `drawsAnything` uses
   `hasHPI(widget.data) && whereSet`. Without a Where, HPI joins `needsPlace`, so a Map whose only
   layer is HPI shows the existing "add a place" prompt and makes no map.

- [ ] **Step 1: Write the failing tests:**
  - `whereRegionRefs`: a selection gives each area's ref; a school gives its first fallback key the
    server has; a point gives `placeRegion`'s; no Where gives `[]`. `locationAreas` tests still pass
    unchanged.
  - `hpiWhereCodes`: areas give `hpiTractsIn`'s codes; no Where gives an empty set without calling
    `hpiTractsIn`; unavailable passes through.
  - `HPIBlock`: with codes {A, C}, only A and C are shaded and outlined; a change of Where refilters
    without calling `values`/`shapes` again; empty codes draw nothing; a codes failure gives
    `state === "error"` and `retry()` asks again; a stale codes answer, overtaken by a newer Where,
    never shows (hold the first answer, answer the second, then release the first).
  - The Map widget: HPI with no Where shows the place prompt and creates no map; HPI with a Where
    draws.
  - E2E: a Map at the city of Fresno (`njyup`) with HPI on shades only the fixture's Fresno tracts.
    Check the request `routeHPIData` serves for `hpi/3.0/` with `region_id`.
- [ ] **Step 2: Run each new test; each fails for the missing behaviour.**
- [ ] **Step 3: Implement** as the interfaces above say.
- [ ] **Step 4: Run each touched test file alone** (browser files one at a time), then `npm run
  check` and `npm run lint`.
- [ ] **Step 5: Docs:** `ARCHITECTURE.md`'s HPI-on-the-Map paragraph says HPI follows Where (and
  why). `CLAUDE.md`'s HPI working notes say the Map's HPI uses `hpiWhereCodes`. Remove any claim that
  every Valley tract is shaded (grep "every Valley tract", "every current tract").
- [ ] **Step 6: Commit** (no AI attribution), staging only these files.
