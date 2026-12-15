# California Healthy Places Index (HPI) in the dashboard — design

Brainstormed with the user on 2026-12-15. Status: decisions taken (2026-12-15); document awaiting the user's approval. Covers the whole
feature across three repos. The server part's details move to sjvair.com's
`docs/superpowers/specs/` and the SDK part's to sdk-js's once this is approved (specs live in the
repo they change); this document stays the overall design and links to them.

## Why

The user wants HPI in the dashboard's Data Portal and wants to **offer as much of it as possible**.
HPI ranks every California census tract on the community conditions that best predict life
expectancy: 23 indicators in 8 "policy action areas" (economic, education, healthcare access,
housing, neighborhood, clean environment, social, transportation), weighted by how strongly each
tracks life expectancy. It is used mainly to decide where money and programs go: its publisher
reports over $450M in state grants that used it to pick recipients, many by its "least healthy
25%" cut-off.

It serves the whole audience (parents, teachers and students, researchers, agencies such as CARB):

- **Parents and teachers:** "how does our school's neighborhood compare, and on what?"
- **Agencies, researchers, community groups:** "where are the least healthy neighborhoods, and
  what is the air like there?"
- **Grant writers and researchers:** "which tracts in my area qualify, ranked, as a download?"

**Success:** someone can shade the Valley's tracts by any HPI measure with SJVAir's monitors on
top; open any school's or tract's HPI profile; and list an area's tracts ranked, with a CSV that
carries HPI's attribution.

## The data (from sjvair.com #365, checked 2026-12-15)

- **Source:** #365 (`feature/hpi`, dmpayton, open, one commit `1ed39427`) adds the `hpi` app: an
  `HPI3` row per census-tract `Boundary`, list and detail endpoints at `/api/2.0/hpi/3.0/` and
  `/api/2.0/hpi/3.0/<tract>/` (`?year=` 2010 or 2020, default 2020; `region_id` + `within_mode`;
  range filters on the score and key percentiles), and the importer `import_hpi`.
- **Each tract:** the overall score, its percentile and quartile, and the least-healthy-25% flag;
  life expectancy at birth and its percentile; the 8 policy areas (score + percentile); 23
  indicators (value + percentile); and context: population, share in group quarters, and 8 race
  and ethnicity shares. 2010 alone adds an urban/rural type.
- **Only 2020 tracts are offered.** The 2020 file is HPI's own crosswalk of the same 2022 data
  onto 2020 tracts, not a later measurement: of 558 tracts with the same code in both, 501 have an
  identical score and the rest differ by at most 1.5 percentile points. The dashboard draws only
  2020 tracts. 2010 stays on the server for whoever needs it.
- **Percentiles are statewide, 0–1, and higher is healthier everywhere**, including the
  pollution indicators (a PM2.5 percentile of 0.03 means more polluted than 97% of California
  tracts), the opposite of CalEnviroScreen.
- **The Valley sits low.** Of 952 scored 2020 tracts, 480 are in the least healthy 25% statewide
  and 21 in the healthiest quarter; county medians run from the 15th percentile (Kern) to the
  37th (San Joaquin). Median PM2.5 percentile is 0.08, ozone 0.20, clean environment 0.16.
  Quartile colouring alone would be nearly one colour.
- **Blanks are by design.** 26 tracts have no HPI values at all: mostly prisons, universities
  and other group quarters (up to 100% of residents) or very small populations (one has 24
  people); HPI leaves them out. Life expectancy is blank for 10; three indicators have one or
  two more blanks. #365 stores blanks as `NULL`.
- **Dates:** the indicators describe roughly 2015–2019; HPI 3.0 was published in 2022 (2020
  crosswalk file dated 2025-01-06). There is no time series.
- **Licence:** noncommercial use only, with attribution to the Public Health Alliance of Southern
  California (PHASoCal) including its copyright and trademark notice. #365's
  `datafiles/hpi/README.md` holds the full text and the citation PHASoCal asks for.

## Goals

1. **Every HPI field can be chosen**: overall HPI, life expectancy, the 8 policy areas, the 23
   indicators, and the context fields (population, group quarters share, race and ethnicity
   shares, labelled as Census figures carried by HPI).
2. **Three ways to see it**, each a final design (no stop-gaps between specs):
   1. **Map:** tracts shaded by any field, with monitors on top; an outline of the least healthy
      25%; a tract's HPI in its detail panel.
   2. **Neighborhood profile**, a new widget type: one tract's overall rank, life expectancy and
      the 8 policy areas, indicators a click deeper, context last.
   3. **Ranked tracts**, a new widget type: an area's tracts as sortable rows with chosen fields,
      downloadable as CSV with the attribution.
3. **Everything descriptive comes from the server**: labels, units, groups, direction, explainer
   text, colours and level labels, attribution, licence and links.
4. **HPI's attribution is shown wherever its data is** (widget, legend, CSV).

## Non-goals

- **HPI joined to SJVAir's own measurements** (for example measured PM2.5 against HPI's
  modelled PM2.5 rank). That is analysis; it belongs to Release 3's Analysis view. Recorded in
  `DEFERRED.md` in the same change as this spec.
- **2010 tracts in the dashboard**, and HPI for areas other than tracts (HPI publishes city,
  county and other roll-ups we don't hold).
- **Any change to CalEnviroScreen**, which stays without a dashboard display.
- **Any change in behaviour** to sjvair.com's Pesticides and Facility Emissions explorers.

## Anti-goals (would make it a failure even if it works)

- Reading a rank the wrong way round: "PM2.5: 3%" shown so it looks clean. Every percentile is
  worded as "healthier than X% of California tracts" (or the server's equivalent).
- Passing HPI's modelled 2015–2019 values off as SJVAir measurements, or as current.
- Showing a group-quarters tract with no HPI as "no data" or as unhealthy.
- Using HPI without its attribution, or in a way its licence doesn't allow.
- Hardcoding any label, unit, colour, bin or explainer in the dashboard.

## Approaches considered

All four picked by me after the user handed over the how ("sounds good", 2026-12-15).

1. **How the server describes HPI.**
   - **Picked:** a catalog dataset `hpi` with one entry type per field, plus an HPI meta
     endpoint. The Data Portal already lists a dataset's choices from the catalog.
   - Rejected: a catalog entry for the overall score only, with the rest in meta. Fewer
     permanent ids, but the Portal would need a second way to list choices.
2. **How the map gets one value for every tract.**
   - **Picked:** a compact server endpoint returning one field for every 2020 tract in one reply,
     joined onto the tract shapes the dashboard already loads.
   - Rejected: paging #365's list endpoint (about 10 requests of all 80 fields to shade one).
3. **Where HPI sits on the Map.**
   - **Picked:** its own Map section, as pesticide use has: a tract layer with a field choice,
     legend and show/hide.
   - Rejected: one of the Map's region fills, which are tied to the pollutant layer and to dates.
4. **The profile and the ranked list.**
   - **Picked:** two new widget types.
   - Rejected: stretching the Data table (its rows are periods) or the Current widget (built
     around live readings).

## Design

### Server (sjvair.com; a PR stacked on #365)

Branch from `origin/feature/hpi`; PR with `feature/hpi` as its base (if #365 has merged by
then, from `origin/main`). Never merged while its base is `feature/hpi`.

1. **Catalog dataset `hpi`** in `camp/api/v2/meta/catalog.py` (added to `DATASET_IDS`):
   label "Healthy Places Index", a one-line description, source "Public Health Alliance of
   Southern California, California Healthy Places Index 3.0", `license` the noncommercial
   licence in one line, geographies `['tract']`, `meta_url` the new meta endpoint.
   - **One entry type per field**, id `hpi-` + #365's model field name with `_` → `-` (`hpi-hpi`
     is awkward, so the overall score is `hpi-score`; life expectancy `hpi-leb`; policy areas
     `hpi-economic` …; indicators `hpi-pm25` …; context `hpi-population`,
     `hpi-pct-group-quarters`, `hpi-pop-latino-pct` …). Ids are permanent: the full list is
     settled in the server spec and reviewed before the PR.
   - `kind` `other`, `resolutions` `[]` (no time), `aggregate` `None`; units from the field
     (years, µg/m³, percent, people, index score).
   - The percentile is not a separate entry type: each field's entry carries both value and
     percentile in the data (below), and meta says which one shades.
2. **`GET /api/2.0/hpi/3.0/meta/`** (cacheable, like `calheatscore/meta/`):
   - `fields`: for each entry type, its group (`overall`, `policy-area`, `indicator`,
     `context`), the policy area an indicator belongs to, whether it has a percentile, its
     direction (`healthier-higher` for every HPI percentile; none for context), short and long
     explainer text, and (policy areas) a link to HPI's policy guide where PHASoCal publishes a
     stable one.
   - `scales`: the colour scale(s) used to shade: a percentile scale with labelled levels (bins
     and labels such as "Healthier than 0–20% of California tracts"), and a neutral scale for
     context shares. The level count is the server spec's call (quintiles proposed; the Valley's
     clustering makes quartiles near-uniform).
   - `attribution`: the short credit line, the full citation, the copyright and trademark notice,
     the licence summary and links (from #365's README).
   - `vintage`: what the data describes (about 2015–2019), published 2022, tract year 2020.
   - `no_score_reason`: the text for tracts HPI leaves out.
3. **`GET /api/2.0/hpi/3.0/values/?field=<entry type>`**: every 2020 tract's value and
   percentile for one field, unpaginated: `{"data": {"<tract code>": [value, percentile], …}}`
   (exact shape in the server spec), with `null`s for blanks and tracts with no row omitted.
   Cacheable.
4. **Tract names for HPI views.** #365's rows carry only the code. The list, detail and values
   responses add each tract's friendly name, "Census Tract 1, Fresno County", built from the
   region's `metadata` (`namelsad`, county). See decision 5.
5. #365's list and detail endpoints are otherwise used as they are. CalEnviroScreen and the
   explorers are untouched.

### SDK (`@sjvair/sdk` 5.2.0; sdk-js)

A new `@sjvair/sdk/hpi` module (exported from the root too), following the calheatscore module:

- `getHPIMeta()` → the meta above, Zod-validated.
- `getHPIValues(field)` → `Map<tract code, { value, percentile }>` (or a plain record).
- `getHPITracts(query)` → the list endpoint, all pages, with `region_id` / `within_mode` and the
  range filters; `getHPITract(code)` → one tract. The tract code is `encodeURIComponent`-ed
  (unlike `getCalEnviroScreenTract`; see sdk-js's `DEFERRED.md`), and the year is a typed
  parameter defaulting to the server's default rather than a loose query key.
- Types for each response. **Additive:** only new exports and a new module; no existing type
  gains a required field, so no caller's object literal breaks. The catalog's `DatasetId`-style
  unions, if any list ids, gain `"hpi"` as a new member; the spec checks whether any exhaustive
  `switch` in callers would then fail to compile and says so in the release notes.
- Released as 5.2.0 only after the server endpoints are live in production; the dashboard
  develops against a local copy until then and is pinned to `5.2.0` in its PR.

### Dashboard (data-dashboard; branch `feature/hpi`)

**Data Portal.** HPI is one What section, in catalog order, offered to the three widget types
below. Choosing a field is choosing an entry type (`{ dataset: "hpi", entryType: "hpi-pm25" }`).
The field picker groups fields as meta does (Overall, the 8 policy areas each with its
indicators, Context), with the short explainer beside each. An adapter `hpi` joins the catalog
registry.

**No dates.** HPI has no time. Its layers ignore When and resolution: the Profile and Ranked
tracts types have `time: "none"`, so the Portal hides When and Data resolution for them. On the
Map, see decision 1.

**1. Map.** A Map-own section, like pesticide use:
- One HPI layer at a time, a chosen field; tracts shaded by its percentile (by its value for
  context fields) on the meta scale, with the legend's level labels (never colour alone).
- Tracts HPI leaves out drawn as their own legend entry with the server's reason.
- Option: **outline the least healthy 25%** (from `hpi-score`'s flag), drawable over any other
  shading.
- Where: the tracts inside the widget's places, or all Valley tracts with no Where.
- A tract's detail panel shows its name, the chosen field (value, percentile in words), overall
  HPI and life expectancy, and a link to open it as a Neighborhood profile.
- Show/hide in the toolbar; Map options keys follow the pesticide-use pattern
  (`hpiShown: false` only, `hpiOutline: true` only). The chosen field is the layer's
  `entryType`.

**2. Neighborhood profile** (new type, `time: "none"`, `maxPlaces: 1`, `accepts: ["hpi"]`):
- Place: a tract, or a point place (a school, an address, a location) resolved to its 2020
  tract through `lookupRegionPlace` with `type: ["tract"]`. An area place (county, city, ZIP)
  isn't one tract: the Portal says so and offers Ranked tracts instead.
- Shows, in order: the tract's name and which place led there; overall HPI rank (in words and as
  a bar on the meta scale) and quartile; life expectancy; the 8 policy areas as labelled bars,
  each opening its indicators; context (population, group quarters, race and ethnicity shares)
  last; the attribution line.
- No layers to choose: the profile always shows every field. (Its `entryType` stays empty.)
- A tract with no HPI shows the server's reason and its context fields only.
- Downloadable: one row per field (field, value, percentile) plus attribution lines.

**3. Ranked tracts** (new type, `time: "none"`, `accepts: ["hpi"]`, any number of areas):
- Where: one or more areas (county, city, ZIP, school district, AB 617 community …); none means
  every Valley tract. Tracts are those `within` the areas (the list endpoint's `within_mode`;
  the server spec settles intersects vs contained).
- Columns: tract name, then each chosen field (one layer per field, up to `LAYERS_MAX`), each
  as percentile in words with the value beside it; plus the least-healthy-25% flag. Sortable by
  any column; sorted by overall HPI rank by default.
- Downloadable: CSV of every row and both value and percentile per field, with the attribution
  and licence lines at the top (the step 4 CSV's header convention).

**Shared rules.**
- Attribution (HPI's licence: noncommercial use only, with attribution to PHASoCal including its
  copyright and trademark notice; texts from meta, which carries #365's README wording). Shown:
  - **Data Portal:** in the HPI What section, under its description (credit line + licence
    summary, with the full notice a toggletip away).
  - **Each widget:** a short credit line ("Data: California Healthy Places Index, Public Health
    Alliance of Southern California") on the Neighborhood profile and Ranked tracts widgets and
    in the Map legend whenever an HPI layer or the outline is shown, with a toggletip or link to
    the full notice. Fullscreen and phone layouts keep it.
  - **Where values leave the app:** every CSV download (profile, ranked tracts, and any Map
    download that includes HPI) starts with the credit, citation, copyright notice and licence
    lines. Shared dashboards (share links, live shares, copies) carry no extra text: they show
    the same widgets, so the same credit lines; saved documents never store the text (it comes
    from meta at display time). This is the first dataset whose attribution the
  dashboard shows; it is built generally (a dataset's `attribution` from its meta) so others can
  use it once "Dataset license and attribution text" is decided.
- Wording: every percentile is written in the meta's words (direction-aware), never as a bare
  percentage. HPI values are labelled as HPI's 2015–2019 estimates, not SJVAir measurements.
- New types are lazy-loaded (bundle budget 250 KB); `analyzable: false` for now (Release 3);
  Paraglide for every UI string; WCAG 2.2 AA (sortable table headers, bars with text values,
  keyboard everywhere).
- The three place-handling spots for new types (`sharing/points.ts`, `PlacePickerDialog`
  `regionOf`, the Portal's type switch) are covered for both types.
- Saved documents: the new types and Map keys are added to the document schema; older
  documents are unaffected.

### Specs and order

One branch per repo; the dashboard's specs stack on `feature/hpi` and it merges into `main` once.

1. **Server + SDK** (catalog, meta, values, tract names; the `hpi` module).
2. **Data Portal section + Map** (adapter, field picker, the Map section).
3. **Neighborhood profile.**
4. **Ranked tracts.**

Merge order once #365 is merged and deployed: our sjvair.com PR (retargeted to `main` by GitHub)
→ sdk-js PR and the 5.2.0 release → the dashboard PR pinned to 5.2.0. Every merge and the release
need the user's yes.

### Deferrals this records (in the same change)

- `DEFERRED.md` (dashboard): HPI next to SJVAir measurements (Release 3 Analysis); 2010 tracts and
  non-tract HPI roll-ups.
- "The Census Bureau's short name for census tracts" fires here (tracts in resident-facing views):
  this work answers it for HPI views only (decision 5), and the entry is updated to say so.
- "Dataset license and attribution text": HPI's text comes from its publisher, not guessed; the
  entry is updated to say HPI is done and the rest still need the user.

## Decided by the user (2026-12-15)

The user took my recommendation on each ("let's go with your recommendations").

1. **HPI is a context layer on the Map.** "Datasets line up" doesn't cover it, as it doesn't cover
   place outlines: an HPI shading or outline may sit under air data for any date or range, with
   HPI's years (about 2015–2019, published 2022) in its legend. Recorded in `ARCHITECTURE.md` →
   "Datasets line up" in the implementation.
2. **Ids: specs now, the user reviews the list.** The server and SDK specs are written now; the
   user reviews the full id list in the server spec before the server PR opens. Ids are permanent
   once in production (saved dashboards store them), not before; they are our own mapping, not
   #365's column names, so a rename in #365 changes only our code. Ids are version-neutral
   (`hpi-score` means the version the server holds; meta names the version). Whether and when to
   tell dmpayton about the stacked PR stays the user's call.
3. **Explainer texts:** written by me in plain words from HPI's technical report, credited to it,
   and reviewed by the user before the server PR. Every dashboard spec reads them, so this review
   gates the stack.
4. **Attribution is text only:** the credit line and the full copyright and trademark notice, no
   logo (a logo would need PHASoCal's permission and a served image). The user may ask PHASoCal
   (AskHPI@thepublichealthalliance.org) to confirm; that's theirs to send.
   **Held open for the user's answer (raised by the coordinator, 2026-12-15):** HPI's copyright
   notice (#365's `datafiles/hpi/README.md`, 2020 workbook) says use "should include proper
   attribution to the Public Health Alliance of Southern California, including copyright and
   trademark logos". Text only may fall short of that wording. If logos are needed, meta gains a
   logo image field, the server serves the file (with PHASoCal's permission), and the credit line
   on each widget, the Map legend and the Data Portal shows it.
5. **Tract names in HPI views only:** HPI responses carry "Census Tract 1, Fresno County"; the
   server's general tract name ("Census Tract 06019000100") stays.

## Calls made after the builder check (mine, for the user to check)

- **Ids name what the field is, not the model column.** The policy area "Healthcare Access" is the
  model's `insurance` and the indicator "Health Insurance" is `insured`; mechanical ids would put
  `hpi-insurance` next to `hpi-insured`. Ids follow HPI's published names (`hpi-healthcare-access`,
  `hpi-health-insurance`), and the user reviews the full list in the server spec before the PR.
- **Three blank states, each worded by meta:** a tract HPI leaves out (`no_score_reason`), a tract
  the Map draws that has no HPI row at all ("not covered by HPI"), and one blank field on a scored
  tract ("HPI has no value for this field here"). The Map legend gets an entry for each state that
  occurs. The server spec counts current-vintage tract shapes against HPI rows locally.
- **"Accessed [date]" in the citation:** CSVs fill in the download date (Pacific); on screen the
  citation leaves the accessed date out.
- **Policy-guide links:** the server spec checks whether PHASoCal publishes stable per-area pages;
  if not, meta links to the HPI site once and the per-area links are recorded in `DEFERRED.md`.

## Left to the builder

- Exact entry type ids and unit strings (server spec; reviewed before the PR).
- The scale's level count and colours (server spec; colour-blind safe, distinct from the AQI
  colours).
- Layout and visuals of the profile and the table within the design system.
- Whether the profile's bars reuse the chart code or are plain elements.
