# HPI spec 4 (Ranked tracts) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new widget type, Ranked tracts: the 2020 census tracts in one or more areas (or every
Valley tract) as a sortable table of chosen HPI fields with the least-healthy flag, a saved "Least
healthy 25% only" switch, tract names that open their Neighborhood profile, and a CSV with HPI's
attribution.

**Architecture:** A tracts-in-areas memo over `getHPITracts` sits beside spec 3's tract memo. The
type registers in the initial bundle; its rows model, table, CSV and Data Portal field list load
lazily. Rows read fields through spec 3's `fieldValue` (meta `column`). The four place spots reuse
the Chart's areas-only rules. Spec 3's hand-off moves out of the Map's chunk so both widgets use it.

**Tech Stack:** Svelte 5 (runes), TypeScript, Vitest (unit + browser), Playwright, `@sjvair/sdk` 5.3.0.

**Spec:** `docs/superpowers/specs/2026-12-15-hpi-spec-4-ranked-tracts-design.md` (approved
2026-12-15); spec 3 `docs/superpowers/specs/2026-12-15-hpi-spec-3-neighborhood-profile-design.md`;
overall design `docs/superpowers/specs/2026-12-15-hpi-design.md`.

## Global Constraints

- Worktree `/home/alex/workspace/sjvair/data-dashboard/.worktrees/hpi`, branch `feature/hpi`. No new
  branches; never edit sibling repos. `@sjvair/sdk` stays `5.3.0`.
- Type id `hpi-ranked`. `time: "none"`, `accepts: { datasets: ["hpi"] }` (no `maxPlaces`),
  `placePicker: true`, `thresholds: false`, `analyzable: false`, `downloadable: true`,
  `optionsLabel`, lazy `load`. Layers: 1–8 `{ dataset: "hpi", entryType }`, unique entry types;
  order = column order; the first is the default sort. Options: `{ leastHealthyOnly: true }` only
  when on, a strict schema.
- `within_mode`: `contained` for a `county` or `tract` area, `overlaps` for every other area type;
  the edge note shows when any area is neither a county nor a tract. No area = every Valley tract
  (the list with no `region_id`; 978 tracts locally, 480 with `least_healthy_25pct=true`). The
  switch is the server's `least_healthy_25pct=true`.
- A tract code's first five digits are its county's region code (06019000602 → `county:06019`).
- Spec 3's rules hold: metadata as the source of truth (labels and units from the catalog, texts,
  formats, scales and attribution from HPI meta; dashboard words through Paraglide,
  `messages/en.json` then `npm run paraglide`); percentiles in meta's words (`percentileText`);
  never colour alone (the ⚑ carries words); "Data: {credit}" (`hpi_profile_credit`) and the
  estimates line; CSV percent fields × 100 rounded as spec 3's `fileValue`; Pacific dates;
  WCAG 2.2 AA; tokens only; Svelte 5 runes; widgets take the platform from `useApp().platform`.
- An unscored tract shows `texts.no_score_label` only in cells it has no value for; any field it
  has a value for shows normally. Rows with no value for the sorted field sort last in either
  direction; ties by tract code; default sort the first field ascending by percentile (least
  healthy first), by value for a context field.
- Per task: only touched test files (`npx vitest run --project unit <file>` /
  `npx vitest run --project browser <file>`, one at a time), `npm run check`, `npm run lint`. Full
  `npm run test`, `npm run test:e2e`, `npm run build && npm run check:build && npm run
  check:budget` once, in Task 8. Bundle budget 250 KB (spec 3 ended at 222.0 KB).
- Subagent rule, word for word: "NEVER start, stop, restart, recreate or rebuild any shared
  container or image (sjvair db, redis, sjvaircom_*); if the stack is down, stop and report." Keep
  :40–:50 clear of heavy work. No `git stash`. No Claude or AI attribution. Test results in plain
  words. Stop temporary dev servers as soon as they've served.

## Review Focus

1. **Several overlapping areas** (a city inside its county): each tract listed once (Task 1 test
   `merges areas without repeats`).
2. **Switch on with no least-healthy tracts:** the switch-specific empty message, not an error
   (Task 4 test `switch on with no matches says so`).
3. **A field the catalog no longer lists** (a saved entry type gone from the catalog): its column is
   left out, the widget still renders; the CSV leaves it out too (Task 3 test `unknown field is left
   out`).
4. **A read-only shared dashboard:** the switch works for the visit and is never saved (Task 4 test
   `view mode holds the switch for the visit`).
5. **Area changed or switch flipped mid-load:** the stale answer never replaces the new one (Task 4
   test `a stale answer never shows`).

---

### Task 1: Tracts in areas

**Files:**
- Create: `src/lib/data/hpi-tracts.ts`
- Test: `src/lib/data/hpi-tracts.test.ts`

**Interfaces:**
- Produces:
  - `type TractsDeps = { regionId(type: string, code: string, signal?: AbortSignal):
    Promise<string | null>; list(query: HPITractsQuery, signal?: AbortSignal): Promise<HPITract[]> }`
    and `appTractsDeps` (regionId through `getResolvers().regions.resolve` → its `id`, null for
    `null`/`"unsupported"`; list = `getHPITracts`).
  - `withinMode(type: string): "contained" | "overlaps"` (`contained` for `county`, `tract`).
  - `type TractsIn = { tracts: HPITract[]; missing: { type: string; code: string }[] }`.
  - `hpiTractsIn(areas: { type: string; code: string }[], leastHealthyOnly: boolean, signal?:
    AbortSignal, deps?: TractsDeps): Promise<TractsIn>` — no areas: one `list` with only
    `least_healthy_25pct` (when true); else per area its region id and `list({ region_id,
    within_mode, least_healthy_25pct? })`, merged by `tract` code in first-seen order; an area with
    no id goes to `missing`; rejects when every area is missing or any `list` rejects. Memoised per
    (sorted area keys, switch) for the page (a failure forgotten); one caller's abort rejects only
    that caller (`untilAborted`). `resetHpiTracts()` for tests.

- [ ] **Step 1: Write the failing tests:** `no areas lists every tract once` (query has no
  region_id); `the switch adds least_healthy_25pct=true`; `a county and a tract are contained, a city
  overlaps` (query per area); `merges areas without repeats`; `an unknown area is missing, the rest
  still list`; `every area missing rejects`; `memoised per area set and switch` (same set in another
  order → one call each); `one caller's abort rejects only that caller`.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: tracts in areas (contained for counties and tracts, overlaps otherwise)"`

### Task 2: The type, its options, registration and place spots

**Files:**
- Create: `src/lib/widgets/hpi-ranked/index.ts`, `src/lib/widgets/hpi-ranked/module.ts`,
  `src/lib/widgets/hpi-ranked/options.ts`, `src/lib/widgets/hpi-ranked/RankedWidget.svelte`
  (placeholder body `data-ranked-pending`, filled in Task 4), `src/lib/widgets/shared/hpi-hand-off.ts`
- Modify: `src/lib/widgets/hpi-types.ts`, `src/lib/store/app.svelte.ts`, `src/lib/places/replace.ts`,
  `src/lib/documents/schema.ts` (`widgetOptionsValid`), `src/lib/get-data/draft.svelte.ts`
  (`DraftSchema` options union), `src/lib/widgets/map/open-profile.ts` (re-export from the shared
  module), `src/lib/widgets/map/show-in.ts` (`showInTarget` moves to the shared module and is
  re-exported), `messages/en.json`
- Test: `src/lib/widgets/registry.test.ts`, `src/lib/places/replace.test.ts`,
  `src/lib/sharing/points.test.ts`, `src/lib/places/place-picker-dialog.browser.test.ts`,
  `src/lib/documents/schema.test.ts`, `src/lib/widgets/hpi-ranked/options.test.ts`,
  `src/lib/widgets/map/open-profile.test.ts` (still passes)

**Interfaces:**
- Produces:
  - `hpi-types.ts`: `HPI_RANKED_TYPE = "hpi-ranked"`; `isHPIType` true for it; `onlyTracts` false.
  - `options.ts`: `RankedOptionsSchema` (strict: `leastHealthyOnly: z.literal(true).optional()`),
    `rankedOptions(options: unknown): { leastHealthyOnly: boolean }`.
  - `hpi-hand-off.ts` (light: no Map or data-layer imports): `showInTarget` (moved unchanged),
    `profileHandOff(code)`, `openProfile(app, widgetId, code)` (moved unchanged),
    `rankedHandOff(place: ChosenPlace): HandOff` (`{ type: "hpi-ranked", data: { place, layers:
    [{ dataset: "hpi", entryType: "hpi-score" }] } }`), `openRanked(app, widgetId, place)`.
  - `replace.ts`: `areasOnly` true for `hpi-ranked`.
  - Messages: `widget_hpi_ranked_title`, `get_data_options_hpi_ranked`.
- Place spots: points.ts and `regionOf` need no code change (areas only); add tests that pin it.

- [ ] **Step 1: Write the failing tests:** registry `ranked tracts is a timeless HPI data type
  taking any number of areas` (`placeLimit` Infinity, `optionsLabel` set); replace `the bar never
  moves ranked tracts to a school or point`, `an area moves it`; points `ranked tracts never holds a
  point` (no swap); picker `the picker offers areas only for ranked tracts`; schema `ranked options
  accept leastHealthyOnly true only, reject unknown keys`; `older documents open unchanged`;
  `rankedHandOff` shape passes `HandOffSchema`.
- [ ] **Step 2: Run each; they fail.** **Step 3: Implement.** **Step 4: Run; they pass** (and
  `open-profile.test.ts`, `show-in.test.ts`). `npm run check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: the Ranked tracts type, its options and place rules; the HPI hand-off leaves the Map's chunk"`

### Task 3: Rows and sorting

**Files:**
- Create: `src/lib/hpi/ranked.ts`
- Test: `src/lib/hpi/ranked.test.ts`

**Interfaces:**
- Consumes: spec 3's `fieldValue`, `HPIFieldInfo`; catalog labels/units as `profileOf` reads them.
- Produces:
  - `type RankedColumn = { id: string; label: string; units: string; info: HPIFieldInfo }`.
  - `type RankedCell = { value: number | null; percentile: number | null }`.
  - `type RankedRow = { code: string; name: string; scored: boolean; leastHealthy: boolean | null;
    cells: RankedCell[] }`.
  - `rankedColumns(meta: HPIMeta, catalog: CatalogEntry[] | undefined, fields: string[]):
    RankedColumn[]` — in `fields` order, leaving out ids absent from `meta.fields`.
  - `rankedRows(tracts: HPITract[], columns: RankedColumn[]): RankedRow[]` (`scored` from
    `hpi_quartile !== null`, `leastHealthy` from `least_healthy_25pct`).
  - `type RankedSort = { by: "tract" } | { by: "field"; index: number }; dir: "asc" | "desc"`
    as `{ key: RankedSort; dir }`; `defaultSort(columns): { key; dir: "asc" }` (first field);
    `sortRows(rows, columns, sort): RankedRow[]` — field: percentile when the column has one, else
    value; nulls last both ways; ties by code; tract: name, numeric-aware (`Intl.Collator` with
    `numeric: true` through `$lib/format` if it has one).
  - `rankedCounts(rows): { tracts: number; leastHealthy: number }`.

- [ ] **Step 1: Write the failing tests:** `columns follow field order`; `unknown field is left
  out`; `rows read values through each column`; `default sort is the first field, least healthy
  first`; `nulls last in both directions`; `context field sorts by value`; `tract names sort
  numerically (Census Tract 2 before 10)`; `ties by code`; `counts`.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: Ranked tracts rows and sorting"`

### Task 4: The Ranked tracts widget

**Files:**
- Modify: `src/lib/widgets/hpi-ranked/RankedWidget.svelte`, `messages/en.json`
- Create: `src/lib/widgets/hpi-ranked/RankedTable.svelte`, `src/lib/widgets/hpi-ranked/LeastHealthySwitch.svelte`
- Modify: `src/lib/widgets/hpi-profile/ProfileWidget.svelte` (area note gains "Show as Ranked
  tracts" through `openRanked`, hidden in the Data Portal preview and on read-only views where Show
  in actions are hidden)
- Test: `src/lib/widgets/hpi-ranked/ranked-widget.browser.test.ts`,
  `src/lib/widgets/hpi-profile/profile-widget.browser.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3; spec 3's `hpiMeta`, `percentileText`, `valueText`, `citationText`, the
  Toggletip and credit pattern from `ProfileWidget.svelte`; `useTileOptions`, `tileOptions`,
  `changeTileOptions`; `getResolvers().regions` for area names.
- Produces: the spec's "The widget" items 1–5 and "States":
  - Header with area names (or `hpi_ranked_valley`) and `hpi_ranked_counts` ({tracts},
    {leastHealthy}); the switch (`hpi_ranked_least_healthy_only`) as a real switch writing
    `leastHealthyOnly` via `changeTileOptions` (removing the key when off); a `<table>` with
    caption, sort buttons in headers with `aria-sort`, tract names as buttons calling `openProfile`
    (hidden as buttons — plain text — where Show in actions are hidden: preview, no session), ⚑
    with `hpi_ranked_least_healthy` in its accessible name; cells: percentile words and value, or
    `texts.no_score_label` (unscored, no value) / `texts.no_value` (scored, no value); edge note
    `hpi_ranked_edge_note`; missing-areas note naming them; estimates and credit with toggletip;
    empty `hpi_ranked_none` / `hpi_ranked_none_least_healthy`; error with Retry; sticky tract column
    on narrow widths; generated title from the areas (or the Valley wording).
  - Requests abort when areas or the switch change.

- [ ] **Step 1: Write the failing tests** (stub `hpiMeta`, `hpiTractsIn`, catalog, regions):
  `header counts tracts and least healthy`; `rows in default order with percentile words and values`;
  `clicking a header sorts and sets aria-sort; again reverses`; `unscored tract shows no_score_label
  but its life expectancy`; `the switch turns on and refetches with leastHealthyOnly`; `switch on with
  no matches says so`; `view mode holds the switch for the visit` (no session change); `draft mode
  writes the draft`; `a tract name opens its profile`; `edge note for a city, none for a county`;
  `a missing area is named`; `a stale answer never shows`; `credit toggletip`; in the profile's
  tests, `the area note offers Show as Ranked tracts` and `not in the preview`.
- [ ] **Step 2: Run each; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint` (token discipline).
- [ ] **Step 5: Commit** — `git commit -m "HPI: the Ranked tracts widget"`

### Task 5: Data Portal conversions and options

**Files:**
- Modify: `src/lib/get-data/hpi-types.ts`, `src/lib/get-data/show-as.ts`,
  `src/lib/get-data/GetDataView.svelte`, `messages/en.json`
- Test: `src/lib/get-data/hpi-types.test.ts`, `src/lib/get-data/show-as.test.ts`,
  `src/lib/get-data/get-data-view.browser.test.ts`

**Interfaces:**
- Consumes: spec 3's `toHPIDraft`, `fromHPI`, `hpiBase`; Task 2's `RankedOptionsSchema`.
- Produces:
  - `toRankedDraft(draft: Draft): NowConversion` — areas kept (`fromWhere` areas; a school or point
    goes through `switchType`'s existing `areaToLookUp` path first); a profile's tract place →
    `{ kind: "region", type: "county", code: code.slice(0, 5) }` (the Portal checks it with the
    regions resolver; none → no area, note `"places"`); layers `[{ dataset: "hpi", entryType:
    "hpi-score" }]`, or the source's HPI field layers when it is already Ranked tracts; dates,
    thresholds, overlays dropped with notes.
  - From Ranked tracts: to the profile, `toHPIDraft` (first area; the preview shows the area note);
    to the Map, `fromHPI` with the first field shaded (`setHPIField`); to others, `hpiBase` at the
    same areas then `fromHPI`.
  - `GetDataView`: Ranked tracts' Where is areas-only and clearable (none = every Valley tract,
    with `hpi_ranked_valley` as the empty text); its options panel holds the switch
    (`get_data_options_hpi_ranked`), editing `draft.options`; no When/resolution (spec 3's
    `timeless`).

- [ ] **Step 1: Write the failing tests:** `a Chart at two counties becomes Ranked tracts at both,
  with the overall score`; `a profile's tract becomes its county`; `Ranked tracts to a profile keeps
  the first area`; `to the Map shades the first field`; `to a Chart keeps the areas`; browser: `Show
  as Ranked tracts offers no When, areas-only Where and the switch in its options`; `clearing Where
  shows the Valley wording`; `the switch saves with the widget on Add`.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "Data Portal: Show as Ranked tracts, its conversions and options"`

### Task 6: The Data Portal's field list

**Files:**
- Create: `src/lib/get-data/HPIFieldList.svelte`
- Modify: `src/lib/get-data/WhatSections.svelte`, `src/lib/get-data/hpi-types.ts` (field ops),
  `messages/en.json`
- Test: `src/lib/get-data/hpi-types.test.ts`, `src/lib/get-data/hpi-field-list.browser.test.ts`

**Interfaces:**
- Consumes: spec 2's `hpiChoicesOf` (`src/lib/widgets/map/hpi-choices.ts`, meta's groups) and the
  grouped Select used by `HPIFieldPicker.svelte`.
- Produces:
  - Pure ops on a Ranked tracts draft: `addHPIField(draft, id)`, `removeHPIField(draft, index)`,
    `moveHPIField(draft, index, by: -1 | 1)` (no-ops at the ends; remove never leaves zero; add
    ignores duplicates and the 9th).
  - `HPIFieldList` (`{ fields: string[]; choices; onadd; onremove; onmove }`): each chosen field a
    row with its catalog label, "Move up" / "Move down" buttons (disabled at the ends) and "Remove"
    (disabled on the last field), all with the field's name in their accessible names; an "Add a
    field" grouped Select listing fields not chosen, hidden at 8; an announcement (`role="status"`)
    after each change.
  - `WhatSections`: for Ranked tracts the HPI section shows `HPIFieldList` (the profile keeps no
    picker).
  - Messages: `get_data_hpi_add_field`, `get_data_hpi_move_up`, `get_data_hpi_move_down`,
    `get_data_hpi_remove_field`, `get_data_hpi_field_moved` and the like.

- [ ] **Step 1: Write the failing tests:** ops: `add appends, skips duplicates and the ninth`;
  `remove never leaves zero`; `move swaps and stops at the ends`; browser: `the list shows fields in
  order with move and remove`; `Move up reorders and announces`; `Remove is disabled on the last
  field`; `Add a field leaves out chosen fields and hides at 8`; keyboard through every control.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "Data Portal: choose and order Ranked tracts' fields"`

### Task 7: The Ranked tracts CSV

**Files:**
- Create: `src/lib/hpi/ranked-csv.ts`
- Modify: `src/lib/hpi/profile-csv.ts` (export `fileValue` for reuse, or move it to a shared
  `src/lib/hpi/csv-shared.ts` with `attributionLines`), `src/lib/data/csv.ts` (dispatch
  `HPI_RANKED_TYPE`), `messages/en.json`
- Test: `src/lib/hpi/ranked-csv.test.ts`, `src/lib/widgets/download.browser.test.ts`

**Interfaces:**
- Produces:
  - `rankedCsv(meta, columns: RankedColumn[], rows: RankedRow[], notes: { leastHealthyOnly:
    boolean; edge: boolean }, now: Date): string` — `attributionLines`, then the switch note
    (`hpi_ranked_csv_least_healthy_only`) and the edge note (`hpi_ranked_edge_note`) as quoted lines
    when they apply, a blank line, header `tract,tract_name,least_healthy_25pct` then per column
    `<entry_type>_value,<entry_type>_unit,<entry_type>_percentile`, rows in `defaultSort` order;
    values × 100 for percent fields (shared rounding); percentile empty for context fields;
    `least_healthy_25pct` `true`/`false`, empty when unscored; CRLF.
  - `downloadRankedCsv(config, save): Promise<CsvResult>` — areas from the widget's Where, the
    switch from its options, `hpiTractsIn`, meta, catalog; file name from spec 3's date-less helper
    with the areas' label (or the Valley wording).

- [ ] **Step 1: Write the failing tests:** `attribution lines first, then the switch and edge
  notes`; `header names each field's value, unit and percentile`; `percent values ×100`; `rows in
  the default sort, unscored last`; `least_healthy empty when unscored`; browser: `the menu downloads
  Ranked tracts' CSV`.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: the Ranked tracts CSV"`

### Task 8: E2E, docs and the full checks

**Files:**
- Modify: `e2e/map-data-server.ts` (`routeMapHPI` serves the list endpoint, `region_id`,
  `within_mode`, `least_healthy_25pct` and paging, from a fixture), `e2e/hpi.spec.ts`,
  `ARCHITECTURE.md`, `TODO.md`, `CLAUDE.md` (HPI working notes)
- Create: `e2e/fixtures/hpi-tracts-page.json` (a small real page from the local stack)

- [ ] **Step 1: Write the E2E tests:** `Show as Ranked tracts at a city lists its tracts with the
  edge note`; `sorting by a column by keyboard`; `the switch narrows to the least healthy and is
  saved`; `a tract name opens its profile in the Data Portal`; `adding, moving and removing fields
  in the Data Portal`; `Download data (CSV) starts with HPI's attribution and the switch note`;
  `the profile's area note opens Ranked tracts`; axe on the widget and the Portal (Selects closed).
- [ ] **Step 2: Run** `npx playwright test e2e/hpi.spec.ts --project=chromium` until it passes.
- [ ] **Step 3: Docs:** ARCHITECTURE.md (Ranked tracts, within_mode rule, the switch, the shared
  HPI hand-off, the CSV), TODO.md, CLAUDE.md working notes.
- [ ] **Step 4: Full checks, one after another, not in :40–:50:** `npm run test`; `npm run
  test:e2e`; `npm run build && npm run check:build && npm run check:budget` (report KB). Rerun a
  load flake alone.
- [ ] **Step 5: Commit** — `git commit -m "HPI spec 4: E2E and docs"`; push.
