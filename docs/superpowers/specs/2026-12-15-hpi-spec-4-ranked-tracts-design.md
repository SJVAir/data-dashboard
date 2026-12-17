# HPI spec 4: the Ranked tracts widget — design

Status: approved by the user, 2026-12-15 (builder check done; my calls marked). Part of the HPI design
(`docs/superpowers/specs/2026-12-15-hpi-design.md`, approved 2026-12-15; "3. Ranked tracts", "Shared
rules"), after spec 3 (`2026-12-15-hpi-spec-3-neighborhood-profile-design.md`, built on the same
branch). Branch `feature/hpi` (data-dashboard), which merges into `main` once, after this spec.

## Why

Grant writers, researchers, agencies and community groups ask "which tracts in my area qualify, and
how do they rank?" HPI is used mainly to pick where money goes, often by its least-healthy-25%
cut-off. Ranked tracts lists an area's census tracts (or every Valley tract) with the HPI fields
someone chooses, sortable, with the least-healthy flag and a filter to those tracts only, and
downloads the list as a CSV that carries HPI's attribution.

**Success:** someone picks their city, sees its tracts ranked by overall HPI with the least healthy
flagged, narrows to the least healthy 25% with one switch, adds PM2.5 and life expectancy as
columns, sorts by either, opens any tract's Neighborhood profile, and downloads exactly that list.

## Decided by the user (2026-12-15)

1. **Which tracts are "in" an area:** a county takes the tracts essentially inside it (the
   server's `within_mode=contained`, 99% of the tract's area; tracts nest in counties, so this is
   exact); every other area type (city, ZIP code, school district, AB 617 community …) takes the
   tracts touching it (`overlaps`, at least 1% inside), with a note under the table that tracts on
   an area's edge are included. No area means every Valley tract.
2. **The shape in the conversation's sketch** (my proposals, not objected to): a new widget starts
   with the overall HPI score as its one field; up to 8 fields (one HPI layer each, the dashboard's
   `LAYERS_MAX`), added in the Data Portal with spec 2's grouped picker; every row shown, scrolling
   inside the widget, no paging; the ⚑ least-healthy mark (with words for screen readers);
   unscored tracts show the server's reason and sort last; any column sorts (by percentile, by
   value for context fields), sorting is view state only; a tract's name opens its Neighborhood
   profile through the Data Portal (as the Map's tract card does); a header counting tracts and
   least-healthy tracts; on phones the tract column stays and the table scrolls sideways.
3. **A "Least healthy 25% only" switch,** saved with the widget, in the widget's toolbar and the
   Data Portal's options; the CSV follows it.
4. **Data from whole tract records** (`getHPITracts`, the list endpoint): one request per area
   (merged without repeats), all pages; for every Valley tract, the list with no area (about 978
   tracts, 10 pages). Fields read through meta's `column`, as the profile does. The switch is the
   server's `least_healthy_25pct=true` filter. Columns change without a new request.
5. **From spec 3's final review, applying here too:** CSV percent fields (`format: "percent"`) are
   written × 100 with the unit "%"; the CSV starts with the same attribution lines (first line
   "Data: {credit}"); percentiles in meta's words; the share notice and other non-HPI views keep the
   server's tract names.

## What the person sees

### The widget

```
┌ Ranked tracts ───────────────────────────────────────────────┐
│ Fresno · City of Clovis          47 tracts · 31 least healthy│
│ [ ] Least healthy 25% only                                   │
│ ┌──────────────────────────┬──────────────────┬────────────┐ │
│ │ Tract ▴                  │ HPI score ▾      │ PM2.5      │ │
│ ├──────────────────────────┼──────────────────┼────────────┤ │
│ │ ⚑ Census Tract 6.02,     │ healthier than 1%│ than 3%    │ │
│ │   Fresno County          │ −1.30            │ 12.4 µg/m³ │ │
│ │ …                        │                  │            │ │
│ └──────────────────────────┴──────────────────┴────────────┘ │
│ Tracts on an area's edge are included.                       │
│ HPI's 2015–2019 estimates · Data: California HPI, PHASoCal ⓘ │
└──────────────────────────────────────────────────────────────┘
```

1. **Header:** the areas' names (or the Valley wording when none), the tract count and how many
   are in the least healthy 25% (Paraglide sentences with counts, never concatenated).
2. **The switch,** "Least healthy 25% only" (Paraglide), a real switch control. On an editable
   dashboard it is an undoable widget-options change; on a read-only view it holds for the visit
   only (`TileOptionsContext` view mode); in the Data Portal preview it edits the draft (draft
   mode). It is the widget's only toolbar control.
3. **The table:** a real `<table>` with a caption (screen-reader) and column headers as sort
   buttons (`aria-sort` on the sorted header).
   - First column: the tract's HPI name ("Census Tract 6.02, Fresno County") as a button that opens
     its Neighborhood profile through the Data Portal (spec 3's `profileHandOff`, the same
     read-only rule), with ⚑ before it for a least-healthy tract and its words in the accessible
     name.
   - One column per chosen field, labelled from the catalog. Each cell: the percentile in meta's
     words (`texts.percentile`), and the value in the field's format and units beside or below it
     (`valueText`). A context field (no percentile) shows its value only. A blank field shows
     `texts.no_value`.
   - An unscored tract (`hpi_quartile` null) shows `texts.no_score_label` in each cell whose field
     it has no value for (never "no data", never a low rank). **My call (builder check), as spec 3
     ruled for the profile:** a field it does have a value for (16 of the 26 unscored Valley tracts
     have life expectancy, 4 have census response) shows that value and percentile like any other
     row; context cells show values.
   - Default sort: the first field's percentile (the overall score when present), least healthy
     first, as grant lists read; rows with no value for the sorted field always last whatever the
     direction (so unscored tracts sort last by the overall score); ties by tract code. Sorting by
     the tract column sorts by name (numeric-aware).
4. **The edge note** (Paraglide) when any chosen area is neither a county nor a tract.
5. **The vintage line** (`texts.estimates`) and the **credit** ("Data: {credit}", with spec 3's
   toggletip holding the citation with today's Pacific date, copyright and licence).

The table scrolls inside the frame; the tract column is sticky horizontally on narrow widths.
Fullscreen gives it more room.

### States

- **Loading:** the frame's usual pending state.
- **No layers** can't happen (the type always has at least one HPI field; a widget whose fields
  are all unknown to the catalog shows the usual "add data" state).
- **No tracts:** "No tracts match" (Paraglide), wording for the switch case ("None of these tracts
  is in the least healthy 25%") when the switch is on.
- **A failed request:** the usual error state with Retry.

### The Data Portal

- **Show as** lists "Ranked tracts" (`accepts.datasets: ["hpi"]`).
- **What:** only the HPI section, with its description and attribution as in spec 2, and the
  fields as a list (one layer per field, up to 8; order is column order; the first field is the
  default sort). **My call (builder check):** each chosen field is a row with its label, "Move up" /
  "Move down" buttons (the keyboard alternative to dragging, and the only way to reorder) and
  "Remove" (disabled on the last field: at least one stays; the overall score can be removed); below
  them an "Add a field" control built on spec 2's grouped picker (meta's groups), leaving out fields
  already chosen and hidden at 8.
- **When** and **Data resolution** hidden (`time: "none"`, as spec 3).
- **Where:** areas only, any number (`areasOnly`), or none for every Valley tract. A school or
  point converted from another type becomes its area, as a Chart's does today (`areaToLookUp`).
- **Options panel** ("Ranked tracts options", `optionsLabel`): the "Least healthy 25% only"
  switch, editing the draft's options.
- **Conversions:**
  - To Ranked tracts from another type: its areas kept (a school or point → its area), layers
    replaced by one HPI layer `{ dataset: "hpi", entryType: "hpi-score" }`, dates and the rest
    dropped with the usual notes.
  - From the Neighborhood profile: a school or point place converts to its area as for a Chart
    (`areaToLookUp`); a tract place converts to its county (a tract code's first five digits are
    its county's region code, e.g. 06019000602 → `county:06019`, checked on the local stack
    2026-12-15), looked up through the regions resolver; with no county found, no area (every
    Valley tract), with a note.
  - From Ranked tracts to the profile: the first area is kept and the profile shows its area note
    (spec 3), so the person picks a place; to the Map: HPI on, shading the first field; to other
    types: `hpiBase` as spec 3 (default layer at the same areas).
- **Spec 3's area note gains "Show as Ranked tracts":** from a profile at an area, it opens the
  Data Portal (or converts the draft in the preview) as Ranked tracts at that area.
- **Preview:** the live widget, with the switch in draft mode.

### Download

Frame menu "Download data (CSV)" (`downloadable: true`), the Data Portal's Download too. Spec 3's
layout and attribution lines (`attributionLines`), then the switch note when on (Paraglide, "Least
healthy 25% only"), then the edge note when it applies, a blank line, then:

```
tract,tract_name,least_healthy_25pct,<entry_type>_value,<entry_type>_unit,<entry_type>_percentile,…
06019000602,"Census Tract 6.02, Fresno County",true,-1.30,score,0.008,…
```

- One row per listed tract in the widget's current saved sort (the default sort: the view's own
  re-sorting doesn't change the file), unscored tracts with empty rank cells.
- Columns per chosen field in field order: value (× 100 for percent fields, rounded as spec 3's
  CSV rounds), unit (catalog), percentile (0–1 as published; empty for context fields).
- `least_healthy_25pct` as `true`/`false`, empty when unscored.
- File name: spec 3's date-less helper with the areas' label (or the Valley wording).

## What is stored

A Ranked tracts widget: `type: "hpi-ranked"` (id my call), `data.selection` / `data.place` (areas,
as a Chart stores them; none for every Valley tract), `data.layers: [{ dataset: "hpi", entryType
}]` (1–8, unique entry types), no `dateRange`, `options: { leastHealthyOnly: true }` only when on
(a strict options schema; `widgetOptionsValid` and the Data Portal's `DraftSchema` options union
learn it). Older documents are unaffected.

## How it works

- **Descriptor** (`src/lib/widgets/hpi-ranked/index.ts`): `time: "none"`, `accepts: { datasets:
  ["hpi"] }` (no `maxPlaces`: any number of areas), `placePicker: true`, `thresholds: false`,
  `analyzable: false`, `downloadable: true`, `optionsLabel`, lazy `load`. `isHPIType` gains it;
  `onlyTracts` doesn't; `areasOnly` (`places/replace.ts`) does. Sizes the builder's call (wide: about
  8×8).
- **Data:** a memo `hpiTractsIn(areas, leastHealthyOnly, signal)` beside `hpiTract`: for each area,
  its region id through the regions resolver (`ResolvedRegion.id`), `getHPITracts({ region_id,
  within_mode, least_healthy_25pct })` with `within_mode` `contained` for a county **or a tract**
  (my call, builder check: a tract area, reachable from the place picker or the change-place bar,
  lists that tract alone, with no edge note) and `overlaps` otherwise; merged by tract code; an
  area the resolver can't find (`null`, `"unsupported"`) is left out with a note naming it, as the
  Chart leaves out a place it can't show (my call, builder check), and the widget errors only when
  every area fails or a request fails; with no areas, `getHPITracts({ least_healthy_25pct })`. Memoised
  per (area set, switch) for the page; one caller's abort rejects only that caller. Rows read
  fields through spec 3's `fieldValue` (meta `column`).
- **The four place-handling spots:**
  1. `sharing/points.ts`: the type never holds a point (areas only), so nothing to swap; a test
     pins that.
  2. `PlacePickerDialog` `regionOf`: the picker offers areas only for it (as a Chart), so no point
     lookup; a test pins that.
  3. The Data Portal's conversions (`get-data/hpi-types.ts`, extending spec 3's).
  4. `places/replace.ts`: `areasOnly` includes it, so the change-place bar never moves it to a
     school or point.
- **Toolbar switch:** a small control in the widget reading and writing `leastHealthyOnly` through
  `TileOptionsContext` (edit, view and draft modes), as the Map's toolbar does.
- **Shared pieces from spec 3:** `isHPIType`, `fieldValue`, `percentileText`, `valueText`,
  `citationText`, `attributionLines`, the percent CSV rounding, `profileHandOff`/`openProfile`
  (moved out of the Map's chunk if Ranked tracts would otherwise import it), the credit toggletip.

## Rules this keeps

Spec 3's: metadata as the source of truth (labels, units, formats, texts, attribution), percentiles
in meta's words, never colour alone (the ⚑ has words), HPI values labelled as 2015–2019 estimates,
no HPI text stored in documents, Pacific dates, WCAG 2.2 AA (table semantics, sort buttons with
`aria-sort`, keyboard everywhere, reduced motion), tokens only, Paraglide strings, lazy widget code
(bundle budget 250 KB; spec 3 ended at 222.0 KB).

## Deferred

None new.

## Left to the builder

- The type id, sizes and exact layout; whether the table virtualises rows (978 rows should render
  without it; virtualise only if the browser tests or a manual check show it's slow).
- Where the shared hand-off code lives once two widgets use it.
- The exact Paraglide wording.
