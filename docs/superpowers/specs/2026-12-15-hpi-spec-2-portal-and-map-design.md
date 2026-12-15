# HPI spec 2: the Data Portal's HPI section and the Map shading — design

Status: draft, 2026-12-15, for the user's approval. Part of the HPI design
(`docs/superpowers/specs/2026-12-15-hpi-design.md`, approved 2026-12-15), which this follows and
narrows. Branch `feature/hpi` (data-dashboard); specs 3 (Neighborhood profile) and 4 (Ranked
tracts) follow on the same branch, which merges into `main` once, at the end.

## Decided by the user (2026-12-15)

1. **SDK:** the dashboard pins `@sjvair/sdk` `5.2.0-beta.1` (published 2026-12-15 from
   `release/5.2.0`; it needs a server running sjvair.com#370). The final PR moves the pin to
   `5.2.0`. This also brings 5.1.0 (additive).
2. **Every Valley tract is shaded,** as the Map's region fill draws every region of its type; the
   Map is framed on the widget's places as it is today. (The approved design said "the tracts
   inside the widget's places"; the user chose consistency with the fill.)
3. **The field is chosen in both places:** a grouped picker in the Data Portal and a select in the
   Map toolbar, editing the same saved value.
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

- The layer: `{ dataset: "hpi", entryType?: <hpi-* id> }`. `entryType` absent = no shading (outline
  only). Changing the field in the Portal or the toolbar edits this `entryType` through
  `applyChange` (undoable).
- Map options (`MapOptionsSchema`, a strict object): `hpiOutline: true` (only `true` stored;
  missing = no outline) and `hpiShown: false` (only `false` stored; missing = shown). Both join
  `MAP_TOOLBAR_KEYS`. Removing the HPI layer deletes both, as removing pesticide use deletes its
  keys.
- Older documents have none of these and open unchanged. A saved `entryType` that the catalog no
  longer lists (retired) shows the "no longer offered" handling the Map uses for other datasets.

## How it works

- **Catalog and offer.** An `hpi` adapter joins `ADAPTERS` (`data/index.ts`) so the offer
  machinery knows the dataset; `offered` returns no levels for it (it has none). HPI is added to
  the Map's own sections (`MAP_OWN`, `what-sections.ts`) like pesticide use, not to the Map's
  `accepts.datasets`. `isMapShaped`, `toMapDraft` and `mapShowingOnly` (`get-data/map.ts`) learn
  the HPI step, after pesticide use.
- **No dates.** `dataset-rules.ts` treats a layer whose catalog entry types all have
  `resolutions: []` as **timeless**: it is left out of `layerOffers`, `datasetOffers`, `misfitsAt`
  and the resolution choices (`resolution-offer.ts`), and `not-shown.ts` never hides it. The rule
  is written once there, not as an `hpi` special case, and `ARCHITECTURE.md` → "Datasets line up"
  records the exception (context layers: no time, so nothing to line up).
- **Meta.** A memoized `hpiMeta()` module (`data/hpi-meta.ts`, like `pesticide-meta.ts`) over the
  SDK's `getHPIMeta`; `metadata.ts`'s `serverScale`/`scaleSource` get an `"hpi"` branch, and the
  Map host's metadata (`widgets/map/host/metadata.ts`) resolves `{ dataset: "hpi", entryType }`
  scale refs from it, and the outline's scale.
- **Data.** An HPI block (`widgets/map/data/hpi-block.svelte.ts`) fetches `getHPIValues(field)`
  (memoized per field for the page), joins it by tract code onto `regionTypeShapes("tract")`, and
  exposes a map-sdk `DataSource` (shading) and one for the outline (from `hpi-score`'s
  `least_healthy`; the outline needs `hpi-score` values even when another field is shaded). States
  `loading / ready / error` as the use block's. No polling (static data).
- **Drawing.** `layers/HPILayers.svelte`: two `regionsPlugin`s (ids `hpi`, `hpi-outline`):
  shading with `noFigure: "outline"`, `noFigureLabel`, `detail`, `legendUnits`, `legendNote`;
  outline not selectable, no fill. `layers/order.ts` places `hpi` below `fill` and `hpi-outline`
  above it.
- **Card.** `HPITractCard.svelte` through a tooltip helper like `use-tooltip.ts`; text from meta
  (labels, `texts.percentile`, `texts.quartile`), numbers through the `format` module.

## Server additions (sjvair.com#370, same branch)

- `texts.no_score_label`: "No HPI score".
- `outline`: a one-level category scale for the least-healthy outline (key `least-healthy`, label
  `texts.quartile["1"]`'s words, a dark colour with `opacity: 0` so only the edge shows), served at
  meta's top level (not in `scales`, which is keyed by entry type).
- The SDK schema follows, pushed straight to `release/5.2.0` (no separate PR; the user, 2026-12-15),
  then `5.2.0-beta.2` with the user's yes.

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
