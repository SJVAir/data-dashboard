# HPI spec 3: the Neighborhood profile widget — design

Status: approved by the user, 2026-12-15 (builder check done; my calls marked). Part of the HPI design
(`docs/superpowers/specs/2026-12-15-hpi-design.md`, approved 2026-12-15), which this follows and
narrows ("2. Neighborhood profile", "Shared rules"). Branch `feature/hpi` (data-dashboard), after
spec 2; spec 4 (Ranked tracts) follows on the same branch, which merges into `main` once, at the end.

## Why

Parents and teachers asked "how does our school's neighborhood compare, and on what?" The profile
answers it for one place: the census tract a school, an address or a point is in, ranked against
every California tract on HPI's overall score, life expectancy and its 8 policy areas, with the 23
indicators a click deeper. It is HPI's own way of reading a tract, in the dashboard, with HPI's
credit.

**Success:** someone picks their child's school and sees, in plain words, how healthy its tract's
conditions are compared with California, which policy areas pull it down, and what the indicators
behind each are; they can download it with HPI's attribution; someone on the Map can open any
tract's profile from its card.

## Decided by the user (2026-12-15)

1. **Meta names each field's tract-record column.** A tract record (`getHPITract`, `getHPITracts`)
   is keyed by the server's column names (`leb`, `insurance`), meta by field id
   (`hpi-life-expectancy`). sjvair.com adds `column` to each of meta's `fields` (its existing
   `model_field`; the percentile is `<column>_p` when the field has one; no migration) and
   `@sjvair/sdk` 5.3.0 adds it to the meta schema. A separate session does both
   (`coordinator/prompts/sjvaircom-sdk-hpi-meta-column.txt`). The dashboard never maps ids to
   columns itself, and pins `5.3.0` on this branch once it is released (until then it builds
   against a local copy of the SDK branch, never a published beta).
2. **The shape in the conversation's sketch** ("looks good"): name, overall rank and quartile,
   life expectancy, the policy areas as bars each opening its indicators, context last as a plain
   list, the credit line; no toolbar; "Open as Neighborhood profile" from the Map's tract card
   works like "Show in a chart"; a new profile starts at the dashboard's place.
3. **Sharing swaps an exact point for its tract** (my recommendation, taken). Sharing already
   swaps a point (your location, a map pick) for "the region its widget shows now"; for the
   profile that region is the point's 2020 tract. The share notice names the tract, as it names
   any swapped region, and the owner can still choose otherwise. Schools and named tracts aren't
   swapped (they aren't private locations).


## Decided by the user (2026-12-15, after the final review)

1. **Percent fields in the CSV are written ×100.** A field whose meta `format` is `"percent"`
   writes `value × 100` beside the catalog's unit "%", so the unit is literally true (0.555 →
   55.5, free of float noise); percentiles stay 0–1 as published. Spec 4's Ranked tracts CSV
   follows the same rule.
2. **The bar shows only the percentile words.** The level label stays in the bar's accessible
   name (and its colour), so meaning never rests on colour alone.
3. **A shared profile's notice keeps "Census Tract 06019000602"** (the regions' name for the
   tract). Recorded in `DEFERRED.md` ("The Census Bureau's short name for census tracts").
## What the person sees

### The widget

```
┌ Neighborhood profile ─────────────────────────────┐
│ Census Tract 5.02, Fresno County                  │
│ The tract containing Roosevelt High School        │
│                                                   │
│ Healthy Places Index    ▓▓▓▓░░░░░░  Healthier     │
│ Least healthy quarter   than 23% of CA tracts     │
│ Life expectancy  74.1 years · healthier than 18%  │
│                                                   │
│ ▸ Economic        ▓▓░░░░░░░░  healthier than 12%  │
│ ▾ Education       ▓▓▓░░░░░░░  healthier than 25%  │
│     Preschool enrollment   41% · than 30%         │
│     …                                             │
│ … 6 more areas                                    │
│                                                   │
│ About the people here (Census figures)            │
│   Population 4,254 · Group quarters 0%            │
│   Latino 78% · White 12% · …                      │
│ HPI's 2015–2019 estimates                         │
│ Data: California Healthy Places Index, PHASoCal ⓘ │
└───────────────────────────────────────────────────┘
```

In order, all words from meta (texts, labels, summaries) or Paraglide (the dashboard's own
headings):

1. **The tract's name** as HPI gives it (`name`, "Census Tract 5.02, Fresno County"), and, when the
   place isn't the tract itself, which place led there: the school's name, the point's label, or
   "your location". Wording through Paraglide ("The tract containing {place}").
2. **Overall HPI** (`hpi-score`): a bar on the field's meta scale (its level's colour, the fill
   length the percentile), the percentile in meta's words (`texts.percentile`), and the quartile in
   meta's words (`texts.quartile`); "least healthy 25%" is the quartile-1 text. The bar is never
   the only carrier: the percentile words are always beside it (the only visible words; the
   level label isn't repeated as text), and the level label is in the bar's accessible name
   with them (decided 2026-12-15, after the final review).
3. **Life expectancy** (`hpi-life-expectancy`): its value in its units and format, and its
   percentile in meta's words.
4. **The 8 policy areas**, in meta's `groups` order (weight order), each a row: label, bar,
   percentile in words. Each row is a disclosure button (`aria-expanded`) that opens that area's
   indicators (the group's `entry_types`) below it: label, value in its format and units, and
   percentile in words; each opens independently, all closed at first. The area's and each
   indicator's `summary` is a toggletip on its label. Open/closed is view state, not saved.
5. **Context** ("About the people here", meta's context group label if it has one, else
   Paraglide): population, group-quarters share and the race and ethnicity shares, as a plain list
   of values (no bars: they aren't ranks), labelled as Census figures carried by HPI (the fields'
   `source`).
6. **The vintage line** (`texts.estimates`, "HPI's 2015–2019 estimates…") so no value reads as an
   SJVAir measurement or as current.
7. **The credit line** (`attribution.credit`) with a toggletip holding the citation, copyright
   and licence (`attribution.citation`, `.copyright`, `.license`, `.url`). Kept in fullscreen and on
   phones. **My call (builder check):** meta's citation carries a `{date}` placeholder ("Accessed
   {date}."); on screen it is filled with today's date (Pacific, the `format` module's date), as
   the CSV fills it with the download date. Removing the phrase instead would mean editing
   server English in the dashboard. This replaces the overall design's "on screen the citation
   leaves the accessed date out", which was my call, not the user's.

The widget scrolls inside its frame. Fullscreen gives it more room; nothing else changes.

### States

- **Loading:** the frame's usual pending state.
- **No place:** the usual "choose a place" prompt with the place picker.
- **An area place** (a county, city, ZIP code, school district, AB 617 community … any region
  that isn't a tract): a short note that the area isn't one census tract and the profile shows
  one, with "Change place". Spec 4 adds "Show as Ranked tracts" to this note (both specs merge
  together; spec 3's note is the final note minus that one action).
- **A point or school in no tract** (outside the tracts the server holds): a note that HPI has no
  tract here, with "Change place".
- **A tract HPI has no row for** (`getHPITract` 404): `texts.not_covered`, the tract's name if
  the regions know it, and nothing else.
- **A tract HPI doesn't score** (`hpi_quartile` null, the 26 group-quarters and tiny tracts):
  `texts.not_scored` where the ranks would be (never "no data", never unhealthy), then context.
- **One blank field on a scored tract:** that row shows `texts.no_value` instead of a bar.
- **A failed request:** the usual error state with Retry.

### The Data Portal

- **Show as** lists "Neighborhood profile" (it's a data type: `accepts.datasets: ["hpi"]`).
- **What** shows only the HPI section for it, with its description and attribution as spec 2
  shows them, and no field picker: the profile always shows every field. **When** and **Data
  resolution** are hidden (`time: "none"`).
- **Where** takes one place (`maxPlaces: 1`): a school, a point, a tract, or an area (which the
  preview then shows as the area note above, so the person sees why).
- **Converting to the profile** from another type keeps the first place, replaces the layers with
  the one HPI layer, and drops the dates, overlays, thresholds and other places, each with the
  Portal's usual "left out" notes. **Converting from the profile** to another type keeps the place
  (if that type can show it; a school or point to a Chart or Table follows today's rule) and
  starts that type's default layer, with a note that HPI isn't offered there. Converting to the
  Map turns on its HPI section with the overall score (the Map does accept HPI through its own
  section).
- **Preview:** the live widget for the draft, as other types. No toolbar, so no draft-mode
  toolbar.

### The Map's tract card

The card spec 2 built (`HPITractCard.svelte`) gains **"Open as Neighborhood profile"**. Like "Show
in a chart", it opens the Data Portal with a profile draft (place `region:tract:<code>`, the HPI
layer) carried in history state, never the URL, targeting the Map's dashboard unless that is
read-only (the same `skip` rule). The person adds it from there.

### Download

Frame menu "Download data (CSV)" (`downloadable: true`). The file starts with HPI's attribution
lines, then a blank line, then one row per field:

```
"Data: California Healthy Places Index, Public Health Alliance of Southern California"
"<citation, with ""Accessed <download date, Pacific>"">"
"<copyright and trademark notice>"
"<licence>"

tract,tract_name,group,entry_type,field,value,unit,percentile
06019000502,"Census Tract 5.02, Fresno County",Overall,hpi-score,Healthy Places Index score,0.21,score,0.23
06019000502,"Census Tract 5.02, Fresno County",Housing,hpi-homeownership,Homeownership,60,%,0.7
…
```

- Every field of the tract in meta order (overall, life expectancy, each policy area followed by
  its indicators, context), including blank ones (empty cells). Value as published, except a
  field whose meta `format` is `"percent"`: its 0–1 share is written ×100 (0.6 → 60), so the
  catalog's unit "%" beside it is literally true, rounded to 15 significant digits, which drops
  float noise (0.555 → 55.5) and keeps every published digit (decided 2026-12-15, after the final
  review).
  Percentile 0–1 as published (higher is healthier), empty for context fields.
- **The leading lines (my calls, builder check; spec 4's CSV uses the same layout):** each is one
  quoted cell on its own line, in this order: credit (the widget's "Data: {credit}" message),
  citation (`{date}` filled with the download
  date, Pacific), each paragraph of `attribution.copyright` (it is split on its newlines, one line
  per paragraph, so no cell holds a line break), licence, url (an empty part is left out); then, only when it applies, one
  note line: `texts.not_scored` for a tract HPI doesn't score (its 43 rows still follow, with
  the rank cells empty), or `texts.not_covered` for a tract HPI has no row for (no field rows
  follow, only the header). Then one blank line, then the header row. The number of leading lines
  therefore varies with the copyright's paragraphs; a researcher skips to the header row. The
  attribution as leading lines follows the design's "starts with" rule; the existing data CSV has
  no comment lines and stays as it is.
- File name: `dataFileName` needs dates the profile doesn't have, so the builder adds a
  date-less form (or a sibling helper) with the tract name; the same pattern as other downloads
  otherwise.

## What is stored

A profile widget: `type: "hpi-profile"` (id is my call), `data.place` (one `ChosenPlace`),
`data.layers: [{ dataset: "hpi" }]` (no `entryType`), no `dateRange`, no options. Older documents
are unaffected; the document schema accepts the new type like any registered type.

## How it works

- **Descriptor** (`src/lib/widgets/hpi-profile/index.ts`): `time: "none"`, `accepts: { datasets:
  ["hpi"], maxPlaces: 1 }`, `placePicker: true` (the frame's place button, as "Can we go
  outside?" has), `thresholds: false`, `analyzable: false`, `downloadable: true`, no
  `optionsLabel`, lazy `load` (bundle budget 250 KB; the initial bundle must not grow beyond the
  registration). Sizes are the builder's call (it is tall: a default around 4×10).
- **Resolving the tract:** a `region` place of type `tract` is the tract; a `location` (school)
  or `point` is looked up with `lookupRegionPlace({ lat, lon, type: ["tract"] })` (a POST body, so
  coordinates never reach a URL, as the web point resolver does), taking the current 2020 tract's
  `external_id`; any other region is an area. The plan confirms the lookup returns 2020 tracts on
  the local stack and how a school's coordinates are reached.
- **Before `@sjvair/sdk` 5.3.0 exists (my call, builder check):** the plan builds against a local
  checkout of the sdk-js branch that adds `column` (`npm` file link or packed tarball, never
  committed), and the dashboard's fixtures (`e2e/fixtures/hpi-meta.json` and unit-test copies)
  carry `column` keys copied from the sjvair.com branch's real reply. Tasks that need the live
  local stack to serve `column` wait until the server PR is merged and the shared checkout is
  fast-forwarded (with the user's or the coordinator's say-so); everything else proceeds. The pin
  moves to `5.3.0` on this branch once it's released. Whatever type the SDK gives `column`
  (`string` or `keyof HPITract`), the dashboard reads the record through one small helper that
  accepts only a number or null, so an unknown column reads as blank rather than throwing.
- **Data:** `getHPITract(code)` for the record and `hpiMeta()` (spec 2's memo) for everything
  descriptive, both memoised for the page (the data is static) in `src/lib/data/hpi-meta.ts`
  beside the values memo. Fields are read through meta's new `column` (and `<column>_p`), so the
  dashboard holds no list of columns. Formatting reuses spec 2's `valueText` and `percentileText`
  (moved out of the Map's block into a shared HPI module if the profile would otherwise import the
  Map's chunk).
- **The HPI adapter** keeps rejecting `target` and `fetch` unless the plan finds a caller (the
  Data Portal's offer, the download menu, the analysis paths) that needs them for this type;
  either way the profile fetches through its own code, as the Map's block does.
- **The four place-handling spots** (memory "New widget type checklist" names three; this work
  adds the fourth):
  1. `sharing/points.ts`: a profile's point swaps for its tract (decision 3), not the
     ZIP/city/county fallback. **The change-place bar (my call, builder check):** `swappedBar`
     gives the bar the region of a swapped widget at its point; it prefers a non-profile widget's
     region (a ZIP, city or county), so the shared dashboard's place stays an area. Only when the
     profile is the sole widget at the bar's point does the bar take the tract.
  2. `PlacePickerDialog` `regionOf`: a point picked for a profile resolves to its tract.
  3. The Data Portal's type switch (`get-data/show-as.ts` and its conversions): the conversions
     above, in a module for the timeless HPI types that spec 4 extends.
  4. `places/replace.ts`: the change-place bar never moves a profile to an area (it keeps its own
     place, as a Chart keeps its areas when the bar picks a school); a school, point or tract
     moves it as any one-place widget.
- **Map card hand-off:** a `MapSend`-style send for a tract, building the profile draft with
  `HandOff` (`hand-off.ts`), reusing "Show in"'s navigation and read-only rule.

## Rules this keeps

- Metadata is the source of truth: every label, unit, format, colour, level label, text and the
  attribution from meta or the catalog; the dashboard's own headings through Paraglide; no column
  list in the dashboard (decision 1).
- Every percentile in meta's words, never a bare percentage; colour never alone (bars carry their
  words, swatches outlined); HPI values labelled as HPI's 2015–2019 estimates.
- No HPI text stored in documents. Pacific time for the CSV's accessed date.
- WCAG 2.2 AA: disclosures are buttons with `aria-expanded`; bars expose their value in text; the
  toggletips are the existing pattern; keyboard everywhere; reduced motion for the disclosure
  animation.
- Tabs, double quotes, tokens only (token-discipline test), Svelte 5 runes, translation-ready.

## Deferred

None new. (The HPI logo, the three spec 2 deferrals and HPI next to SJVAir measurements are
already in `DEFERRED.md`.)

## Left to the builder

- The type id, sizes and exact layout within the design system; whether the bars are plain
  elements (expected) or chart code.
- Where the shared HPI formatting lives once the profile uses it.
- The exact Paraglide wording of the dashboard's own headings and notes.
