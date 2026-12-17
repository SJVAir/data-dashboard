# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

SJVAir's data dashboard — a Vite + Svelte 5 SPA: a personal, interactive dashboard and
data-analysis toolbox over all public SJVAir data, for community members, schools, and
researchers. Three views: **Dashboard** (windowed widgets), the **Data Portal** (configures a widget's
data), and **Analysis** (Collections, starter analyses, notebooks). The Data Portal was formerly
"Widget Creation", "the Data Explorer" and "Get data" (older docs, specs, commits and PR titles
use those names); use "Data Portal" in new text.

Where to look:

- `IDEA.md` — the planning brief this direction comes from.
- `ARCHITECTURE.md` — all design decisions (each notes which IDEA.md question it resolves).
- `TODO.md` — current status and "start here".
- `ROADMAP.md` — sequencing of sub-projects.
- `DEFERRED.md` — the dashboard's deferred and ruled-out items (see the standing rule below).
- `docs/reference/` — server data inventory, notebook-kernel evaluation.

## Commands

```bash
npm run dev          # Start development server
npm run dev:lan      # Dev server over HTTPS on the local network (phone testing; accept the
                     # self-signed certificate once)
npm run build        # Production build
npm run preview      # Preview production build
npm run check        # Type-check Svelte components
npm run check:watch  # Type-check in watch mode
npm run test         # Run the Vitest suite once (unit + browser-mode component tests)
npm run test:unit    # Vitest unit tests only (Node)
npm run test:browser # Vitest browser-mode component tests only
npm run test:watch   # Run Vitest in watch mode
npm run test:e2e     # Playwright E2E on Chromium (builds and serves /workspace/)
npm run test:e2e:all # Playwright E2E on Chromium, Firefox, and WebKit
npm run test:e2e:podman # All three engines in the official Playwright image (podman)
npm run test:dev-stack # Local-only: dev server + sjvair.com podman stack smoke (run `npm run dev` first)
npm run test:embedding # Local-only embedding suite against the stack (needs WORKSPACE_E2E_IDENTIFIER and
                        # WORKSPACE_E2E_PASSWORD; optional WORKSPACE_E2E_STATIC = the static folder to expect)
npm run test:csp-stack # Local-only CSP walk against the stack's enforced header (needs WORKSPACE_E2E_IDENTIFIER and
                        # WORKSPACE_E2E_PASSWORD; local stack only)
npm run test:sync-stack # Local-only RemoteDocuments contract against the stack (same account env vars;
                        # optional WORKSPACE_E2E_ORIGIN, default http://localhost:8000)
npm run check:build  # Check dist/workspace/ against the hosting contract (after a build)
npm run check:budget # Check the initial bundle budget (after a build); warns when over, never fails
npm run lint         # Prettier check + ESLint (cached in node_modules/.cache: a re-run checks only
                     # changed files; CI starts with no cache)
npm run format       # Auto-format with Prettier
```

## Architecture Overview

Plain Vite SPA — no SvelteKit, no server-side rendering. Routing is handled by
`sv-router` (`src/router.ts` exports `{ route, navigate, p, isActive }`; `src/App.svelte`
renders the top nav and `<Router />`). The base path is `/workspace`. Routes live under
`src/routes/`: `/` (last-opened dashboard or the starter), `/dashboards` (the list), and
`/dashboards/:id`; the full table is in `ARCHITECTURE.md` → "Routing, URL state & undo".
The v1 tab code was removed in Foundations spec 1 (a fresh start). When building new code,
reuse existing code only if it's exactly what the new design needs.

### State architecture

- **Dashboard direction (new code):** the URL identifies _where you are_ (dashboard,
  fullscreen widget, the Data Portal, Analysis); saved documents hold _what's there_.
  All document edits go through `applyChange` (gives undo/redo), and every change
  autosaves (there is no explicit Save). See `ARCHITECTURE.md` →
  "Routing, URL state & undo" and "Saving & sharing documents".
- **Where it lives (Foundations spec 1):** documents and their change log in IndexedDB
  through the platform adapter (`src/lib/platform/`); `DocumentSession`
  (`src/lib/store/document-session.svelte.ts`) applies changes, keeps undo/redo, autosaves
  after 500 ms, and syncs other tabs over `BroadcastChannel` (`src/lib/store/tab-channel.ts`).
  On `pagehide` and when the page is hidden it also writes pending changes to a synchronous
  journal (`platform.journal`, `localStorage` on the web), replayed when the dashboard next
  opens.

### Related SJVAir projects

- `@sjvair/map-sdk` (sibling repo `../map-sdk`) — the map library, at 1.5.1: the per-map core,
  plugins, `MapView` and data stores. **Dashboard map widgets use its `MapView`, not monitor-map.**
  See `ARCHITECTURE.md` → "Map SDK".
- `@sjvair/monitor-map` (sibling repo `../monitor-map`) — SJVAir's interactive map _experience_
  (MapShell, routes, panels, options toolbar, legend, and the standalone build sjvair.com imports),
  at 5.0.0, rebuilt on map-sdk. The mobile app uses its `/core` and `/routes` entry points. This repo
  doesn't depend on it.
- `@sjvair/sdk` (sibling repo `../sdk-js`) — the SJVAir API client. Covers `monitors`
  (with `entry_type`s like pm25/pm10/o3/etc.), `hms` (smoke/fire), `collocation_sites`,
  `pesticides`, `regions`, and `account` (login, subscriptions, air alerts).
- `../sjvair.com` — the Django server (data, user accounts, alert/notification system).
  **sjvair.com work branches from and PRs into its `main` branch.** (Its `develop` branch, used
  through Release 1 from 2026-10-19, was merged into `main` for the 2026-11-25 production deploy and
  has since been deleted.)
- `~/workspace/django-resticus` — the REST framework sjvair.com's API is built on
  (remote `dmpayton/django-resticus`; sjvair.com installs its `develop` branch unpinned).
  The user has access. It has the session CSRF fix since 2026-11-26; see `ARCHITECTURE.md` → "CSRF protection".
- `../mobile` — the current SJVAir mobile app (`SJVAir/sjvair-mobile`, Svelte 5 +
  Capacitor), at 5.0.0 (2026-11-25). It consumes `@sjvair/monitor-map` `5.0.0` through its `/core`
  and `/routes` entry points (using `monitorsManager` as an app-wide data store) and
  authenticates with `Token` headers only. Its `CLAUDE.md` lists off-limits areas (`ios/`,
  `android/`, CI, env config, Capacitor plugin calls). Publishing a GitHub Release there
  ships to TestFlight and the Play beta track, so it needs explicit approval.

**Get an approved plan before modifying any sibling project**, and never break its
existing consumers (monitor-map is also used by sjvair.com and the mobile app).

### Platform & auth rules

- **Web-first, Tauri-ready** (see `ARCHITECTURE.md` → "Platform strategy"). Never call
  `localStorage`, `Notification`, file-save APIs, etc. directly from components or
  managers — go through the platform adapter layer so a Tauri build can swap them.
- Never enable cross-origin isolation (COOP/COEP) app-wide.
- **Metadata is the source of truth** (see `ARCHITECTURE.md` → "Metadata as source of
  truth"). Never hardcode labels, units, breakpoints, colors, scales, or coverage — read
  them from server `…/meta/` endpoints; if missing, add them server-side.
- **Datasets line up (dashboard only)** (see `ARCHITECTURE.md` → "Datasets line up"): every
  layer in a widget covers the same dates at the same data resolution. Never mix times or
  resolutions in one dataset; a dataset not offered at the chosen resolution can't be selected.
- **English-only but translation-ready** (see `ARCHITECTURE.md` →
  "Internationalization"): all UI strings through Paraglide messages, no concatenated
  sentences, all formatting through the shared `format` module, never store generated
  English in saved documents.
- **Dates use Pacific time (America/Los_Angeles), never the browser's zone**, via the
  `format` module; weeks start on Sunday. See `ARCHITECTURE.md` → "Time zone & calendar
  conventions".
- **No analytics or tracking in the dashboard** (no Google Analytics/Tag Manager). Error
  reports go through the platform adapter with strict PII scrubbing. See `ARCHITECTURE.md` →
  "Telemetry, analytics & privacy".
- **Treat document content as untrusted** (see `ARCHITECTURE.md` → "Security baseline"):
  validate every incoming document with a schema and size limit, render Markdown with raw
  HTML off, and never inject HTML or use inline scripts (a CSP on `/workspace/*`, report-only then enforced, backs this up).
- **The dashboard is embedded in a dedicated Django template on sjvair.com** (the
  monitor-map pattern, but not extending the site's base template). The build emits
  fixed-name entry files; `index.html` is for local dev and standalone builds only. See
  `ARCHITECTURE.md` → "Deployment" → "Template embedding".
- **Auth mode depends on deployment context** (see `ARCHITECTURE.md` →
  "Authentication"): session cookie when served from sjvair.com's origin (Release 1:
  `/workspace/`); `Token`
  header when standalone on another origin or under Tauri.

## Licensing

This repo is **MIT** (decided 2026-09-28; copyright holder: "Central California Asthma
Collaborative (SJVAir)", decided 2026-10-14; the `LICENSE` file was added in Foundations spec 5a), as are `map-sdk` and `monitor-map`. Only add
dependencies with permissive licenses (MIT, BSD, Apache-2.0, ISC; MPL-2.0 only if
unmodified; OFL-1.1 for fonts only, decided 2026-10-26). The build checks licenses and generates third-party notices (`vite-plugins/licenses.ts`). See `ARCHITECTURE.md` → "Licensing".

## Deferred work — standing rule

**`DEFERRED.md` is the register of everything deferred or ruled out in the dashboard,** and of
sjvair.com's entries until that project has its own. Start with its "Due a decision" list. Whenever
anything is deferred — in a brainstorm, spec, plan, code review, or implementation — add
it to `DEFERRED.md` in the same change, with why and what triggers revisiting it. Never
leave a deferral only in a spec/plan/TODO/commit message. Items leave `DEFERRED.md` only
by being done or explicitly dropped by the user (recorded under "Dropped").

**map-sdk, monitor-map, sdk-js, web-widget and mobile each have their own `DEFERRED.md`** (since
2026-12-14). Record a deferral there when that project would do the work.

## No flakes — standing rule

**A test that fails only under load or only sometimes has a real cause: find it and fix it** (the user,
2026-12-16: "if there was an error, fix the error"). Don't rerun it, retry it or record it in
`DEFERRED.md` instead, and that includes CI reruns (`gh run rerun --failed`). Reproduce it on demand (a
forced pause, a paused animation, CPU throttling), fix the cause, and show the forced reproduction now
passes. Raise a time limit only when the work is measured to need it; a limit that hides a hang is not a
fix.
Two traps found fixing them (2026-12-16): Vitest's `expect.poll`, `expect.element` and `vi.waitFor`
advance fake timers on every check, so don't poll inside a fake-timer window; and an endless animation (a
skeleton's pulse) never finishes, so never wait on every animation in a subtree without skipping those.

## Check before designing — standing rule

**Before proposing any option, read the code it touches in every repo involved** (other repos
read-only) and say what you checked. Before stating what exists, read it (the user, 2026-12-17, for
every SJVAir project).

## Don't design around breaking another SJVAir repo — standing rule

The user owns every SJVAir repo and updates and releases them together (the user, 2026-12-17). A
new message key, option or changed signature is fine: put things where they belong, list the change
in the release notes, and tell the coordinator, so the other repo adopts it in its own session.

## Key Libraries

Installed:

| Library                            | Purpose                                                            |
| ---------------------------------- | ------------------------------------------------------------------ |
| `sv-router`                        | Client-side routing                                                |
| `@sjvair/sdk`                      | Air quality data API                                               |
| `date-fns`                         | Date handling                                                      |
| `@date-fns/tz`                     | Pacific-time date math (via the `format` module)                   |
| Paraglide JS (inlang)              | UI message catalog (English-only today)                            |
| `zod`                              | Validating every incoming document                                 |
| `idb`                              | IndexedDB (inside the platform adapter only)                       |
| `lz-string`                        | URL-fragment document sharing                                      |
| shadcn-svelte / bits-ui            | Accessible UI primitives                                           |
| `svelte-sonner`                    | Toasts (via shadcn-svelte's `sonner`)                              |
| `@lucide/svelte`                   | Icons                                                              |
| `@sveltejs/enhanced-img`           | Optimized images                                                   |
| `color2k`                          | `readableColor` for text on level colors                           |
| Vitest                             | Unit tests and browser-mode component tests                        |
| `vitest-browser-svelte`            | Rendering components in Vitest browser mode                        |
| Playwright, `@axe-core/playwright` | E2E on Chromium/WebKit/Firefox; WCAG 2.2 AA checks                 |
| `@sentry/browser`                  | Scrubbed error reports (via the platform adapter)                  |
| `lexical`, `@lexical/*`            | Notes editor (0.53.0, pinned exactly; lazy)                        |
| `marked`                           | Notes Markdown lexer, raw HTML off (18.2.0; lazy)                  |
| `uplot`                            | **All** charts, time-series-first (1.6.32, pinned exactly)         |
| `@sjvair/map-sdk`                  | Map widget: core, plugins, `MapView` (1.5.1, pinned exactly; lazy) |

Planned (decided, not yet installed — see `ARCHITECTURE.md` → "Tech stack"):

| Library               | Purpose                                          |
| --------------------- | ------------------------------------------------ |
| `terra-draw`          | Drawn-shape map selection (via a map-sdk plugin) |
| JupyterLite + Pyodide | Separate `/notebooks/` app (Release 3)           |

## Environment Variables

Copy `.env.example` to `.env` and fill in real values (never commit `.env` itself):

```
SJVAIR_DEV_SERVER=          # optional, not VITE_-prefixed: dev proxy target for /api/ and /account/ (default http://localhost:8000)
VITE_PROD_URL=              # production standalone/Tauri builds only (passed as prodUrl); ignored in dev, never set for the sjvair.com build
VITE_MAPTILER_KEY=          # MapTiler basemap key (injected into map-sdk; public in the build, so domain-restrict it)
VITE_NREL_KEY=               # NREL alt-fuel API, EV-stations plugin (public in the build; domain-restrict it)
VITE_SENTRY_DSN=            # the dashboard's Sentry project DSN (public by design); unset = error reporting off
VITE_OPENWEATHERMAP_KEY=    # currently unused anywhere (see DEFERRED.md)
VITE_CARBONMAPPER_KEY=      # reserved; unused (see DEFERRED.md)
```

## Releases and publishing — standing restriction

NEVER create a GitHub release, run `npm publish`, trigger a CI release/publish
workflow, or otherwise cause a package to be published, in this or any related
SJVAir project, without the user's explicit permission for that specific
release — every single time. Approval for one release does not carry forward
to the next, even later in the same session or as the natural next step of a
task already in progress. Always stop and ask first. **The same applies to production
deploys.** sjvair.com's Heroku deploy builds this repo's
`main`, so **merging to `main` is effectively a production deploy**: never merge to `main` without explicit approval.
The same goes for **monitor-map `main`** (sjvair.com builds it unpinned) and
**django-resticus `develop`** (sjvair.com installs it unpinned).

## Repo workflow

Decided 2026-09-28.

- **Feature work happens on a branch per sub-project**, created from `main`. Stacked PRs are
  fine for large steps. Never do feature or implementation work directly on `main`.
- **Small housekeeping fixes may go directly to `main`** (e.g. a forgotten version bump in
  `package.json`), but only when the user asks. sjvair.com builds this repo's `main`, so even
  these are production deploys and need explicit approval. Docs-only changes may go straight to
  `main` (the user, 2026-11-24).
- **Build each spec straight toward its step's final design** (the user, 2026-11-12, for every
  remaining Release 1 step and most likely Release 2; this repo only). No stop-gap UI or interim
  behaviour to make a feature usable between specs: a step branch merges into `main` once, at the
  end. Between specs, keep the test suite green, every other widget working, and saved documents
  opening without errors.
- **No PR just for a version bump** (the user, 2026-12-15): the bump goes in the branch that carries
  the work. A `release/x.y.z` branch is only for a release that gathers several feature branches.
- **`main` is not branch-protected** for now (see `DEFERRED.md`).
- **The `planning` branch was merged into `main` on 2026-10-19** (PR #5), with the user's
  approval, once planning was finished.
- **Foundations (Release 1, step 1) was merged into `main` on 2026-10-27** (PR #11), and
  **step 2 (layout engine and windowing) on 2026-11-02** (PR #21), and **sync spec 2
  (dashboard sync) on 2026-11-02** (PR #23), and **sync spec 3 (live share links) on
  2026-11-03** (PR #26), and **sync spec 4 (recovery) on 2026-11-03** (PR #29), and **the design pass on 2026-11-04** (PR #33, with its stacked PR #34), each with the user's approval. Each Foundations spec was a PR into the `foundations` branch first. Later
  steps branch from `main` the same way (e.g. a step branch, with stacked spec PRs into it).

## Working notes (HPI, 2026-12-15)

- **The Data Portal's preview Map toolbar works** (the user, 2026-12-16). `TileOptionsContext` has a
  `"draft"` mode (`src/lib/widgets/shared/tile-options.svelte.ts`) that `Preview.svelte` provides:
  toolbar changes go into the draft's options, saved on apply. A widget type with its own toolbar
  options should honour all three modes (edit, view, draft).
- **HPI's server shapes:** a policy area's own field is the group's `entry_type`, not one of its
  `entry_types`; rank scales have no units; `outline` is a top-level meta scale. Check the built
  sjvair.com code (`camp/apps/hpi/fields.py`), not spec examples.
- **E2E fakes for Map data live in `e2e/map-data-server.ts`** (`routeMapHPI` for HPI), next to the
  other Map fakes; `e2e/fixtures/hpi-meta.json` copies the SDK's fixture. `routeMapHPI` also serves
  one tract record (`e2e/fixtures/hpi-tract.json`, the local stack's reply for 06019000602; other
  codes 404), the tract point lookup (a 2010 and a 2020 tract for any point) and tract regions.
- **A new widget type has four place-handling spots** (HPI spec 3 added the fourth):
  `sharing/points.ts` (what a point is shared as), `PlacePickerDialog`'s `regionOf`, the Data
  Portal's Show as conversions (`get-data/show-as.ts`), and `places/replace.ts` (what the
  change-place bar may move it to; `onlyTracts` keeps a profile off areas).
- **`isHPIType`** (`src/lib/widgets/hpi-types.ts`) marks the timeless HPI widget types (the
  Neighborhood profile and Ranked tracts); `onlyTracts` is the profile alone, and Ranked tracts is
  in `areasOnly` (`places/replace.ts`). Their Data Portal conversions live in
  `src/lib/get-data/hpi-types.ts`.
- **Tile options helpers** (`src/lib/widgets/shared/tile-options.svelte.ts`): `isPreview(ctx)` is
  true in the Data Portal's preview or with no context, where a widget offers nothing that acts on
  a dashboard (hand-offs); read-only and share views keep them. `shownWidget(ctx, widget)` is the
  widget with a viewer's held options over the saved ones: pass it to anything that reads options
  for output (downloads), so a file matches the screen.
- **The HPI hand-offs** (`openProfile`, `openRanked`) live in
  `src/lib/widgets/shared/hpi-hand-off.ts`, light so no widget imports the Map's chunk for them.
- **The Map's HPI follows Where** (2026-12-16): `HPIBlock` draws only the tracts `hpiWhereCodes`
  gives (`src/lib/widgets/map/data/hpi-where.ts`: the Where's regions from `whereRegionRefs`,
  shared with the sites, through `hpiTractsIn`); with no Where it loads nothing and asks for a place
  (the sites' note names it beside other layers).
- **HPI's meta and tract list are in every E2E test** (`routeHPIData`, called from `e2e/fixtures.ts`,
  so any widget type can load, e.g. in the CSP walk's Show as previews); `routeMapHPI` calls it too.
  The tract list (`hpi/3.0/`): `e2e/fixtures/hpi-tracts-page.json`
  (six real tracts of the city of Fresno, one unscored, one with no score but a life expectancy, two
  least healthy) for Fresno County or the city of Fresno (`r6phe`, `njyup`), none for other regions,
  `least_healthy_25pct=true` filtering, four to a page so paging is read. Pass a
  `URLSearchParams[]` as its second argument to see the requests (`region_id`, `within_mode`).
- **Subagent briefs** carry the shared-stack rule word for word: "NEVER start, stop, restart,
  recreate or rebuild any shared container or image (sjvair db, redis, sjvaircom_*); if the stack
  is down, stop and report." Ask reviewers whether each new test would fail on wrong behaviour.

## Working notes (drag performance, 2026-12-17)

The cause, numbers and fix are in `docs/superpowers/specs/2026-12-17-drag-performance-design.md`,
`ARCHITECTURE.md` ("Dashboard layout mechanics") and `DEFERRED.md`'s drag entry. Lessons beside them:

- **A custom property set inline on an element that changes often inherits**, so each change
  restyles the element's whole subtree (a widget frame's grid place restyled ~20 frames, 530–610
  elements, per retarget). When nothing inside reads it, register it with
  `@property { syntax: "*"; inherits: false; }`, and give it a specific name (`--frame-*`), since
  registration applies page-wide.
- **FLIP: read every box before cancelling or starting any animation.** Cancel, read, animate per
  item forces one restyle and layout per item.
- **Measuring drag frames:** on a quiet machine the check's p95 can't tell good from bad (the old
  code got 16.8 ms in 3 single runs). Use a frame-logging copy of the check (frames over 20 ms, the
  top frames) with `--repeat-each=6`. For the cause, record a Chromium trace with
  `browser.startTracing`, categories `devtools.timeline` plus
  `disabled-by-default-devtools.timeline.invalidationTracking`, and read `UpdateLayoutTree`'s
  `elementCount` and `StyleRecalcInvalidationTracking`'s reasons. Run the same probe on an old
  commit in a scratch worktree to compare.
- **A stacked PR moved onto `main` after its base merges gets no CI:** a base change is an
  "edited" event, and CI runs on opened, synchronize and reopened. Merge `main` into the branch and
  push to start `e2e-full`; don't start CI by hand.
- **Worktrees have no `.env`.** For a dev server, link it: `ln -s ../../.env .env` (git-ignored).

## Working notes (map-sdk 1.5.1, 2026-12-17)

- **A map-sdk upgrade's message keys:** `messages.test.ts` checks `MAP_MESSAGES` against map-sdk's
  catalog, so it fails until every new key is in `messages/en.json` and the table. Count them from
  map-sdk's tags (`git diff vA vB -- src/lib/data/messages/en.json`); the installed catalog is at
  `node_modules/@sjvair/map-sdk/dist/data/messages/en.json`.
- **map-sdk's `group` rows (1.5):** a group's list starts open if a child is on when its menu first
  opens, then stays as the person leaves it; unticking leaves it open. The chevron is a separate
  button named "{label} choices". A closed menu's rows are drawn but hidden, so Playwright role
  queries see only the open menu's rows (two rows with one label in two menus don't clash there);
  in Vitest browser tests with `FakeOptionsToolbar` every row is visible, so scope to the group.
- **Await `expect.element(locator)` before `locator.element()`** in a browser spec: `.element()`
  is synchronous and throws while a menu is still opening, which looks like a correct first failure.
- **Marker Clusters per layer:** read a layer's clustering with `clusteredOf(options, layer)`
  (`src/lib/widgets/map/options.ts`), never `options.clustered`: old documents keep `clustered`,
  new ones `clusters`. A viewer's change is compared by what each drawn layer does
  (`sameClusters` in `toolbar/wiring.svelte.ts`), since the two shapes mean the same.
- **Narrow Map tiles fold the toolbar into one "Open map options" panel** of sections, so a
  screenshot or E2E step that opens menus by their buttons must open the panel first.

## Code Style

- **Tabs** for indentation (not spaces)
- **Double quotes** for strings
- No trailing commas
- Print width: 100 characters
- Prettier + ESLint (flat config); run `npm run format` before committing
- Tailwind CSS v4 for styling; prefer utility classes over custom `<style>` blocks
- **Styling values come from theme tokens** (CSS variables for colors, fonts, radii,
  spacing, motion); never hardcode them in components, so the design pass is a token swap.
  Enforced by `src/lib/theme/token-discipline.test.ts` (raw palette classes and hex colors fail)
- UI components from shadcn-svelte (bits-ui). **Never use Bulma** (the server's CSS
  framework) in this project.
- **Accessibility target: WCAG 2.2 AA** (see `ARCHITECTURE.md` → "Accessibility"). Every
  drag interaction needs a keyboard alternative; animations respect
  `prefers-reduced-motion`.
- **Supported browsers:** Chrome/Edge 111+, Safari 16.4+, Firefox 128+ (Tailwind v4). Keep the
  initial bundle around 250 KB compressed and lazy-load each widget type's code (CI warns
  when over; a soft limit, decided 2026-11-02; raised from 200 KB on 2026-11-10).
- **Never convey meaning by color alone**: always show the level label or tier. Use the
  shared `readableColor` helper for text on level colors, and outline colored swatches.
- Animations for transitions are encouraged; responsive layouts are required (phones
  must work, though they aren't the primary target)
- Svelte 5 runes only (`$state`, `$derived`, `$effect`) — no legacy `$:` reactive statements
