# HPI spec 2 (Data Portal section and Map shading) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Offer HPI in the Data Portal for the Map and draw it on the Map: tracts shaded by a chosen
field, an optional least-healthy-25% outline, a tract card, and toolbar controls.

**Architecture:** Two small additions finish the server (#370) and SDK (`release/5.2.0`) first;
map-sdk's additions run on their own plan (map-sdk `feature/hpi`). The dashboard then gets a
timeless-dataset rule, an HPI meta module, Map options (`hpiField`, `hpiOutline`, `hpiShown`), a
Data Portal section, a Map data block joining `getHPIValues` onto tract shapes, two map-sdk layers,
a card and toolbar controls.

**Tech Stack:** Svelte 5 (runes), TypeScript, Vitest (unit + browser), Playwright, map-sdk, `@sjvair/sdk`.

**Spec:** `docs/superpowers/specs/2026-12-15-hpi-spec-2-portal-and-map-design.md` (approved
2026-12-15); overall design `docs/superpowers/specs/2026-12-15-hpi-design.md`.

## Global Constraints

- Worktrees: dashboard `/home/alex/workspace/sjvair/data-dashboard/.worktrees/hpi` (`feature/hpi`);
  server `/home/alex/workspace/sjvair/sjvair.com/.worktrees/hpi-dashboard` (`feature/hpi-dashboard`,
  PR #370); SDK `/home/alex/workspace/sjvair/sdk-js/.worktrees/hpi` (`release/5.2.0`); map-sdk
  `/home/alex/workspace/sjvair/map-sdk/.worktrees/hpi` (`feature/hpi`, its own plan). No new branches.
- **Gates (the controller stops and asks the user):** after Task 2, the yes to merge #370 and the
  yes to release `@sjvair/sdk` `5.2.0`; before Task 7, the map-sdk release (its own plan ends with
  that yes). Tasks 3, 4 and 6 don't need either release and may run before them.
- No betas. Pins are exact: `@sjvair/sdk` `npm:@jsr/sjvair__sdk@5.2.0`, `@sjvair/map-sdk` the
  map-sdk HPI release (`1.2.0`).
- Metadata is the source of truth: labels, units, colours, bins, texts, links from the catalog or
  HPI meta. The dashboard's own words through Paraglide; formatting through `$lib/format`.
- Never colour alone; WCAG 2.2 AA; tabs, double quotes, no trailing commas; Svelte 5 runes only;
  theme tokens only (`token-discipline.test.ts`).
- Per task: only the touched test files, `npm run check`, `npm run lint`. Full `npm run test`,
  `npm run test:e2e` and `npm run build && npm run check:budget` once at the end (Task 11).
  Run vitest suites one after another, never in parallel. Browser tests have no catalog.
- `MapOptionsSchema` is a strict object: an unknown key fails the whole dashboard. Older documents
  must open unchanged.
- Server tests: `podman run --rm --network sjvaircom_sjvair-net --env-file .env.test -e BAM_MIRROR_ENABLED=0 -e TWILIO_AUTH_TOKEN=test-token -v /home/alex/workspace/sjvair/sjvair.com/.worktrees/hpi-dashboard:/app:z -w /app localhost/hpi-tmp-test pytest <path> -v`.
  SDK checks: `deno fmt --check`, `deno lint`, `deno check mod.ts`, the no-server test loop.
- No `git stash`. No Claude or AI attribution. Test results in plain words. Stop temporary servers
  when done.

## Review Focus

1. **An older dashboard** (no HPI keys, or a Map with pesticide use) opens and saves unchanged; a
   saved `hpiField` the catalog no longer lists falls back to `hpi-score` (Task 4).
2. **A Map with a date range and HPI on** keeps its When and resolution choices and never lists HPI
   as "not shown" (Task 3).
3. **Pollutant None with HPI on:** the Map frames normally and doesn't say "no monitors chosen"
   (Task 7).
4. **A viewer's toolbar field change** holds for the visit and Reset restores the saved field
   (Task 9).
5. **A tract with no HPI row, an unscored tract and a single blank field** each show the right
   reason in the legend row's accessible name and the card (Tasks 7–8).

---

### Task 1: Server: the short no-score label and the outline scale (#370)

**Files:** `camp/apps/hpi/fields.py` (TEXTS), `camp/apps/hpi/scales.py`, `camp/api/v2/hpi/endpoints.py`
(meta), `camp/api/v2/hpi/tests.py`, `camp/apps/hpi/tests/test_scales.py`, the server spec
(`docs/superpowers/specs/2026-12-15-hpi-dashboard-api-design.md`: a "Spec 2 additions" note),
`CLAUDE.md` (HPI section).

**Interfaces:** Produces meta `texts.no_score_label` = "No HPI score" (lazy) and meta top-level
`outline` = `get_hpi_outline_scale().to_json()`: `Scale(id="hpi-outline", label=<"Least healthy 25%
of California tracts">, units="", kind="category", source=SOURCE, levels=(ScaleLevel(key=
"least-healthy", label=<same>, color="#dd3497", tier=None, value=1, opacity=0),))` (RdPu; at least 3:1 on light and dark map backgrounds; changed 2026-12-15 after the final map-sdk review).

- [ ] Write failing tests: meta has `texts.no_score_label == "No HPI score"`; meta `outline` has
  one level, key `least-healthy`, `opacity == 0`, `value == 1`; `outline` is not in `scales`.
- [ ] Run them (fail), implement, run (pass); run `camp/apps/hpi camp/api/v2/hpi`.
- [ ] Commit `feat(hpi): a short no-score label and the outline scale in meta`; push (updates #370).

### Task 2: SDK: schema for the additions; looser `fields`/`scales` records (`release/5.2.0`)

**Files:** `lib/hpi/schemas/mod.ts`, `lib/hpi/types.ts`, `lib/hpi/fixtures/hpi_meta.json`
(recaptured from the server branch as in Task 1 of the SDK plan), `lib/hpi/schemas_test.ts`,
`CHANGELOG.md` (5.2.0: drop the beta line; say it needs sjvair.com #370 and that the HPI calls fail
against www.sjvair.com until it's deployed), the SDK spec (a "Spec 2 additions" note).

**Interfaces:** `texts.no_score_label: string`; `outline: Scale`; `fields` and `scales` become
`z.record(z.string(), …)` (keys typed as `HPIField | (string & {})` in the inferred type, so a new
server field doesn't fail parsing).

- [ ] Failing tests: the recaptured fixture parses; a meta with an extra `fields` key
  `"hpi-new"` parses; `outline.levels[0].key === "least-healthy"`.
- [ ] Run (fail), implement, run (pass); all SDK checks.
- [ ] Commit `feat(hpi): the outline scale and no-score label; fields can grow`; push to
  `release/5.2.0`.
- [ ] **Gate:** the controller asks the user for (a) the yes to merge #370 and (b) the yes to release
  `@sjvair/sdk` `5.2.0` (bump commit `chore: Release 5.2.0` on `release/5.2.0`, PR `release/5.2.0` →
  `main`, tag `v5.2.0` per sdk-js CLAUDE.md).

### Task 3: The timeless-dataset rule

**Files:** `src/lib/data/dataset-rules.ts`, `src/lib/data/dataset-rules.test.ts`,
`src/lib/get-data/resolution-offer.ts` (+ test), `src/lib/widgets/map/not-shown.ts` (+ test),
`src/lib/get-data/offer.ts` (+ test), `ARCHITECTURE.md` ("Datasets line up": the context-layer
exception, the user 2026-12-15).

**Interfaces:** `export const TIMELESS_DATASETS: ReadonlySet<string> = new Set(["hpi"])` (a fallback
for a catalog that doesn't list the dataset yet) and `export function isTimeless(layer: Pick<Layer,
"dataset">, catalog: CatalogEntry[]): boolean` (true when the dataset's catalog entry types all have
`resolutions: []`, or the catalog lacks it and it's in `TIMELESS_DATASETS`). `datasetOffers`,
`misfitsAt` and `effectiveResolution` skip timeless layers; `resolutionChoices` never marks a choice
`notOffered` because of one; `mapNotShown` never lists one; `offeredDatasets` keeps a timeless
dataset's entry types (not dropped for `offered` being empty).

- [ ] Failing tests: a Map data config with a pollutant layer and `{dataset: "hpi"}` and a 30-day range
  gets the same `effectiveResolution` and `resolutionChoices` as without the HPI layer;
  `mapNotShown` returns `[]` for it; `isTimeless` true for a catalog `hpi` with `resolutions: []`
  and for no catalog entry; false for `pesticide-use`; `offeredDatasets` with an `hpi` catalog entry
  and a type accepting `hpi` lists its entry types.
- [ ] Run (fail), implement, run (pass); `npm run check`, `npm run lint`.
- [ ] Commit `HPI: datasets with no time are context layers the dataset rules skip`.

### Task 4: Map options and the Data Portal's map functions

**Files:** `src/lib/widgets/map/options.ts` (+ test), `src/lib/get-data/map.ts` (+ test),
`src/lib/get-data/what-sections.ts` (+ test), `src/lib/data/index.ts` (adapter registration),
`src/lib/data/adapters/hpi.ts` (+ test).

**Interfaces:**
- `export const HPI = "hpi"`; `MapOptionsSchema` gains `hpiField: SafeIdSchema.optional()` (an
  `hpi-*` id or `"none"`), `hpiOutline: z.literal(true).optional()`, `hpiShown: z.literal(false)
  .optional()`; all three join `MAP_TOOLBAR_KEYS`.
- `export function hpiFieldOf(options: MapOptions, catalog: CatalogEntry[]): string | "none"` (saved
  field if the catalog's `hpi` lists it or it's `"none"`, else `"hpi-score"`; no catalog → saved
  or `"hpi-score"`).
- `get-data/map.ts`: `hasHPI(data)`, `setHPI(draft, on)` (on: push `{dataset: "hpi"}`, set
  `hpiField` absent (default); off: remove the layer and delete the three keys); `setHPIField(draft,
  field)`, `setHPIOutline(draft, on)` (turning the outline off with field `"none"` turns HPI off).
  `isMapShaped`, `toMapDraft`, `mapShowingOnly` handle the HPI step after pesticide use.
- `MAP_OWN` gains `HPI`. The adapter `hpiAdapter: DatasetAdapter` (`id: "hpi"`, `offered: () => []`,
  `target` and `fetch` reject: the Map's block fetches directly, as pesticide use's does).

- [ ] Failing tests: schema accepts `{hpiField: "hpi-pm25", hpiOutline: true, hpiShown: false}` and
  rejects `hpiOutline: false`; an old options object parses unchanged; `hpiFieldOf` falls back;
  `setHPI(on/off)` round trip leaves no keys; `isMapShaped` true for AQ + smoke + use + HPI;
  `whatSections` lists `hpi` for the Map with an `hpi` catalog entry.
- [ ] Run (fail), implement, run (pass); check, lint.
- [ ] Commit `HPI: Map options and the Data Portal's map functions`.

### Task 5: SDK pin and HPI meta module (after the 5.2.0 release)

**Files:** `package.json`, `package-lock.json` (`@sjvair/sdk` → `5.2.0`), `src/lib/data/hpi-meta.ts`
(+ test), `src/lib/data/metadata.ts` (`serverScale`/`scaleSource` `"hpi"` branch),
`src/lib/widgets/map/host/metadata.ts` (resolve `{dataset: "hpi", entryType}` incl. `"outline"`).

**Interfaces:** `export function hpiMeta(signal?: AbortSignal): Promise<HPIMeta>` (memoized per page,
failures forgotten, abort isolated as `pesticide-meta.ts`); `export function hpiScale(meta:
HPIMeta, field: string): Scale | null` (`"outline"` → `meta.outline`).

- [ ] Failing tests (stubbed SDK): one fetch for two calls; a failure retried; `hpiScale` for a field
  and for `"outline"`; the host metadata returns the field's scale for `{dataset:"hpi",
  entryType:"hpi-pm25"}`.
- [ ] Run (fail), implement, run (pass); check, lint.
- [ ] Commit `HPI: pin @sjvair/sdk 5.2.0; the HPI meta module and scales`.

### Task 6: map-sdk 1.1 upgrade (before the HPI release) — message keys and copy

**Files:** `package.json`/lock (`@sjvair/map-sdk` `1.1.2` now; Task 7 moves it to the HPI release),
`src/lib/widgets/map/messages.ts` (or wherever `MAP_MESSAGES` lives; + its test), `messages/en.json`.

- [ ] Run `npm run check` and the `MAP_MESSAGES` test after the bump: they fail on 1.1.0's 26 new
  keys, as they should. Add each key with dashboard wording (Paraglide); check the dashboard's
  copy for the monitor tooltip's "Updated {when}" against 1.1's wording.
- [ ] Run the map's browser tests (`src/lib/widgets/map/**/*.browser.test.ts`) one after another;
  fix anything 1.1 changed.
- [ ] Commit `Map: map-sdk 1.1.2`.

### Task 7: The Map's HPI block and layers (after the map-sdk HPI release)

**Files:** `package.json`/lock (map-sdk → `1.2.0`), `src/lib/widgets/map/data/hpi-block.svelte.ts`
(+ browser test), `src/lib/widgets/map/data/loaded.svelte.ts`, `src/lib/widgets/map/layers/HPILayers.svelte`,
`src/lib/widgets/map/layers/order.ts`, `src/lib/widgets/map/MapWidget.svelte`.

**Interfaces:** `class HPIBlock` with input `{ on: boolean; field: string | "none"; outline: boolean }`,
exposing `shading: DataSource | null`, `outline: DataSource | null`, `state: "loading" | "ready" |
"error"`, `tract(code): HPITractInfo | undefined` (`{ name, field: {value, percentile}, score:
{percentile, quartile, least_healthy}, leb: {value} , scored }`). It fetches `getHPIValues` for the
field, `hpi-score` and `hpi-life-expectancy` (memoized per field per page) and joins by code onto
`regionTypeShapes("tract")` features with refs `region:tract:<code>`. Shading features carry
`value` = percentile (or value for context fields), `noFigure` detail from `texts.not_scored` /
`not_covered` / `no_value`, `valueText` from `texts.percentile`. `HPILayers` draws the two
`shapesPlugin`s per the spec's "Drawing" (outline `style: "outline"`, `pickable: false`, `listed: false`, scale ref
`{dataset: "hpi", entryType: "outline"}`); `order.ts`: `hpi` before `fill`, `hpi-outline` after.
`MapWidget` frames on `pollutantLayer`, not `mainLayer`, and draws nothing for HPI when `hpiShown`
is false.

- [ ] Failing tests: the block's shading features for a fixture (3 tracts: scored, unscored, no
  row) carry the right `value`, `noFigure` and detail; the outline source holds only least-healthy
  tracts; pollutant None + HPI doesn't show "no monitors chosen".
- [ ] Run (fail), implement, run (pass); check, lint.
- [ ] Commit `Map: HPI tract shading and the least-healthy outline`.

### Task 8: The tract card

**Files:** `src/lib/widgets/map/HPITractCard.svelte` (+ browser test), `src/lib/widgets/map/hpi-tooltip.ts`,
`MapWidget.svelte` (mount, as `use-tooltip.ts`).

- [ ] Failing browser test: the card for a scored tract shows the name, the field label with value
  (units, precision) and the percentile sentence, the quartile words, and life expectancy; for an
  unscored tract the `not_scored` text and no ranks.
- [ ] Run (fail), implement, run (pass). Commit `Map: the HPI tract card`.

### Task 9: Toolbar

**Files:** `src/lib/widgets/map/toolbar/values.ts`, `toolbar.svelte.ts`, `wiring.svelte.ts` (+ tests).

**Interfaces:** `HPI_KEY`, `HPI_FIELD_KEY`, `HPI_OUTLINE_KEY`; a Layers row "Healthy Places Index"
(catalog label) bound to `hpiShown`; an HPI group with a grouped select (choices from meta groups,
`group` = group label; "None" first) bound to `hpiField`, and an outline checkbox bound to
`hpiOutline`.

- [ ] Failing tests: editor change writes the option through the toolbar's change path; a viewer's
  change is held for the visit and Reset restores the saved field.
- [ ] Run (fail), implement, run (pass). Commit `Map: HPI in the toolbar`.

### Task 10: The Data Portal's HPI section

**Files:** `src/lib/get-data/WhatSections.svelte`, `src/lib/get-data/HPIFieldPicker.svelte`
(+ browser test), `src/lib/get-data/get-data-view.browser.test.ts`, `messages/en.json`.

- [ ] Failing browser test: with Show as Map, the HPI section switches on (`setHPI`), the picker
  lists meta's groups in order with the field's summary under it, "None" plus outline unticked
  turns the section off, and the credit line and licence show with the full notice behind "?".
- [ ] Run (fail), implement (bits-ui Select with groups, labelled), run (pass). Commit
  `Data Portal: the HPI section`.

### Task 11: E2E, docs, full checks

**Files:** `e2e/documents-server.ts` (serve `hpi/3.0/meta/` and `values/` from the SDK fixtures and
the catalog's `hpi` entry), `e2e/hpi.spec.ts`, `ARCHITECTURE.md` (Map: the HPI section), `TODO.md`,
`DEFERRED.md` (anything deferred in the tasks), `CLAUDE.md` Key Libraries (`@sjvair/map-sdk` pin).

- [ ] E2E: add a Map, turn HPI on in the Data Portal, pick `hpi-pm25`, tick the outline; the legend
  shows the field's section and the outline row (assert drawing only where WebGL exists).
- [ ] Full checks: `npm run test`, `npm run test:e2e`, `npm run build && npm run check:build &&
  npm run check:budget` (report the number), `npm run lint`, `npm run check`.
- [ ] Commit `HPI spec 2: E2E and docs`; push.
