# HPI spec 3 (Neighborhood profile) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new widget type, the Neighborhood profile: one 2020 census tract's HPI (overall rank and
quartile, life expectancy, the 8 policy areas opening their indicators, context, credit), reached
from a tract, school or point, offered in the Data Portal and from the Map's tract card, with a CSV
carrying HPI's attribution.

**Architecture:** A tract resolver (point → 2020 tract through `lookupRegionPlace`) and a tract
record memo (`getHPITract`) sit beside spec 2's HPI meta memo. The type registers in the initial
bundle; its component, record model, formatting and CSV load lazily. Fields are read from the
record through meta's `column` (sjvair.com, `@sjvair/sdk` 5.3.0), so Tasks 7–10 wait for that pin
(Task 6). The four place-handling spots and the Data Portal's conversions come first (Tasks 1–5).

**Tech Stack:** Svelte 5 (runes), TypeScript, Vitest (unit + browser), Playwright, `@sjvair/sdk`.

**Spec:** `docs/superpowers/specs/2026-12-15-hpi-spec-3-neighborhood-profile-design.md` (approved
2026-12-15); overall design `docs/superpowers/specs/2026-12-15-hpi-design.md`.

## Global Constraints

- Worktree `/home/alex/workspace/sjvair/data-dashboard/.worktrees/hpi`, branch `feature/hpi`. No new
  branches. Never edit sibling repos; the sdk-js branch for `column` is read-only
  (`/home/alex/workspace/sjvair/sdk-js/.worktrees/hpi-meta-column`).
- **Gate (the controller stops and asks):** Task 6 needs `@sjvair/sdk` `5.3.0` released. Until then
  `package.json` and the lockfile keep `5.2.0`; never commit a `file:` or link pin. Tasks 1–5 don't
  need it. 5.2.0's types lack `column`, so nothing may read `column` before Task 6. _(Corrected
  2026-12-16: 5.2.0 doesn't strip it. The SDK never parses responses at runtime (`jsonCall`, and
  `HPIMeta` spreads each field), so `column` reached the dashboard; only the type lacked it.)_
- The shared local stack serves sjvair.com `main` without `column` until the server PR merges and
  the coordinator fast-forwards it: tests use fakes and fixtures, never live `column`.
- Metadata is the source of truth: every label, unit, format, precision, colour, level label, text
  and attribution from the catalog or HPI meta; the dashboard's own words through Paraglide
  (`messages/en.json`, then `npm run paraglide`); formatting through `$lib/format`. No list of tract
  columns or field ids in the dashboard beyond spec 2's `HPI_SCORE` / `HPI_LIFE_EXPECTANCY`.
- The tract year is meta's `vintage.tract_year` (2020). A point lookup returns tracts of every
  boundary version (checked locally 2026-12-15: 06019000600 v2010 and 06019000602 v2020 for one
  point); keep only `boundary.version === String(tract_year)`.
- Every percentile in meta's words (`texts.percentile`), never bare; never colour alone; WCAG 2.2
  AA; reduced motion respected.
- Type id `hpi-profile`. `time: "none"`, `accepts: { datasets: ["hpi"], maxPlaces: 1 }`,
  `placePicker: true`, `thresholds: false`, `analyzable: false`, `downloadable: true`, lazy `load`.
- Tabs, double quotes, no trailing commas, Svelte 5 runes only, theme tokens only
  (`token-discipline.test.ts`). Widgets take the platform from `useApp().platform`.
- Per task: only the touched test files (`npx vitest run --project unit <file>` or
  `npx vitest run --project browser <file>`, one file at a time, never in parallel), `npm run
  check`, `npm run lint`. Full `npm run test`, `npm run test:e2e`, `npm run build && npm run
  check:build && npm run check:budget` once, in Task 10. Bundle budget 250 KB (spec 2 ended ~221 KB).
- Subagent rule, word for word: "NEVER start, stop, restart, recreate or rebuild any shared
  container or image (sjvair db, redis, sjvaircom_*); if the stack is down, stop and report." Keep
  :40–:50 clear of heavy work.
- No `git stash`. No Claude or AI attribution. Test results in plain words ("the check fails on the
  current code, as it should"). Stop temporary dev servers as soon as they've served.

## Review Focus

1. **A point on a tract edge or a lookup returning old tracts:** the 2010 region is never used; the
   profile shows the 2020 tract (Task 1 test `keeps only the meta's tract year`).
2. **An unscored tract** (group quarters): ranks say `texts.not_scored`, context still shows, never
   "no data" or a low rank (Task 8 test `unscored tract shows the reason and its context`).
3. **The place changes while a record loads:** the old request is aborted and its answer never
   shows (Task 8 test `a stale answer never replaces the new place's`).
4. **A shared dashboard (read-only, viewer `shared`) whose point was swapped:** the widget shows the
   tract from its `region:tract` place with no lookup (Task 3 test `withSwaps gives a profile its
   tract`; Task 8 test `a tract place needs no lookup`).
5. **Meta lists a field whose column the record lacks** (server ahead of the SDK): that row is
   blank, nothing throws (Task 7 test `unknown column reads as blank`).

---

### Task 1: Tract resolver and tract record memo

**Files:**
- Create: `src/lib/data/hpi-tract.ts`
- Modify: `src/lib/data/hpi-meta.ts` (add the record memo and reset)
- Test: `src/lib/data/hpi-tract.test.ts`, `src/lib/data/hpi-meta.test.ts`

**Interfaces:**
- Produces:
  - `hpiTract(code: string, signal?: AbortSignal): Promise<HPITract | null>` in `hpi-meta.ts`:
    `getHPITract(code)` memoised per code for the page (a failure is forgotten and retried; a 404
    resolves `null`, detected as the SDK's `APIError` whose cause's `result.status` is 404 — read
    `node_modules/@sjvair/sdk/lib/http/requests.ts` near line 295 for the exact shape); one
    caller's abort rejects only that caller (`untilAborted`). `resetHpiMeta()` also clears it.
  - `type ProfileTract = { kind: "no-place" } | { kind: "area" } | { kind: "outside" } | { kind:
    "tract"; code: string; via: ChosenPlace | null }` (`via` is the school or point that led there,
    `null` for a tract place).
  - `type TractDeps = { tractYear(signal?: AbortSignal): Promise<number>; locate(source: string,
    code: string, signal?: AbortSignal): Promise<{ lat: number; lon: number } | null>;
    lookup(lat: number, lon: number, signal?: AbortSignal): Promise<RegionData[]> }` with
    `appTractDeps` (tractYear from `hpiMeta()`'s `vintage.tract_year`; locate through
    `getResolvers().locations.resolve` → its `point`; lookup through
    `lookupRegionPlace({ lat, lon, type: ["tract"] })`).
  - `tractAt(lat: number, lon: number, signal?: AbortSignal, deps?: TractDeps): Promise<string |
    null>`: coordinates rounded to 3 decimals as `createWebPointResolver` rounds them, looked up
    once per rounded point in memory only, the region whose `boundary.version ===
    String(tractYear)`, its `external_id`; a failed lookup rejects with a fresh error that names no
    coordinates (as `createWebPointResolver` does) and is retried next call.
  - `profileTract(place: PlaceRef | undefined, signal?: AbortSignal, deps?: TractDeps):
    Promise<ProfileTract>`: none or `default-place` → `no-place`; `region` of type `tract` →
    `tract` with `via: null` (no lookup); any other `region` → `area`; `location` → locate, then
    `tractAt` (`outside` when either gives null); `point` → `tractAt` (`outside` on null).

- [ ] **Step 1: Write the failing tests** (`hpi-tract.test.ts`, deps stubbed with `vi.fn`):
  - `keeps only the meta's tract year`: lookup returns `[{type:"tract", external_id:"06019000600",
    boundary:{version:"2010"}}, {…"06019000602", boundary:{version:"2020"}}]`, tractYear 2020 →
    `tractAt` resolves `"06019000602"`.
  - `a tract place needs no lookup`: `profileTract({kind:"region",type:"tract",code:"06019000602"})`
    → `{kind:"tract", code:"06019000602", via:null}`, lookup never called.
  - `an area is not a tract`: `{kind:"region",type:"county",code:"019"}` → `{kind:"area"}`.
  - `a school resolves through its point` (locate → point → lookup) with `via` the location place;
    `a point outside every tract is outside` (lookup `[]`); `no place` and `default-place` →
    `no-place`.
  - `one lookup per rounded point` (two calls 36.7371/36.7372 → lookup called once);
    `a failed lookup is retried and its error names no coordinates`.
  - In `hpi-meta.test.ts`: `hpiTract memoises per code`, `a 404 is null`, `a failure is retried`.
- [ ] **Step 2: Run them; they fail** (`npx vitest run --project unit src/lib/data/hpi-tract.test.ts`, then `hpi-meta.test.ts`).
- [ ] **Step 3: Implement** the interfaces above.
- [ ] **Step 4: Run them; they pass.** Then `npm run check` and `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: resolve a place to its 2020 tract; memo tract records"`

### Task 2: The type, its registration, and the change-place bar

**Files:**
- Create: `src/lib/widgets/hpi-types.ts`, `src/lib/widgets/hpi-profile/index.ts`,
  `src/lib/widgets/hpi-profile/module.ts`, `src/lib/widgets/hpi-profile/ProfileWidget.svelte`
- Modify: `src/lib/store/app.svelte.ts` (register after `outsideType`), `src/lib/places/replace.ts`,
  `messages/en.json`
- Test: `src/lib/widgets/registry.test.ts`, `src/lib/places/replace.test.ts`,
  `src/lib/widgets/hpi-profile/profile-widget.browser.test.ts`

**Interfaces:**
- Consumes: Task 1's `profileTract`, `ProfileTract`.
- Produces:
  - `hpi-types.ts` (initial bundle, imports nothing heavy): `HPI_PROFILE_TYPE = "hpi-profile"`;
    `isHPIType(type: string): boolean` (true for `HPI_PROFILE_TYPE`; spec 4 adds Ranked tracts);
    `onlyTracts(type: string): boolean` (true for the profile: it can't show an area).
  - `hpiProfileType: WidgetType` with the Global Constraints' fields, `label` and icon (a lucide
    icon of the builder's choice), sizes about `minSize {w:3,h:6}`, `defaultSize {w:4,h:10}`,
    `menu: () => []`.
  - `ProfileWidget.svelte` (`{ widget: WidgetInstance; fullscreen?: boolean }`): runs
    `profileTract(widget.data.place)` in an `$effect` with an `AbortController`, and shows the
    place states: `no-place` → the shared "choose a place" prompt with the place picker (as
    `OutsideWidget` uses `openPlacePicker`); `area` → the area note with "Change place"; `outside` →
    the no-tract note with "Change place"; lookup failure → `WidgetState` error with Retry;
    `tract` → a placeholder region (`data-profile-tract={code}`) Task 8 fills.
  - `replace.ts`: `canShow` also returns false when `onlyTracts(widget.type)` and `to` is a
    `region` whose type isn't `tract` (the profile keeps its own place); schools, points and tracts
    still move it.
- Messages (exact keys; wording the builder's, plain): `widget_hpi_profile_title`,
  `hpi_profile_area_note`, `hpi_profile_outside_note`, `hpi_profile_change_place`.

- [ ] **Step 1: Write the failing tests:**
  - `registry.test.ts` `the profile is a timeless one-place HPI data type`: `getWidgetType("hpi-profile")` has `time:"none"`, `accepts.datasets` `["hpi"]`, `placeLimit` 1, `downloadable` true, `analyzable` false; it is listed by `dataTypes()`.
  - `replace.test.ts`: `the bar never moves a profile to an area` (bar picks county with `others:true` → profile keeps its school, a Chart at the old place moves); `a school, point or tract moves a profile` (three cases).
  - `profile-widget.browser.test.ts` (stub Task 1's deps through the module's injectable deps or
    `vi.mock("$lib/data/hpi-tract")`): `no place shows the choose-a-place prompt`; `an area shows
    the area note with Change place`; `a point outside every tract shows the no-tract note`; `a
    failed lookup shows Retry and retrying looks up again`.
- [ ] **Step 2: Run them one file at a time; they fail.**
- [ ] **Step 3: Implement** the files above; `npm run paraglide` after editing `messages/en.json`.
- [ ] **Step 4: Run them; they pass.** `npm run check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: the Neighborhood profile type, its place states and the change-place rule"`

### Task 3: Sharing and the place picker resolve a profile's point to its tract

**Files:**
- Modify: `src/lib/sharing/points.ts`, `src/lib/places/PlacePickerDialog.svelte` (`regionOf`)
- Test: `src/lib/sharing/points.test.ts`, `src/lib/places/place-picker-dialog.browser.test.ts`

**Interfaces:**
- Consumes: Task 1's `tractAt`; Task 2's `isHPIType`, `onlyTracts`.
- Produces:
  - `pointSwaps`: for a widget where `onlyTracts(widget.type)`, the region is
    `{ type: "tract", code }` from `tractAt(point.lat, point.lon, signal)` (null when outside), not
    `placeRegion`; other widgets unchanged.
  - `swappedBar`: among applied swaps at the bar's point with a region, prefer one whose widget
    isn't `onlyTracts`; take a profile's tract only when no other widget at that point has a
    region. `PointSwap` gains nothing; `withSwaps` passes the widget types it already has.
  - `regionOf`: for a profile widget, `tractAt` → `{ type: "tract", code }` or null, before the
    existing lookup path.

- [ ] **Step 1: Write the failing tests:**
  - `points.test.ts`: `pointSwaps looks up a profile's point as its tract` (mock `$lib/data/hpi-tract`; `placeRegion` not called for it); `withSwaps gives a profile its tract` (place becomes `{kind:"region",type:"tract",code}`); `the bar prefers another widget's area` (profile first in order, Chart second, same point → bar is the Chart's ZIP); `the bar takes the tract when only a profile is at its point`.
  - `place-picker-dialog.browser.test.ts`: `a point picked for a profile becomes its tract` (with the dialog's existing harness).
- [ ] **Step 2: Run them; they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them; they pass.** `npm run check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: sharing and the place picker take a profile's point as its tract"`

### Task 4: The Data Portal shows and converts to and from the profile

**Files:**
- Create: `src/lib/get-data/hpi-types.ts`
- Modify: `src/lib/get-data/show-as.ts`, `src/lib/get-data/GetDataView.svelte`,
  `src/lib/get-data/WhatSections.svelte`, `src/lib/get-data/now.ts` (only if `NowDropped` needs a
  new note), `messages/en.json`
- Test: `src/lib/get-data/hpi-types.test.ts`, `src/lib/get-data/show-as.test.ts`,
  `src/lib/get-data/get-data-view.browser.test.ts`

**Interfaces:**
- Consumes: Task 2's `isHPIType`, `HPI_PROFILE_TYPE`; spec 2's `setHPI` (`get-data/map.ts`).
- Produces (`get-data/hpi-types.ts`, pure, unit-tested):
  - `toHPIDraft(draft: Draft, to: WidgetType): NowConversion` — keeps the first place (`fromWhere`,
    any kind), `layers: [{ dataset: "hpi" }]`, no `dateRange`/`resolution`/`timeSubRange`/
    `selection`/`thresholds`/`options`; `dropped` lists what went (existing `NowDropped` values:
    `"dates"`, `"overlays"`, `"places"`, `"alert"`, `"selection"`; add `"datasets"` with a Portal
    note only if no existing value says "these layers aren't shown here").
  - `hpiBase(draft: Draft): Draft` — from an HPI draft, a Chart draft at the same place with
    `DEFAULT_LAYER` and `DEFAULT_RANGE`, so the existing conversions run from it.
  - `showAsDraft`: `to` an HPI type → `toHPIDraft`; draft an HPI type → convert `hpiBase(draft)`,
    then add a `dropped` note that HPI isn't offered there; to the Map additionally `setHPI(draft,
    true)` on the result (HPI on, overall score). A school or point to a Chart/Table follows the
    existing `areaToLookUp` path in `switchType`.
- `GetDataView.svelte`: `timeless = type?.time === "none"` hides When (as `nowOnly` does) and the
  Data resolution control, never counts as blocked by range/resolution/level-only/no-pollutant, and
  `switchType` sends HPI conversions through `showAsDraft` (not `convertToNow`'s scale wait).
  `showAs` never blocks an HPI type (`typeBlock` skipped for it, as for now types).
- `WhatSections.svelte`: for an HPI type, only the HPI section, always on, with its catalog
  description and spec 2's attribution (credit, licence, full notice toggletip) and no field picker
  or toggle.

- [ ] **Step 1: Write the failing tests:**
  - `hpi-types.test.ts`: `a Chart of PM2.5 at two counties becomes a profile at the first, with only HPI` (dropped includes `"dates"`, `"places"`); `a school stays a school`; `hpiBase gives a Chart of the default layer and range at the same place`.
  - `show-as.test.ts`: `profile to Chart`, `profile to Map turns on HPI with the overall score`, `profile to Current conditions keeps the school`.
  - `get-data-view.browser.test.ts`: `Show as Neighborhood profile hides When and Data resolution and shows only HPI`; `the profile is never blocked`; `switching back to a Chart offers When again`.
- [ ] **Step 2: Run them; they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them; they pass.** `npm run check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "Data Portal: Show as Neighborhood profile"`

### Task 5: The Map's tract card opens a profile

**Files:**
- Create: `src/lib/widgets/map/open-profile.ts`
- Modify: `src/lib/widgets/map/MapWidget.svelte` (`cardActions`), `messages/en.json`
- Test: `src/lib/widgets/map/open-profile.test.ts`, `src/lib/widgets/map/map-widget.browser.test.ts`

**Interfaces:**
- Consumes: `HandOff` (`hand-off.ts`), `showInTarget` (`show-in.ts`), Task 2's `HPI_PROFILE_TYPE`.
- Produces:
  - `profileHandOff(code: string): HandOff` — `{ draft: { type: "hpi-profile", data: { place:
    { kind: "region", type: "tract", code }, layers: [{ dataset: "hpi" }] } }, leftOut: 0 }`.
  - `openProfile(app: AppContext, widgetId: string, code: string): Promise<void>` — navigates as
    `showIn` does (`showInTarget`, `skip` for a read-only dashboard), history state only.
  - `cardActions`: for the HPI shading layer's cards (its plugin id; find it in the HPI block /
    `MapWidget.svelte`), a button `m.map_hpi_open_profile()` running `openProfile` with the card's
    tract code read at the click; none in a preview (as the section card's D23 rule).

- [ ] **Step 1: Write the failing tests:** `profileHandOff` shape (passes `HandOffSchema.parse`);
  `openProfile navigates to the dashboard's new widget with the hand-off in state`; `a read-only
  dashboard goes to /data with skip`; in `map-widget.browser.test.ts`, `a pinned tract card offers
  Open as Neighborhood profile` and `a preview's card doesn't`.
- [ ] **Step 2: Run them; they fail.** **Step 3: Implement.** **Step 4: Run them; they pass.**
  `npm run check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "Map: the tract card opens a Neighborhood profile"`

### Task 6: Pin `@sjvair/sdk` 5.3.0 (gate)

**Files:** `package.json`, `package-lock.json`, `e2e/fixtures/hpi-meta.json`, unit-test meta fixtures
that build `HPIMeta` objects (grep `texts.percentile`/`no_score_label` under `src/` for them).

- [ ] **Step 1: Confirm 5.3.0 is released** (`npm view @jsr/sjvair__sdk versions` — `.npmrc` points `@jsr` at
  npm.jsr.io — or ask the controller). If not, stop: the controller pauses here.
- [ ] **Step 2: Pin** `"@sjvair/sdk": "npm:@jsr/sjvair__sdk@5.3.0"` exactly; `npm install`.
- [ ] **Step 3: Copy** the SDK's meta fixture (with `column`) to `e2e/fixtures/hpi-meta.json`; add
  `column` to each in-test meta field (from that fixture).
- [ ] **Step 4:** `npm run check`, `npm run lint`, the HPI unit and browser test files from spec 2
  (`src/lib/data/hpi-meta.test.ts`, `src/lib/widgets/map/hpi-*.browser.test.ts`, one at a time).
- [ ] **Step 5: Commit** — `git commit -m "Deps: @sjvair/sdk 5.3.0 (HPI meta names each field's column)"`

### Task 7: The profile's model and shared HPI formatting

**Files:**
- Create: `src/lib/hpi/format.ts`, `src/lib/hpi/profile.ts`
- Modify: `src/lib/widgets/map/data/hpi-block.svelte.ts` (re-export `percentileText`/`valueText`
  from `$lib/hpi/format` so the Map's callers don't change), `src/lib/widgets/map/HPITractCard.svelte`
  only if its imports must move
- Test: `src/lib/hpi/profile.test.ts`, `src/lib/hpi/format.test.ts` (move the block's existing
  formatter tests here)

**Interfaces:**
- Consumes: SDK 5.3.0 `HPIMeta` (`fields[id].column`), `HPITract`.
- Produces:
  - `format.ts`: `percentileText(meta: HPIMeta, percentile: number): string`, `valueText(info,
    value, units): string` (moved unchanged), `citationText(meta: HPIMeta, date: Date): string`
    (`attribution.citation` with `{date}` replaced by the Pacific date through `$lib/format`).
  - `profile.ts`:
    - `fieldValue(tract: HPITract, info: HPIFieldInfo): { value: number | null; percentile:
      number | null }` — reads `tract[info.column]` and, when `info.percentile`,
      `tract[info.column + "_p"]`; anything not a finite number (missing key included) is `null`.
    - `type ProfileRow = { id: string; label: string; units: string; info: HPIFieldInfo; value:
      number | null; percentile: number | null; scale: Scale | null }`.
    - `type Profile = { name: string; code: string; scored: boolean; quartile: 1|2|3|4|null;
      overall: ProfileRow | null; lifeExpectancy: ProfileRow | null; areas: { key: string; label:
      string; row: ProfileRow; indicators: ProfileRow[] }[]; context: { label: string | null; rows:
      ProfileRow[] } }`.
    - `profileOf(meta: HPIMeta, tract: HPITract, catalog: CatalogEntry[] | undefined): Profile` —
      overall = `HPI_SCORE`, life expectancy = `HPI_LIFE_EXPECTANCY`; areas = meta `groups` with an
      `entry_type`, in meta order, `row` that field, `indicators` its `entry_types`; context = the
      group whose fields have role `context` (its label), in its order; labels and units from the
      catalog's `hpi` entry types (fallback: the id, never invented English); `scored` from
      `hpi_quartile !== null`; `scale` from spec 2's `hpiScale`.

- [ ] **Step 1: Write the failing tests:** `profileOf orders areas by meta and nests their
  indicators`; `context last with its group label`; `fieldValue reads the column and its
  percentile`; `unknown column reads as blank`; `a context field has no percentile`;
  `citationText fills the Pacific date` (a UTC instant just after midnight UTC gives the previous
  Pacific day).
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass** (also
  `src/lib/widgets/map/hpi-card.browser.test.ts` to confirm the Map is unchanged). `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: the profile's model and shared formatting"`

### Task 8: The profile widget's body

**Files:**
- Create: `src/lib/widgets/hpi-profile/ProfileBar.svelte`, `src/lib/widgets/hpi-profile/AreaRow.svelte`
- Modify: `src/lib/widgets/hpi-profile/ProfileWidget.svelte`, `messages/en.json`
- Test: `src/lib/widgets/hpi-profile/profile-widget.browser.test.ts`

**Interfaces:**
- Consumes: Task 1's `hpiTract`, `profileTract`; Task 7's `profileOf`, `percentileText`,
  `valueText`, `citationText`; spec 2's `hpiMeta`; `getMetadata().catalog()`; `placeLabel` /
  `PLACE_VIEWER_KEY` for "which place led there"; `setGeneratedTitle`.
- Produces: the layout in the spec ("The widget", items 1–7) and its states:
  - Name; "The tract containing {place}" (`hpi_profile_via`) when `via` isn't null, `{place}` from
    `placeLabel` with the viewer.
  - `ProfileBar` (`{ percentile: number; scale: Scale | null; label: string; text: string }`): the
    level for the percentile from the scale's levels (colour fill, outlined, width = percentile),
    the level label and `text` beside it; `role="img"` with an `aria-label` carrying the label,
    level and text.
  - Overall row with quartile words; life expectancy value + percentile words; `AreaRow` per area: a
    `<button aria-expanded>` heading that opens its indicators (each label, value, percentile
    words; `texts.no_value` for a blank), summaries as the existing toggletip; open state local
    `$state`, not saved; disclosure animation off under reduced motion.
  - Context as a plain list with the group label (else `hpi_profile_context` heading) and the
    fields' `source` as the "Census figures" line; `texts.estimates` line; credit with the
    toggletip (citation through `citationText(meta, new Date())`, copyright paragraphs, licence, url).
  - States: not covered (`hpiTract` null → `texts.not_covered` and the tract code's region name if
    the regions resolver knows it); unscored (`texts.not_scored` where ranks would be, then
    context); loading; error with Retry (meta, catalog or record failure).
  - Generated title: the tract's HPI name (`setGeneratedTitle`).
  - Requests abort when the place changes.

- [ ] **Step 1: Write the failing tests** (stub `hpiMeta`, `hpiTract`, catalog and Task 1's deps;
  meta from `e2e/fixtures/hpi-meta.json`, a tract record fixture copied from the local stack's
  `/api/2.0/hpi/3.0/06019000602/` reply):
  - `shows the tract name and the school that led there`; `overall rank in meta's words with the quartile`; `life expectancy with its units`;
  - `areas in meta order, closed; opening one shows its indicators and sets aria-expanded`; `keyboard opens and closes an area`;
  - `unscored tract shows the reason and its context` (no bar, no "no data"); `not covered shows the server's text`; `a blank indicator shows no_value`;
  - `a tract place needs no lookup` (lookup stub not called); `a stale answer never replaces the new place's` (first record resolves after the place changes: only the second shows);
  - `the credit's toggletip holds the citation with today's Pacific date, the copyright and licence`;
  - `the bar's accessible name carries the level label and the percentile words`.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint` (token discipline included).
- [ ] **Step 5: Commit** — `git commit -m "HPI: the Neighborhood profile widget"`

### Task 9: The profile's CSV

**Files:**
- Create: `src/lib/hpi/profile-csv.ts`
- Modify: `src/lib/data/csv.ts` (`downloadDataCsv` hands an `isHPIType` type to the HPI CSV, by
  dynamic import), `src/lib/sharing/file-names.ts` (a date-less name), `messages/en.json`
- Test: `src/lib/hpi/profile-csv.test.ts`, `src/lib/widgets/download.browser.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 7.
- Produces:
  - `attributionLines(meta: HPIMeta, now: Date): string[]` — credit, `citationText(meta, now)`, each
    line of `attribution.copyright` split on `\n` (empty pieces dropped), licence, url; each a single
    RFC 4180 quoted cell. Spec 4 reuses it.
  - `profileCsv(meta: HPIMeta, profile: Profile | null, code: string, now: Date): string` — the
    attribution lines; then `texts.not_scored` (unscored) or `texts.not_covered` (`profile` null)
    as one quoted line when it applies; a blank line; header
    `tract,tract_name,group,entry_type,field,value,unit,percentile`; one row per field in profile
    order (overall, life expectancy, each area then its indicators, context; none when not
    covered), value and percentile as published, empty for null; CRLF line ends as `toCsv`.
  - `downloadProfileCsv(config: WidgetDataConfig, save: FileAccess["save"], viewer: PlaceViewer):
    Promise<CsvResult>` — resolves the tract (`profileTract`), throws "There is no data to
    download" for no place, area or outside; loads meta, catalog and record; saves
    `profileFileName(name)` as `text/csv`; `{ skipped: [] }`.
  - `profileFileName(tractName: string): string` in `file-names.ts` beside `dataFileName`, same
    sanitising, no dates.

- [ ] **Step 1: Write the failing tests:** `starts with the credit, dated citation, one line per
  copyright paragraph, licence and url`; `unscored adds the not_scored line and keeps every row
  with empty ranks`; `not covered has the note and only the header`; `rows follow profile order
  with entry types`; `a value with a comma or quote is quoted`; in `download.browser.test.ts`,
  `a profile's menu downloads its CSV through the platform`.
- [ ] **Step 2: Run; they fail.** **Step 3: Implement.** **Step 4: Run; they pass.** `npm run
  check`, `npm run lint`.
- [ ] **Step 5: Commit** — `git commit -m "HPI: the Neighborhood profile's CSV with HPI's attribution"`

### Task 10: E2E, docs and the full checks

**Files:**
- Modify: `e2e/map-data-server.ts` (`routeMapHPI` also serves `hpi/3.0/<tract>/` from a fixture and
  404 for unknown codes, and `regions/places/lookup/` for tract lookups returning a v2010 and a v2020
  region), `e2e/hpi.spec.ts`, `ARCHITECTURE.md`, `TODO.md`, `CLAUDE.md` ("Working notes (HPI)": the
  fourth place-handling spot and `isHPIType`)
- Create: `e2e/fixtures/hpi-tract.json`

- [ ] **Step 1: Write the E2E tests** in `e2e/hpi.spec.ts`: `Data Portal: Show as Neighborhood
  profile at a school adds a profile showing its tract`; `an area place shows the area note`;
  `opening a policy area by keyboard shows its indicators`; `Download data (CSV) starts with HPI's
  attribution`; `the Map's tract card opens a profile in the Data Portal`; `sharing a profile at
  your location shares its tract and the notice names it`; axe on the profile (bits-ui Selects
  closed, as the DEFERRED entry says).
- [ ] **Step 2: Run** `npx playwright test e2e/hpi.spec.ts --project=chromium`; fix until it
  passes.
- [ ] **Step 3: Docs:** `ARCHITECTURE.md` — the Neighborhood profile type (timeless HPI types,
  `isHPIType`), sharing a profile's point as its tract and the bar's preference, the change-place
  bar's `onlyTracts` rule, the HPI CSV layout (leading attribution lines; spec 4 reuses it);
  `TODO.md` status; `CLAUDE.md` working notes.
- [ ] **Step 4: Full checks, one after another:** `npm run test`; `npm run test:e2e`; `npm run
  build && npm run check:build && npm run check:budget` (report the initial bundle size in KB).
  Rerun a browser test that flakes under load alone before calling it a failure.
- [ ] **Step 5: Commit** — `git commit -m "HPI spec 3: E2E and docs"`; push.
