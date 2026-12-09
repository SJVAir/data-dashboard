# Roadmap

Sequencing for the dashboard direction. Decided 2026-09-24 at the end of the IDEA.md
planning session. Design lives in `ARCHITECTURE.md`, current status in `TODO.md`, and
everything deferred in `DEFERRED.md`.

**Every numbered item below is its own sub-project** with its own spec, then plan, then
implementation. Sub-projects in a sibling repo (sjvair.com, sdk-js, django-resticus, map-sdk, monitor-map,
mobile) need an approved plan in that repo before any change. Publishing any package
needs explicit per-release approval.

**Sibling-repo baseline (reviewed 2026-10-13):** monitor-map 4.2.0 (still one map per page);
the mobile app is `../mobile` (v4.0.5); sjvair.com `main` includes the notifications redesign
(#246) and Pesticides Data Explorer (#275), and the Facility Emissions Explorer (#282, merged
2026-10-13), with #261 still open; `@sjvair/sdk` is
unchanged at 4.5.0.

**Where things stand (2026-11-04): Foundations (Release 1, step 1) is done and merged into `main`**
(#11). Specs 1, 2, 3, 5a, and 5b were each merged into `foundations` first (spec 4 was dropped;
Collections moved to Release 3). 5b's server and SDK sides are merged too (sjvair.com #296 into
`develop`, sdk-js #33 into `release/4.8.0`). **Step 2 (the layout engine and windowing) is done and
merged into `main`** (#21, 2026-11-02): specs 2a (arranging, #13) and 2b (windowing, #15), with
follow-ups #16–#18; the touch check passed, and the screen-reader check is deferred until before
go-live or beta testers. **The server-backed documents (sync) track's spec 1 is merged** (sjvair.com
#297 into `develop`, sdk-js #34 into `release/4.8.0`); **its dashboard spec 2 is merged into
`main`** (PR [#23](https://github.com/SJVAir/data-dashboard/pull/23), 2026-11-02; @sjvair/sdk 4.8.0-beta.3, sjvair.com #298 on `develop`), and so is
**spec 3, live share links** (PR [#26](https://github.com/SJVAir/data-dashboard/pull/26),
2026-11-03), and **spec 4, recovery** (PR [#29](https://github.com/SJVAir/data-dashboard/pull/29),
2026-11-03; its sjvair.com `deletedAccount` change is #299 on `develop`). The hosting track is built (sjvair.com
#295) and step 3's catalog, codes, and coverage are built (sjvair.com #293, sdk-js 4.8.0-beta.1). Step 3's spec 1 (scale metas, tiers, region hierarchy, forecast and CalHeatScore wrappers) is merged too (sjvair.com #300 into `develop`, @sjvair/sdk 4.8.0-beta.4); spec 2 is next in a new sjvair.com session. **The design pass is done and merged into `main`** (2026-11-04: [#33](https://github.com/SJVAir/data-dashboard/pull/33) the look, [#34](https://github.com/SJVAir/data-dashboard/pull/34) wording and behavior), so **step 4 is next** in this repo. `map-sdk` milestone 1 is merged (`SJVAir/map-sdk` #1, 2026-11-04; not yet published), so the Map widget can build on it.
Both server PRs are on sjvair.com `develop`, not yet in production. Current baseline: monitor-map
4.3.0, mobile 4.0.6, @sjvair/sdk 4.7.0 (the next release is 5.0.0, renamed from 4.8.0 on 2026-11-04; betas only until sjvair.com `develop` reaches production; `5.0.0-beta.3` is the latest). Details in `TODO.md` →
"Start here".

## Done (v1 tab era)

- ~~monitor-map modularization~~: `MapShell`, released in `@sjvair/monitor-map` 3.3.0.
- ~~Data dashboard scaffold~~: merged as SJVAir/data-dashboard#1.
- ~~Monitors tab (map + calendar)~~: #2. Then the multi-region selector and
  single-parent narrowing (#3, #4).

## Now: independent of everything

- ~~**Mobile Alerts screen fix (sjvair.com, sdk-js, mobile).**~~ Done: sjvair.com #287 (in
  production via release #291, 2026-10-22), @sjvair/sdk 4.6.0, and mobile #112 (shipped in
  4.0.6). The screen had never shown a correct level and then showed no alerts at all; fixed
  with a server `level` field, an SDK minor release, and an app release. See `TODO.md`.
- **Missing forecast zones (sjvair.com).** Production has no forecasts for Tulare, Kern, or
  Sequoia because their 3 `custom` regions aren't loaded. Imported and verified locally, and
  #289 (logging skipped zones) is in production; the production import itself is out of scope
  (user, 2026-10-20). See `TODO.md`.
- ~~**PM2.5 breakpoint fix (sjvair.com).**~~ Done: #288, in production via release #291
  (2026-10-22). `levels.py` had been only half-updated to EPA's 2024 AQI revision; it was
  urgent and separate from this project. See `TODO.md`.

## After launch

- **Welcome tour** (this repo; the user, 2026-12-08). A guided tour for new people ("Getting
  around", then "Adding a widget" through the Data Portal), a viewer version for live share
  links, and a "How do I…" list in Help. Spec: `docs/superpowers/specs/2026-12-08-welcome-tour-design.md`.
  **Done, merged into `main` 2026-12-09 (#82, f11812a), released as v1.1.0.** Screen-reader and
  real-phone hand checks are still the user's.

## Release 1: Dashboard

1. **Foundations** (this repo). **Done, merged into `main` 2026-10-27 (#11).**
   - platform adapter
   - data layer (in-memory cache plus HTTP caching; documents local-first): automatic
     resolution, incomplete-period
     stitching, shared polling, last-requested-wins, pause when the tab is hidden,
     catalog-driven handling of unsummarized data (worker downsampling, span caps), the
     dataset adapter registry, and `DateRangeSpec` → Pacific date resolution
   - a theme-token layer (CSS variables for colors, fonts, radii, spacing, motion)
   - Paraglide (English-only) and the `format` module
   - `SavedDocument`, `QueryDescriptor`/`DateRangeSpec`, `applyChange`, and undo/redo;
     changes as serializable JSON with explicit targets, a persisted unsynced-change queue
     with its base version, and cross-tab sync via `BroadcastChannel`
   - autosave (no explicit Save) with a "Saved" indicator; picker actions (new,
     duplicate, rename, delete with an undo toast); local soft delete with a "Recently
     deleted" list (about 30 days), and `copiedFrom` on local copies
   - local durability safeguards (`storage.persist()`, status note, backup nudge, quota
     errors) and "Clear my data"
   - local storage spaces (an anonymous space plus one per account) for documents, queued
     changes, and place preferences
   - upgrade safety: validate after each upgrade and keep the original locally for 30 days
   - the checked-in CSP host reference list, build output shaped for template embedding,
     and Sentry via the platform
     adapter, with the git commit as the build id
   - version-skew handling (newer documents read-only, version-tagged change queue,
     `version.json` deploy detection and chunk-load failures with a reload prompt)
   - Export/Import `.json` and URL-fragment sharing (`/import`), with schema validation and size limits
     on every incoming document
   - **a fresh start** (decided 2026-09-24): the v1 app shell, sidebar, tab routes, and
     tab pages are removed; the new top-nav shell and route table replace them from this
     step on. The v1 app was never deployed, so there are no users or URLs to migrate.
     Existing code is reused only if it's exactly what the new design needs. **Before
     removing it**, write `docs/reference/v1-lessons.md` capturing the server behaviors
     and edge cases the v1 code and its tests learned (behaviors, not code).
   - the action/context-menu registry
   - the top-nav app shell, with `basePath` support in `src/router.ts` for serving under
     `sjvair.com/workspace/`
   - browser support floor (Chrome/Edge 111+, Safari 16.4+, Firefox 128+) with an
     unsupported-browser notice; a CI bundle budget check (about 200 KB initial; warns,
     doesn't fail) and per-widget code splitting
   - a shared `readableColor` helper, outlined swatches, labels always shown with level colors
   - MIT license, a CI license check (permissive only), third-party notices
   - scrubbed front-end error reporting to Sentry, an in-app privacy note, and a preview
     feedback link (no Google Analytics on `/workspace/`)
   - CI: lint, type-check, tests, and build on every PR. PRs into `main` run the full
     suite (three engines plus axe); feature-branch PRs run the fast set
   - Vite dev proxy to the local sjvair.com stack (same-origin cookies in dev), plus a
     one-time `csrftoken` cookie bootstrap
   - test infrastructure: Vitest browser mode, Playwright (3 engines) with fixture
     routing, axe, and a dev-stack smoke suite
   - installable via a web app manifest (no service worker in Release 1), plus an
     offline banner
2. **Dashboard layout engine and windowing**: snapping grid, drag/resize,
   minimize-to-taskbar, fullscreen, and responsive stacking. Proven with placeholder
   widgets. Includes the **WCAG 2.2 AA** pieces: keyboard move/resize, live-region
   announcements, focus management, `prefers-reduced-motion`.
3. **Metadata enablers** (sjvair.com + sdk-js; runs in parallel with 1–2)
   - the available-pollutants list
   - the `meta/datasets/` catalog, with permanent ids (regions and locations referenced by type and official code, not the
     per-database `sqid`) and `retired` markers instead of
     deletions
   - the coverage endpoint
   - scale metas
   - a shared action `tier` on every scale level, using **CalHeatScore's 0–4 scale** (heat
     maps one to one; CalHeatScore's official per-score descriptions, with SJVAir-written guidance); AQ levels mapped Good 0 …
     Unhealthy 3, Very Unhealthy and Hazardous 4 (decided 2026-10-14)
   - **first:** sdk-js request options (optional `signal`/`init`, global
     `setRequestDefaults`), which Foundations' data layer needs (released 2026-10-21 as @sjvair/sdk 4.7.0)
   - SDK wrappers for forecasts, CalHeatScore, and CalEnviroScreen (done: forecasts and
     CalHeatScore in spec 1, CalEnviroScreen in spec 4; @sjvair/sdk 5.0.0-beta.1)
   - region hierarchy, choice lists, and display hints (metadata gaps 5–7)
   - verify production `school_district` rows and the 3 `custom` forecast-zone regions (the
     other 6 zones are counties); import if missing
   - location (schools, child care) name search, SDK wrappers, and a production data check
   - extend `regions/places/lookup/` with rounded coordinates (POST body; coordinates scrubbed
     from logs, Sentry, Scout) and `?monitor=` (containing
     regions), plus the SDK wrapper update
   - HTTP cache headers on the summary endpoints (built 2026-11-04, with the lookup, a
     weather-station listing, and the Pacific-time rollup fix: sjvair.com #301 and sdk-js #38,
     merged 2026-11-04; not yet in production)
   - hardcoded-value cleanup in sjvair.com, and fixing sdk-js `api-urls.md`

- ~~**Design pass**~~ **done** (merged into `main` 2026-11-04, #33 and #34; decided 2026-09-28 as
  its own small sub-project before step 4 and the private preview): the palette, typography,
  spacing, motion, and component styling through Foundations' theme tokens, dark mode with a
  switch, and the wording and behavior fixes parked for it. Spec
  `docs/superpowers/specs/2026-11-03-design-pass-design.md`.

4. **The Data Portal and the non-map widgets** (seven specs, stacked into
   `step-4`; see `TODO.md`; spec 3b, the Data Portal layers, added after spec 3 by the user on
   2026-11-05). **All seven specs merged into `step-4` by 2026-11-10** (#36, #38, #40, #43, #45,
   #47, #49), and `step-4` merged into `main` with the user's yes
   - **The Data Portal** (built as "Get data", renamed from the Data Explorer and Widget
     Creation view 2026-11-05; the Data Portal since 2026-11-19): data first, then how to show
     it; Add to dashboard or Download CSV; catalog-driven dataset sections, layers and overlays,
     advanced resolution override; built in spec 3
   - **spec 3b:** the Data Portal's layers for weather (CIMIS station summaries, with a station
     choice), smoke per day, and monthly pesticide use (with the explorer's filters); number
     layers in strips under the chart and on their own; on `@sjvair/sdk` `5.0.0-beta.6` (the pesticide
     filters; server and SDK first done 2026-11-05: sjvair.com #310–#313, sdk-js #51–#54)
   - the **starter dashboard** (first-visit default; place defaults to Fresno County, with a
     "Change place" bar; the first edit makes a personal copy) with non-map widgets: Current
     conditions, Forecast strip, "Can we go outside?", a chart, a calendar, and
     a welcome Note (the heatmap was dropped 2026-11-09). Until it
     exists, `/` and "new from starter" open a blank dashboard
   - the `WidgetType` registry and `WidgetDataConfig`, including optional resolution pins
     (calendars `day`; pin → override → ladder)
   - the "Duplicate widget" action
   - point places resolved to the smallest containing region with data (labeled; frozen
     on staging)
   - the **shared place picker** (monitors, regions, schools and child-care sites, or
     points; "place" here means a
     `PlaceRef`), reused by the Map widget
     (step 5) and alert rules (Release 2)
   - Chart
   - Calendar (day-colored) (built on `step-4-spec-5`, 2026-11-09; colored by the daily figure since SDK beta.8)
   - Calendar (contribution) (built on `step-4-spec-5`, 2026-11-09; colored by the daily figure since SDK beta.8)
   - Current conditions
   - Data table
   - Notes (safe Markdown: raw HTML off, link allowlist) (built in spec 6, merged 2026-11-10, #49)
   - heat for areas larger than a ZIP (highest ZIP score, labeled); forecasts via the
     containing zone
   - location privacy: rounded points to lookups; shares default to the region, with a
     per-share "share exact location" option
   - starter details: lives at `/workspace/`, "Change place" is a preference, a real edit
     copies and replaces the URL, and sharing copies first
   - ~~Hour × weekday heatmap~~ (dropped 2026-11-09)
   - Forecast strip
   - "Can we go outside?"
   - client-side self-monitoring thresholds (in-browser notifications are desktop-only in
     Release 1)
5. **`map-sdk` and the Map widget** (decided 2026-09-24: split out of monitor-map)
   - `@sjvair/map-sdk` (new repo): instance-scoped core, plugins, `MapView`, optional
     metadata/messages/format providers with defaults,
     app-level data stores. **Milestone 1 spec approved 2026-11-03** (in the map-sdk repo):
     what the dashboard needs, with presets for monitors, region fill, HMS smoke and fire,
     CalHeatScore ZIPs, and forecast zones, published to npm as `0.x`. monitor-map parity is
     milestone 2; its spec was approved 2026-11-04 (in the map-sdk repo). **Milestone 1 merged
     2026-11-04** ([map-sdk #1](https://github.com/SJVAir/map-sdk/pull/1)). **Milestone 2 (monitor-map
     parity) merged 2026-11-04** ([map-sdk #4](https://github.com/SJVAir/map-sdk/pull/4)), on
     `@sjvair/sdk` 5.0.0-beta.3 with the legacy `levels` fallback removed. Neither is published yet;
     monitor-map 5.0 needs a published `0.x`.
   - MIT licenses: `map-sdk` from creation, and `monitor-map` in its rebuild
   - the dashboard's Map widget on `map-sdk`: map feature clicking (method A), synced both
     ways with step 4's shared place picker (method B). **Seven specs** (the user, 2026-11-11;
     spec 2 split into 2 and 3 on 2026-11-12; schools added 2026-11-17; spec 6 split into 6a and
     6b on 2026-11-18),
     each a PR into a `step-5` branch, which merges into `main` once at the end:
     1. **The widget core:** live PM2.5 monitors around the widget's places, the places outlined
        and framed, picker sync, "Change place", the location-privacy rules, lazy-loaded and
        torn down when off screen. **Merged into `step-5` 2026-11-12** (#53, on map-sdk
        `0.1.0-beta.9`).
     2. The Map's data per tile (several data sets, monitors limited to the tile's places,
        chosen in the Data Portal and loaded through the dashboard's data layer), the saved map
        selection, the reading card's Select/Remove and Shift-click, and the focus area (map-sdk
        `0.1.0-beta.11`).
     3. The options toolbar, built from the tile's data, plus Settings, on map-sdk's shared
        toolbar (after map-sdk part 5), and viewer changes on read-only dashboards. **Merged
        into `step-5` 2026-11-15** (#57, on map-sdk `0.1.0-beta.13` and `@sjvair/sdk`
        `5.0.0-beta.10`).
     4. A date-range mode and region fills.
     5. Pesticide use by section and township, and spray notices.
     6. In two parts (the user, 2026-11-18):
        - **6a, dataset rules:** every layer of a widget covers the same dates at the same data
          resolution (`ARCHITECTURE.md` → "Datasets line up"); the Map steps by day, month or
          year; one figure per pollutant everywhere. **Merged into `step-5`** (#61,
          2026-11-19), on `@sjvair/map-sdk` `0.1.0-beta.21` and `@sjvair/sdk`
          `5.0.0-beta.15`.
        - **6b:** "Show in a chart" / "Show in a table" from a map's selection. **Merged into
          `step-5`** (#62, 2026-11-20), on `@sjvair/map-sdk` `0.1.0-beta.22`. Next: spec 7.
     7. Schools and child care as a Map data set (added by the user 2026-11-17, after spec 6b,
        since spec 6b decides how a Map's layers reach charts and tables).
   - **Critical path (decided 2026-09-28): only `map-sdk` → the dashboard's Map widget.**
     There is no interim single-map build on monitor-map 4.x.
   - **Parallel, not blocking:** monitor-map rebuilt on `map-sdk` on a branch. **The Map
     widget and the monitor-map rebuild both build against pre-1.0 `map-sdk`, and 1.0 is
     cut once both have validated the API.** Its `main` (which sjvair.com builds) changes only once verified,
     with approval.
     **monitor-map 5.0 spec approved 2026-11-05** (in the monitor-map repo): work goes into
     `release/5.0.0`, merged into `main` on go-live day; mobile tries npm betas from it. The
     rebuild is merged into `release/5.0.0` (monitor-map #126, 2026-11-06).
   - **On the go-live path (changed 2026-11-04, the user):** the monitor-map 5.0 rebuild and the
     mobile migration onto it must be done before sjvair.com `develop` is released, and the
     mobile release ships the same day (see `DEFERRED.md`).

- **Parallel track: hosting on sjvair.com** (approved sjvair.com plan first). An import
  of this repo's `main` into `dist/` during each Heroku deploy (the monitor-map pattern, no
  pinning), a Django catch-all route for `/workspace/*`, and Heroku config vars for
  `VITE_*` keys. Merging to dashboard `main` is the deploy approval point. The dashboard is embedded in a **dedicated Django template** (the monitor-map pattern, but
  not extending the site's base template, so no Google Tag Manager, Bulma, or site chrome).
  A CSP on `/workspace/*` (report-only first, then enforced) with the host list kept beside
  the view, `noindex` on shared pages, static files on S3 uploaded pre-compressed with cache headers
  (the map's pipeline; the manifest served by Django), and the dashboard's own Sentry project and DSN config var. Also:
  `ensure_csrf_cookie` and no forced trailing slashes on `/workspace/*`, and a check that no
  CMS page uses `workspace`. This repo: router `basePath` `/workspace/`, fixed-name entry files for the template, and
  `setOrigin(location.origin)`. Also: confirm the repo is public (done 2026-09-28) and
  restrict the MapTiler and NREL keys by domain (with separate keys or allowed domains for
  localhost dev and a staging preview).
- **Parallel track: email-only accounts** (sjvair.com + sdk-js, decided 2026-09-28).
  Phone becomes optional; an account needs a verified phone or email; a new email
  verification flow; login and registration by either; a neutral 13+ age confirmation;
  optional `full_name`; a site privacy policy page; the server "remember me"
  checkbox. Phone flows keep working for
  mobile. It follows shortly after launch: Release 1 launches with phone-only accounts (the
  user, 2026-11-23).
- **Parallel track: server-backed documents** (sjvair.com + sdk-js + django-resticus,
  decided 2026-09-24). **First, the CSRF fix** in django-resticus (with the SDK header and
  sjvair.com page updates), before any cookie-based saves. Merging to resticus `develop`
  needs explicit approval (it's effectively a production deploy while unpinned). The
  `SavedDocument` model and endpoints, live share links (read-only
  plus "Make a copy"), versioned local-first sync (automatic replay of non-overlapping
  edits; a prompt only on true overlaps), local →
  account migration, the sign-in flow (Release 2 replaces the redirect with an in-app
  dialog), sign-out removing the account's local space, the "made by a user" bar on shared pages, and the model details (server keeps the
  client UUID, revocable `share_token` (≥ 128 bits), `noindex` shared pages, staff takedown of share
  links in the admin, body size limit, per-user document-count
  and save-rate limits, rejection of `schemaVersion` downgrades, document snapshots with restore, account deletion covering documents and share links (with
  a backup offer), a block list
  for bad builds, a restore-or-discard prompt,
  "no longer available" share pages, `copied_from`, soft delete with a
  30-day restore, owner-only delete, and an optional public display name). Anonymous users
  stay local, with durability safeguards. Sign-in in Release 1 **redirects** to
  sjvair.com's login/registration pages (the server "remember me" change is owned by the
  email-only accounts track); sdk-js
  makes `apiToken` optional on account calls (shipped in 4.7.0). Saves carry the account id
  (refused on a mismatch). The dashboard reads the session `account/` response, which omits
  `api_token` (built in spec 5b; no separate endpoint).
  **Held from spec 5b for this track, built in sync spec 2 (2026-11-02):** the switch of signed-in
  work into an account space, the "add your work to your account" prompt, sign-out removing
  local copies, hidden spaces on expiry or an account change (30-day removal), saves bound to
  an account with the re-check before each sync, and the backup reminder's "sign in to keep
  this safe everywhere" line. Also with the email-only accounts track: the return trip to the
  dashboard after sign-up (before go-live at the latest).
  **Built in sync spec 3 (2026-11-03):** live share links (create, copy, stop sharing), the
  read-only `/shared/:token` page with the "made by a user" bar and "Report this page" (with
  sjvair.com's contact-form pre-fill, #297), "Make a copy", "Based on …" credits, and the
  optional public display name.
  **Built in sync spec 4 (2026-11-03):** the account's saved versions in "Restore an earlier
  version" (a restore keeps the replaced version first), Recently deleted synced with "Delete
  now" deleting from the account on every device, and "account gone" (the deleting browser
  removes that account's local copies when sjvair.com sends `deletedAccount`, sjvair.com #299).

- **Private preview from about step 4** (decided 2026-09-24). An unlisted preview (e.g.
  a staging Heroku app, a hidden route, or the server's `beta_tools` flag) for a pilot teacher and a researcher, so the
  windowed-dashboard experience gets real feedback well before go-live. The mechanism is
  decided in the hosting-track plan.

6. **Map widget in the starter, and go-live.** The default dashboard a first-time visitor sees
   (not a blank page) uses non-map widgets, including a calendar, from step 4. The Map
   widget joins once step 5 lands. **The `sjvair.com/workspace/` route goes live when Release 1 is
   complete.** Until then the route stays disabled or hidden (except for the private
   preview), so work in progress on `main` isn't public. Merges still need explicit
   approval. Before go-live: a low-end device performance check, and monitor-map 5.0 plus the
   mobile release on it ready to ship the same day as sjvair.com `develop` (the user, 2026-11-04).

## Release 2: Alerts

- **Server work starts in parallel with Release 1**, once an sjvair.com plan is
  approved:
  - generalize `Subscription` into alert rules for monitor/region/location pollutants (gated by
    available pollutants), forecasts, and nearby pesticide notices
  - built on the **2026-10-12 notifications redesign** (escalation-only texts, existing
    throttles, the `Notification` audit model); level-category thresholds; no extra guard rails
    (quiet hours deferred)
  - migrate existing SMS subscriptions to rules with today's behavior exactly (new
    features default off); keep the legacy endpoints as a logged compatibility layer so
    mobile works unchanged
  - SMS for every alert type, a new email channel (verified email, one-click
    unsubscribe; **depends on the email-only accounts track's verification flow**; SMS,
    inbox and rules can ship first), a `channel` field on `Notification`, a per-rule event record for every
    kind of rule, and the alert inbox API (a read view over those events)
  - per-account channel availability in the alert metadata (covers the `sms_alerts` flag)
  - rules pause (with an inbox notice) when their target is retired; account deletion
    removes rules, the delivery log, and the inbox marker
  - alert metadata
- sdk-js wrappers for the new alert endpoints.
- **In-app session sign-in**: a `POST account/session/` endpoint plus an in-app sign-in
  dialog, replacing Release 1's redirect so mid-flow sign-in keeps context.
- Dashboard: an alert-rule UI (lazy sign-in), the alert inbox, and the Alerts feed
  widget.

## Release 3: Analysis

1. **Collections and the analysis engine** (Collections moved here from Release 1 on
   2026-10-25): the Collections store and drawer, "Mark for analysis" / "Analyze" /
   "Add to collection ▸" on every `analyzable` widget (plus the calendar's and map's
   "selected data" variants), staging that freezes rolling ranges to fixed Pacific dates
   (with a per-item "keep rolling" toggle), `AnalysisSpec`, the full Analysis view, and
   worker-side engine steps (resample, align, lag, aggregate, correlate).
2. **The ten starter analyses.** #7 and #8 use the CalEnviroScreen and CalHeatScore
   wrappers (both done in Release 1 step 3); #7 still needs `calenviroscreen/meta/` (see
   `DEFERRED.md`).
3. **Export-to-notebook bundles**: Python first, then R, then Deno/TypeScript.
4. **JupyterLite app**: Pyodide only, bundled for offline use, a separate static app.

The Release 3 step 1 spec (Analysis engine) must also decide what IDEA.md and the planning session left open:

- the Analysis view's layout (Collections drawer, list of analyses, results)
- the user-defined analysis editor UI
- the geographic crosswalk method: monitor→region, tract (CES), ZIP (CalHeatScore),
  county/MTRS (PUR), and area weighting

## Later

Everything in `DEFERRED.md`, each entry with its own revisit trigger. The notable ones:

- web push
- SJVAir-curated public templates (on top of Release 1's server-backed documents)
- drawn-shape map selection
- more alert sources
- translations
- the Tauri desktop build (after a WebKitGTK spike)
