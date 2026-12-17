# HPI spec 2: the Data Portal's HPI section and the Map shading — design

Status: approved by the user, 2026-12-15 (builder check done; my calls marked). Amended 2026-12-16
(HPI follows Where, approved by the user; see the end). Part of the HPI design
(`docs/superpowers/specs/2026-12-15-hpi-design.md`, approved 2026-12-15), which this follows and
narrows. Branch `feature/hpi` (data-dashboard); specs 3 (Neighborhood profile) and 4 (Ranked
tracts) follow on the same branch, which merges into `main` once, at the end.

## Decided by the user (2026-12-15)

1. **SDK: no betas; release when done** (the user, 2026-12-15). The SDK additions below go on
   `release/5.2.0`; then `@sjvair/sdk` `5.2.0` is released (with the user's yes), ahead of
   sjvair.com#370's deploy, with the changelog saying so. The dashboard pins `5.2.0` (it also brings
   5.1.0, additive). (`5.2.0-beta.1` was published earlier the same day; it isn't used.)
2. ~~**Every Valley tract is shaded,** as the Map's region fill draws every region of its type; the
   Map is framed on the widget's places as it is today. (The approved design said "the tracts
   inside the widget's places"; the user chose consistency with the fill.)~~ **Replaced
   2026-12-16:** the shading follows Where; see "Amendment (2026-12-16): HPI follows Where" at the
   end. The user had agreed to match the places they select, not "Fill regions by".
3. **The field is chosen in both places:** a grouped picker in the Data Portal and a select in the
   Map toolbar, editing the same saved value.
5. **map-sdk changes are in scope** (the user, 2026-12-15): one map-sdk branch `feature/hpi` from
   `main` (now 1.1.2) and one PR into `main`, released with the user's yes; the dashboard moves its
   map-sdk pin from `1.0.0` to that release on this branch. See "map-sdk additions".
6. **The preview's Map toolbar works** (the user, 2026-12-16, replacing the read-only preview
   toolbar of 2026-11-13): every row edits the Data Portal's draft as it edits saved options on a
   dashboard, so HPI's field and outline can be set from the toolbar or the left panel and stay in
   step. Applied with the draft, dropped when it's discarded. See `ARCHITECTURE.md` → "The Map
   tile's toolbar".
4. Earlier, in the approved design: HPI is a **context layer** that the "Datasets line up" rule
   doesn't cover; attribution is text only.

## What the person sees

**Data Portal, What, with Show as Map.** A section "Healthy Places Index" (the catalog label),
after the Map's own sections, in catalog order:

```
Healthy Places Index                                         [ off | on ]
  Community conditions linked to life expectancy, ranked for every
  California census tract.                     (catalog description)
  Shade tracts by   [ Healthy Places Index score            ▾ ]
                      Overall · Economic · … · About the people (groups)
  [x] Outline the least healthy 25% of California tracts
  Data: California Healthy Places Index, Public Health Alliance of
  Southern California · Noncommercial use only  (?)   (credit + licence; ? = full notice)
```

- The picker lists meta's groups in order: Overall (score, life expectancy), each policy area (its
  own field, then its indicators, indented), About the people. Each option shows its label; the
  field's `summary` shows under the picker for the chosen field.
- "Shade tracts by" can be "None" (only the outline). The section can't be on with both off: turning
  both off turns the section off.
- Offered only when Show as is Map in this spec (the Profile and Ranked tracts types add themselves
  in specs 3 and 4).

**Map.**
- Every current tract shaded by the field's percentile on the field's scale from meta (context
  fields by value), under the air-quality fill and above the basemap; the legend section titled
  with the field's label, units line "Healthier than …% of California tracts" style labels from
  the scale's levels, and a legend note: meta `texts.estimates` and "Data years: 2015–2019" (from
  `vintage`).
- Tracts with no figure: one legend row, labelled with the server's short `texts.no_score_label`
  ("No HPI score"); the reason (`not_scored`, `not_covered` or `no_value`) is each tract's
  `detail` (beside the label in its accessible name, and in its tooltip).
- The outline: least-healthy tracts drawn as an unfilled outline (a second tract layer on the
  server's outline scale), above the air-quality fill, with its own legend row.
- Hover/click a tract: a card with the tract's name, the field (value with units and precision,
  and its percentile in `texts.percentile` words), overall HPI rank and quartile wording, and life
  expectancy. (The "open as Neighborhood profile" action arrives with spec 3.)
- Toolbar: a "Healthy Places Index" row in Layers (show/hide), and an HPI group with the field
  select (same groups) and the outline toggle, as pesticide use has its row and figure select.
- Attribution: map-sdk's attribution for the `hpi` dataset is the catalog `source`, as for every
  dataset; the legend note carries the credit line too.

## What is stored

- The layer: `{ dataset: "hpi" }` (no `entryType`), present while the section is on.
- Map options (`MapOptionsSchema`, a strict object), all in `MAP_TOOLBAR_KEYS`, as pesticide use
  keeps its figure in `useFigure` (my call after the builder check: the toolbar writes only options,
  and a viewer's toolbar changes are held per option for the visit and cleared by Reset; a field in
  the layer couldn't be):
  - `hpiField`: the shaded entry type, or `"none"` (outline only). Missing = `hpi-score`.
  - `hpiOutline: true` (only `true` stored; missing = no outline).
  - `hpiShown: false` (only `false` stored; missing = shown).
- The Portal and the toolbar edit the same options (through `applyChange`, undoable, for editors).
  Turning the section off in the Portal removes the layer and the three keys. A viewer can set the
  field to "None" and the outline off for the visit; that draws nothing, and Reset restores it.
- **Defaults when the section is turned on** (my call): field `hpi-score`, outline off.
- Older documents have none of these and open unchanged. A saved `hpiField` that the catalog no
  longer lists falls back to `hpi-score`, as `useFigureOf` does.

## How it works

- **Catalog and offer.** An `hpi` adapter joins `ADAPTERS` (`data/index.ts`) so the offer
  machinery knows the dataset. The offer treats a timeless dataset's entry types as offered (not
  dropped for having no levels), so specs 3 and 4 can list them. HPI is added to
  the Map's own sections (`MAP_OWN`, `what-sections.ts`) like pesticide use, not to the Map's
  `accepts.datasets`. `isMapShaped`, `toMapDraft` and `mapShowingOnly` (`get-data/map.ts`) learn
  the HPI step, after pesticide use.
- **Which layer leads the Map.** The Map frames and takes its main input from the pollutant layer
  (`pollutantLayer`), never the HPI layer: with pollutant None and HPI on, the Map is not "no
  monitors chosen". `mainLayer` itself is unchanged (the HPI layer will lead the Profile and Ranked
  tracts types).
- **No dates.** `dataset-rules.ts` treats a layer whose dataset's catalog entry types all have
  `resolutions: []`, or whose dataset the catalog doesn't list yet but is known timeless (`hpi`), as
  **timeless**: it is left out of `layerOffers`, `datasetOffers`, `misfitsAt`
  and the resolution choices (`resolution-offer.ts`), and `not-shown.ts` never hides it. The rule
  is written once there, not as an `hpi` special case, and `ARCHITECTURE.md` → "Datasets line up"
  records the exception (context layers: no time, so nothing to line up).
- **Meta.** A memoized `hpiMeta()` module (`data/hpi-meta.ts`, like `pesticide-meta.ts`) over the
  SDK's `getHPIMeta`; `metadata.ts`'s `serverScale`/`scaleSource` get an `"hpi"` branch, and the
  Map host's metadata (`widgets/map/host/metadata.ts`) resolves `{ dataset: "hpi", entryType }`
  scale refs from it, and the outline's scale.
- **Data.** An HPI block (`widgets/map/data/hpi-block.svelte.ts`) fetches `getHPIValues(field)`
  (memoized per field for the page), joins it by tract code onto `regionTypeShapes("tract")`, and
  exposes a map-sdk `DataSource` (shading) and one for the outline. It fetches the shaded field, and
  `hpi-score` and `hpi-life-expectancy` too (the outline's `least_healthy`, and the card's rank,
  quartile and life expectancy). States
  `loading / ready / error` as the use block's. No polling (static data).
- **Drawing.** `layers/HPILayers.svelte`: two `shapesPlugin`s (ids `hpi`, `hpi-outline`):
  shading with `noFigure: "outline"`, `noFigureLabel`, `detail`, `legendUnits`, `legendNote` and
  each tract's `valueText` (the percentile in `texts.percentile` words); the outline in map-sdk's new
  outline style, not pickable, on its own scale ref `{ dataset: "hpi", entryType: "outline" }` (so
  its legend section and attribution are its own). `layers/order.ts` places `hpi` below `fill` and
  `hpi-outline` above it. **Where the air-quality fill is drawn over a tract, a click picks the
  fill's region** (the topmost), as today; the tract's card is reached with the fill hidden or in
  the map's list (my call).
- **Card.** `HPITractCard.svelte` through a tooltip helper like `use-tooltip.ts`; text from meta
  (labels, `texts.percentile`, `texts.quartile`), numbers through the `format` module.

## map-sdk additions (map-sdk `feature/hpi`, additive; minor release)

1. **An outline style for shapes:** `shapesPlugin` `style: "outline"` draws no fill and the edge in
   the level's colour at full line opacity (whatever the level's fill opacity), with a legend swatch
   drawn as that coloured outline.
2. **Not pickable:** `shapesPlugin` `pickable: false`: its features never take hover or clicks, which
   pass to the layer below.
3. **Value text:** an optional `valueText(props)` on `shapesPlugin`: already-translated text used in
   place of value + units in the list row, the view summary and accessible names.
4. **Grouped selects:** an option `select`'s choices may carry `group` (already-translated); the
   control renders `<optgroup>`s in choice order.
5. `regionsPlugin` is unchanged: the dashboard uses `shapesPlugin` directly, as its pesticide layers
   do (map-sdk spec, 2026-12-15). `valueText` applies to features with a level (the list row, its
   accessible name, the tooltip; the view summary shows no values). The outline layer passes
   `listed: false`, or every least-healthy tract would be listed twice.

Its spec goes in map-sdk's `docs/superpowers/specs/` (specs live in the repo they change); its
deferrals in map-sdk's `DEFERRED.md`. Released from `feature/hpi` with the bump in that PR (the
branch rule, 2026-12-15), after map-sdk `1.1.2` is published. The additions don't need the SDK's
HPI module, so map-sdk's peer range stays on finals (`^5.1.0`) and map-sdk releases on its own
schedule (the coordinator's advice, which I agree with). The dashboard's `5.2.0` pin meets it.

**Moving the dashboard from map-sdk `1.0.0`** takes in 1.1.0's 26 new message keys: the dashboard's
`MAP_MESSAGES` table (a `Record<MessageKey, …>`, with its test) and its Paraglide catalog add them,
and its copy is checked against 1.1's "Updated {when}" wording. This is part of spec 2's work.

## Server additions (sjvair.com#370, same branch)

- `texts.no_score_label`: "No HPI score".
- `outline`: a one-level category scale for the least-healthy outline (key `least-healthy`, label
  `texts.quartile["1"]`'s words, a dark colour with `opacity: 0` so only the edge shows), served at
  meta's top level (not in `scales`, which is keyed by entry type).
- The SDK keys `fields` and `scales` by an exhaustive enum of the 43 ids, so a field the server adds
  later would break `getHPIMeta`: loosen both to string-keyed records (ids typed, not enforced), so
  the catalog can grow. A missing id still fails the tests.
- The SDK schema follows, pushed straight to `release/5.2.0` (no separate PR; the user, 2026-12-15),
  before `5.2.0` is released.

## Rules this keeps

- Metadata is the source of truth: every label, unit, colour, bin, text and link from the catalog
  or meta. Paraglide only for the dashboard's own UI words ("Shade tracts by", "None", "Outline …"
  if the server doesn't send it, the toolbar's row name falls back to the catalog label).
- Never colour alone: legend rows carry the scale's level labels; the card states the percentile in
  words.
- WCAG 2.2 AA: the picker is a labelled bits-ui Select with groups (keyboard, screen-reader group
  names); toolbar controls as the existing ones.
- Lazy: HPI code loads with the Map's lazy chunk; the initial bundle stays under 250 KB.
- Tests: unit tests for the timeless rule, the map shape functions and the options; browser tests
  for the section and the toolbar; an E2E with the fake server serving meta and values (the E2E
  fake copies the server's shapes, `e2e/documents-server.ts`). The no-WebGL Firefox CI case
  asserts drawing only where WebGL exists.

## Deferred (recorded in `DEFERRED.md` in this change)

- Nothing new beyond the HPI design's entries.

## Left to the builder

- Layout of the section and the card within the design system.
- Whether the picker's groups render the policy area's own field as the group's first option or as
  a selectable group heading.

## Amendment (2026-12-16): HPI follows Where

**Why.** Testing on the dev server, the user saw HPI shade every tract in the Valley whatever Where
held. Decision 2 was written as "consistency with the fill", meaning "Fill regions by", which colours
every region of a type across the Valley and is off by default. The user had meant the places chosen
in Where. On the Map, the layers that belong to the person's places already follow Where, and HPI
should too:
- **Monitors:** "every monitor of `types` inside the regions `regionIds`", the Where's regions
  (`src/lib/widgets/map/data/scope.ts`).
- **Schools and child-care sites:** they draw only inside a Where (`sitesIdle` in `MapWidget.svelte`).
- With no Where, both draw nothing and the Map says a place is needed (`needsPlace`).

The Valley-wide layers stay as they are: smoke and fire, spray notices, pesticide use and the region
fill.

**What the person sees.** HPI shades, and outlines (the least healthy 25%), only the tracts of the
places in Where:
1. **Areas** (one area, or a selection of up to 25): the tracts in them, by the same rule as Ranked
   tracts, so the two widgets agree. That means `hpiTractsIn` (`src/lib/data/hpi-tracts.ts`): whole
   tracts inside a county or tract, tracts overlapping a city or other area, merged by code. An area the server doesn't know adds no tracts. If none can be found, HPI draws no tracts and shows no
   error, as for a point outside the Valley: Retry couldn't fix it, and the frame already says the
   region can't be found (changed in review, 2026-12-16). A failed load still shows HPI's error note
   with Retry.
2. **A school or point** (a Where holds at most one): **the region the Map's other layers use**
   (the user, 2026-12-16, choice (b) below). For a point, the region `placeRegion` gives, as the
   frame, monitors and sites use. For a school, the first of its fallback keys (ZIP, city, county)
   the server has, as the sites use. HPI then shades that region's tracts by rule 1.
3. **No Where:** no tracts are shaded. HPI joins the layers that wait for a place: the Map's
   "needs a place" state (`needsPlace`) counts HPI as idle, so a Map whose only drawn layer is HPI
   shows that prompt instead of an empty map.

The Map's frame, the tract card, "Open as Neighborhood profile", the legend, the toolbar and the Data
Portal's HPI section don't change. Only fewer tracts are drawn.

**How (for the plan).** `HPIBlock` (`src/lib/widgets/map/data/hpi-block.svelte.ts`) today loads every
tract's shape and each field's values for every tract, and draws every shape. It gains the Where's
tract codes as input, a set the widget resolves through the rules above, and filters `shadingFeatures`
and `outlineFeatures` to them. The loads of shapes and values stay Valley-wide and memoized: a
change of Where filters again without refetching them. The codes are looked up when the Where changes,
with the request aborted on the next change, as the monitors' scope is.

**A school or point: decided (b), the user, 2026-12-16.** What the Map's other place-bound parts do today (read in
the code, 2026-12-16):
- **A point:** the frame, the monitors and the sites all use `placeRegion`
  (`src/lib/data/place-region.ts`). That's the first region in the point's air-quality fallback chain
  that has data, such as its ZIP Code or city, looked up for the Map's pollutant, or PM2.5 without
  one (`frame.svelte.ts:127`, `data/scope.ts`, `data/locations.ts`). The Map is framed on that
  region, with the pin.
- **A school:** the frame is the school's pin alone, with no region (`frame.svelte.ts`). The monitors
  use `placeRegion`. The sites use the first of the school's fallback keys (ZIP, city, county) the
  server has, without looking at air-quality data (`data/locations.ts`).

The two choices that were offered:
- **(a) The tract containing it** (`tractAt` in `src/lib/data/hpi-tract.ts`, the tract the
  Neighborhood profile shows). One tract is shaded: the one the place is in. Simple and the same for
  both, but small inside a point's frame.
- **(b) The region the other layers use:** for a point, `placeRegion`'s region, matching the frame,
  monitors and sites; for a school, its first fallback key the server has (usually its ZIP Code),
  matching the sites. This fills more of the map around the place, but a point's region depends on
  where air-quality data happens to exist.

**Tests (for the plan).** The block filters to the codes it's given, and draws none with none. The
widget resolves areas through `hpiTractsIn` and a point by the chosen rule. A Map with only HPI and
no Where shows the place prompt. In E2E, a Map at the city of Fresno shades only its tracts (the
fixture's tract list already serves `njyup`).

