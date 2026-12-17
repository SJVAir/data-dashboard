# Deferred work

**The dashboard's register of everything deliberately deferred or ruled out.** It also holds
sjvair.com's entries until that project has its own list. Nothing leaves this file except by being
done (move it to `TODO.md` → Done) or explicitly dropped by the user (move it to "Dropped" with the
date and reason). Specs, plans, and other docs link here instead of keeping their own deferred lists.

Each entry records **why** it was deferred and **what should trigger revisiting it**.

**map-sdk, monitor-map, sdk-js, web-widget and the mobile app keep their own deferred work** (since
2026-12-14). Add new items for them there, not here:
[map-sdk's `DEFERRED.md`](https://github.com/SJVAir/map-sdk/blob/main/DEFERRED.md),
[monitor-map's `DEFERRED.md`](https://github.com/SJVAir/monitor-map/blob/main/DEFERRED.md),
[sdk-js's `DEFERRED.md`](https://github.com/SJVAir/sdk-js/blob/main/DEFERRED.md),
[web-widget's `DEFERRED.md`](https://github.com/SJVAir/web-widget/blob/main/DEFERRED.md), and
`DEFERRED.md` in the private mobile repo.

---

## Due a decision

The trigger has passed for each of these (checked 2026-12-14). The full entry is under the heading in
parentheses; search for its title.

- "Dataset license and attribution text" (Open decisions): was due before launch. The text has to come
  from the user.
- "Should hidden monitors be subscribable and send alert texts?" (Alerts): was due before launch.
- "Document writes get Django's CSRF check by accident" (Platform & infrastructure): resticus #25 merged
  on 2026-11-26.
- "Branch protection on `main`" (Platform & infrastructure): `main` has been the production deploy since
  2026-11-25.
- "App-wide Postgres JIT off" (Platform & infrastructure, sjvair.com): production has JIT on.
- "The startup chain keeps LCP over 2.5 s on a throttled phone" (Widgets): was due shortly after launch.
- "Screen-reader check of keyboard arranging" (UI & UX): was due shortly after launch.

## Platform & infrastructure

- **The CSP walk and other stack runs leave their dashboards in the test account.** _Found
  2026-11-25 (the coordinator, go-live CSP walk)._ Each run of `e2e-local/csp-stack.spec.ts` (and the
  other stack suites) creates dashboards in the seeded `WORKSPACE_E2E_*` account and never deletes
  them. At the server's 50-document limit, saves get 403 `limit_documents`, the dashboard stays
  "Saved in this browser", and the walk times out waiting for "Restore an earlier version…" (WebKit,
  2026-11-25, after Chromium and Firefox used the last slots). The user had the account's 51
  dashboards deleted. **Why deferred:** a test-hygiene fix, not a launch blocker. **Revisit when** a
  stack run next hits `limit_documents`, or at the next change to the stack suites: delete what the
  run created in an `afterAll`, or clear the account before the run.
- **Initial bundle: the hand-kept `BARRELED` list and further trims.** _Deferred 2026-11-04
  (step 4 spec 1, Task 15)._ The build keeps the app chunk's modules in one file
  (`appGroup()` in `vite.config.ts`), found by walking the static imports from `src/main.ts`.
  Packages reached through a barrel (today date-fns' index and Paraglide's `m`) are listed by
  hand in `BARRELED` and left to the bundler, since the walk reaches all of them but only the
  used ones are bundled; a new barrel-imported package used only by lazy code would otherwise
  land in the initial bundle. Further trims found but not needed to get under budget (195.7 KB
  after Task 15): Conflict and Remote decision as on-demand dialogs (about 1.5 KB), mounting
  the toaster at idle (about 8 KB), and `zod/mini` in place of classic zod (whose
  `toJSONSchema` processors add about 8.5 KB; a bigger change). **Revisit when**
  `check:budget` jumps after adding a package (check whether it needs a `BARRELED` entry), or
  when the budget is next over.
- **bits-ui helpers in `BARRELED` (initial bundle near the budget).** _Deferred 2026-11-05
  (step 4 spec 3, Tasks 9–11)._ To keep the Data Portal's bits-ui primitives (Select, Accordion,
  Collapsible, Toggle Group, Alert Dialog) out of the initial bundle, `vite.config.ts`'s
  `BARRELED` names them and some bits-ui helpers by hand (some used only by Select); a bits-ui
  upgrade that renames or moves them may pull them back into the app chunk. After this spec the
  initial bundle is about 199.6 KB of the 200 KB soft budget. **Revisit on** a bits-ui upgrade (re-run
  `check:budget`), or a change to how `appGroup()` treats re-exports.
- **The initial bundle over 200 KB again.** _Trimmed 2026-11-04 (step 4 spec 1)_, this once:
  from 213.9 KB gzip (the design pass plus the SDK bump and the widget groundwork) to 195.9 KB,
  by loading rarely used dialogs and the dashboards list on demand and keeping uPlot, the data
  layer, and each widget type's code out of the initial bundle. The budget is a soft limit
  (`check:budget` warns, never fails). **Revisit when** `check:budget` warns again (the user:
  decide then, trim or raise the budget, rather than trimming every time).
- **The initial bundle size (soft budget raised to 250 KB, 2026-11-10).** The user, during step
  4 spec 6 (205.3 KB then): change the limit to 250 KB "so this question stops being a pain
  point halting our work"; if the bundle is too big, address it later. Sessions no longer stop to
  ask about growth under 250 KB. History below.
  **Earlier: a little over 200 KB after step 4 specs 4 and 5 (accepted for now).**
  _Deferred 2026-11-08 (step 4 spec 4, Task 10 and Task 14); updated 2026-11-09 (spec 5)._
  `check:budget` reads 204.8 KB gzip against the 200 KB soft budget (199.7 KB before spec 4,
  202.1 KB after it). Spec 4's growth is the three widget descriptors, the dashboard menu's
  Notifications item, and the `thresholds` field in the change schema; spec 5's is the two calendar
  descriptors, their date and place-spot helpers, and the registry's new fields (`defaultRange`,
  `menu(ctx, env)`, `accepts.onlyPollutant`); the calendars' own code is lazy. The user accepted
  the spec 4 growth on 2026-11-08 and the calendars' on 2026-11-09, and accepted the final
  204.8 KB for now on 2026-11-09 (no trim, budget unchanged).
  Candidates if trimming later: lazy-load the widget type icons, drop the menu item's icon.
  **Revisit when** `check:budget` grows further, or before step 4 merges into `main`.
- **Upload compression, cache headers, ordered upload passes, and a post-deploy header
  check for the dashboard's static files.** _Deferred 2026-10-26 (the user, in the hosting
  track and Foundations spec 5a)._ The dashboard is uploaded to S3 exactly as monitor-map is
  today (one `aws s3 sync`, uncompressed, no `Cache-Control`, no ordering, the sync not
  failing the release on error), to keep shipping identical to monitor-map. Costs: about 3–4×
  the bytes on the wire against the 200 KB compressed budget; browsers may heuristically cache
  the fixed-name `app.js`/`app.css` after a deploy (spec 5a's reload button re-fetches them
  with `cache: "reload"` first); a page loading mid-deploy can hit a missing chunk (the reload
  bar covers it). **Revisit together with** monitor-map's upload, or when the low-end device
  check shows slow loads. _Looked at in step 6 spec 1, 2026-11-23: **on hold, the user's call
  (2026-11-23).** Lighthouse (`docs/reference/lighthouse-2026-11-23.md`; mobile preset, DevTools
  throttling, median of 3) shows what it costs. On the E2E fakes, a first visit with the Map
  fetched up front: compressed LCP 5.37 s, FCP 3.80 s, 765 KB of script; uncompressed LCP 9.14 s,
  FCP 6.79 s, 2,580 KB of script. After the Map's code waits until its frame nears the screen: LCP
  5.39 s compressed against 8.63 s uncompressed, FCP 3.88 s against 6.76 s, script 326 KB against
  978 KB. On the local stack (uncompressed, as S3 serves it), a saved dashboard with a Map had LCP
  10.35 s and median TBT 224 ms. The trigger stays at go-live._
- **Remove the `@jsr/sjvair__sdk` license exception.** _Deferred 2026-10-26 (Foundations spec
  5a)._ The license check names `@jsr/sjvair__sdk` as an exception because the JSR build has no
  license field and no license text, so the third-party notices carry none for it. **Revisit
  when** sdk-js ships a `LICENSE` file (and a license field in its JSR package): remove the
  exception and check the notices include its text.
- **A test of the real Sentry envelope.** _Deferred 2026-10-26 (Foundations spec 5a, final
  review)._ The scrubbing is unit-tested on the event the app hands to `@sentry/browser`, but
  nothing checks the envelope the SDK actually sends (no `user`, `infer_ip: "never"`, the
  scrubbed fields). A test with a capturing transport would. **Revisit when** the dashboard's
  Sentry project exists, together with the hand check of a real report.
- **CSP violations before IndexedDB opens aren't seen by the app.** _Deferred 2026-10-26
  (Foundations spec 5a, final review)._ The app's `securitypolicyviolation` listener starts
  only after the platform (IndexedDB) is ready, so violations during the bootstrap are missed
  in the app's own reports; the CSP header's `report-uri` still covers them. **Revisit if**
  the violation reports show gaps. _Looked at in step 6 spec 2:_ the CSP check sees bootstrap
  violations in the browser; the app's own reports still miss them.
- **WebKit and a failed chunk after reload.** _Deferred 2026-10-26 (Foundations spec 5a,
  final review)._ In the E2E suite, once Playwright's WebKit fails to import the app chunk
  (a routed 404 or abort, even with `no-store`), a reload or a fresh navigation in the same
  page fails the same import again without requesting the file. So the load-failed test checks
  recovery only on Chromium and Firefox; on WebKit it checks the message and that Reload
  refreshes the entry files and reloads. Unknown whether real Safari does the same after a
  real 404 (a page loading mid-deploy). **Revisit in** the beta preview: check a reload in
  Safari after a missing chunk; if it stays broken, retry the import under a new URL.
- **The SDK builds its zod schemas when its modules load.** _Deferred 2026-11-23 (step 6 spec 2,
  decision 1)._ `@sjvair/sdk` `5.0.0-beta.17` imports zod itself and builds `z.object` schemas
  at load (checked 2026-11-23: `node_modules/@sjvair/sdk/lib/meta/schemas/scale.js` does
  `import * as z from "zod"` and builds `z.object` at the top level; the same holds for the
  schema modules of `account`, `calenviroscreen`, `calheatscore`, `collocation_sites`,
  `forecasts`, `hms`, `meta`, `monitors`, `pesticides` and `regions`). There is one copy of zod
  in `node_modules` (4.6.7), so `$lib/zod`'s `z.config({ jitless: true })` applies to the SDK's
  schemas too. zod 4.6.7 reads `allowsEval.value` when an object schema is created
  (`node_modules/zod/v4/core/schemas.js`) and runs its `new Function` probe unless `jitless` is
  already set (`node_modules/zod/v4/core/util.js`, `allowsEval`). So the app is clean only
  because `$lib/zod` runs before the SDK's schema modules, the import order `$lib/zod` itself
  says not to rely on. **Why we leave it (option A):** the CSP check in CI fails every test on a
  reorder, so a regression can't merge unseen. **Why not B or C:** building the schemas lazily
  (B) touches about 40 modules and changes exports in a beta right before launch; setting
  `jitless` inside the SDK (C) makes a library change a global zod setting for the mobile app
  and monitor-map too. **Revisit:** after launch; when sdk-js next works on its schemas; or when
  the CSP check reports the probe.
- **Spec 5a polish.** _Deferred 2026-10-26 (Foundations spec 5a, final review)._ Small
  follow-ups, none blocking. **Revisit when** next touching each file:
  - The `/workspace` base path is written in four places and `https://www.sjvair.com` in two;
    share one constant each.
  - No test covers skipping the entry-file refresh when `BUILD_ID === "dev"`.
  - The browser-floor test doesn't assert the exact `color-mix()` string it probes.
  - The host-list logic is duplicated between `csp-hosts.test.ts` and
    `scripts/check-build-output.mjs`, and the list is flat across directives.
  - The license collection skips virtual modules (Vite's and rolldown's MIT helpers).
  - The bare `/account/` dev proxy prefix could shadow a future app route.
  - The embedding suite's "lazy chunk" check doesn't prove the chunk loads lazily.
  - `reload.ts`'s `location.reload` and the entry-file refresh are web-only behavior outside
    the platform adapter (Tauri).
- **Spec 5b polish.** _Deferred 2026-10-27 (Foundations spec 5b, task reviews and final
  review)._ Small follow-ups, none affecting correctness, security, or the token boundary.
  **Revisit when** next touching each file:
  - sjvair.com: v1 `accounts/endpoints.py` imports the session module in its own import
    block; tidy with the imports.
  - sjvair.com: the session password-change test juggles old and new passwords across the v1
    and v2 URLs and is hard to read; split it per version.
  - sjvair.com: `session_user_data()` round-trips through `json.dumps`/`loads`. Intentional
    (it matches the API's encoder, so the block equals the `account/` response); revisit only
    if it shows up in profiling.
  - sjvair.com: the staff identity-block test doesn't re-check that the page has no token
    (the signed-in test covers it).
  - Initials use `toLocaleUpperCase()` with the runtime's default locale; pass the UI locale
    when translations arrive.
  - The identity block's tests don't cover non-object JSON (`null`, `1`) or a missing `user`
    key (the schema already rejects them).
  - The identity source: a stale in-flight request can answer a forced re-check after the
    generation bump; an equal identity in `accept()` still bumps the generation; and the memory
    source reports cause `"recheck"` where the web source says `"load"` for the first answer
    (nothing depends on the difference).
  - One browser-test load failure on a first run (Vite re-optimizing dependencies), not
    reproduced; revisit if it recurs.
  - `AccountState` passes a received tab identity to `accept()` as validated, not as the
    parsed (normalized) value; mixes TypeScript private parameters with `#private` fields (as
    `App` does); and its `dispose()` is never called (the app lives as long as the tab).
  - Untested: the tab channel's own-echo `tabId` filter, and the signed-out → signed-in toast
    across tabs.
  - The account menu's keyboard test steps with `ArrowDown` and sleeps; use focus assertions.
    Its test user is cast `as never`, which hides type drift.
  - `returnPath`'s query comes from `serializeSearch(route.search)`, which rebuilds it from an
    object and collapses repeated keys. No route uses repeated keys; read the browser's real
    query through the router if one does.
  - E2E `account.spec.ts`: a redundant `page.goto` after "New blank dashboard", and the
    logout fixture's glob `**/account/logout/` also matches `/api/2.0/account/logout/`.
  - `identity.ts`'s `statusOf` has a long inline cast type; name it.

- **Tauri desktop build.** _Deferred 2026-09-23 (IDEA.md Q1)._ The web build comes first
  and the app is kept Tauri-ready (see `ARCHITECTURE.md` → "Platform strategy").
  **Revisit when** there is a concrete desktop-only win, such as tray-based background
  alerting or large offline datasets for researchers. **Prerequisite:** a WebKitGTK spike
  with a map widget to confirm Linux desktop is viable. The spike must also confirm JupyterLite
  kernels can access files under Tauri-set COOP/COEP headers (service workers don't
  register on `tauri://` on macOS — see `docs/reference/jupyterlite-kernels.md`).
- **"Open locally" for notebooks (Tauri).** _Deferred 2026-09-23 (IDEA.md Q6)._ Write an
  export bundle to a folder and launch the user's `jupyter lab` if installed. Not
  possible from a web page. (IDEA.md asked for "JupyterLabs for the desktop app". Bundling
  JupyterLab into Tauri was not chosen because it means shipping a full Python runtime and
  packages, which is large and hard to maintain; JupyterLite already works offline in
  Tauri, and researchers usually have their own Jupyter.) **Revisit when** the Tauri build starts.
- **Embeddable production build.** _Deferred 2026-09-14 (v1 spec)._ Needs a `sv-router`
  escape hatch (`routerEscapeHatch`/`basePath`) and a non-URL fallback for view state.
  **Revisit when** the dashboard's core views exist. Keep state managers from hardcoding
  ownership of the top-level route in the meantime. **Partly pulled forward 2026-09-24:** `basePath` support ships in
  Release 1 for serving under `sjvair.com/workspace/`. Still deferred: embedding in a
  host app with its own router, and the in-memory router mode. (The Django-template
  embedding on sjvair.com is decided and not part of this.)
- **Ask the user before changing sjvair.com's cross-origin settings.** _Noted 2026-09-24._ The dashboard
  doesn't depend on them, since it's served from the same origin. **Due for review;** the coordinator
  has the details.
- **Document writes get Django's CSRF check by accident, token clients included.** _Noted
  2026-11-20 (sjvair.com #344, finding 5 of [#341](https://github.com/SJVAir/sjvair.com/issues/341),
  session `sjvair-com-a7`; checked by the coordinator)._ resticus #25 (the session CSRF fix)
  merged on 2026-11-26. The document endpoints have had their own protection all along: `NoStoreMixin.dispatch`
  (`camp/api/v2/documents/endpoints.py`) overrides resticus's `csrf_exempt` `dispatch` without
  the decorator, so Django's `CsrfViewMiddleware` checks every unsafe documents request. Two
  effects: the protection depends on that mixin, not on resticus; and a `Token`-header client with
  no CSRF token (a standalone or Tauri build, see `ARCHITECTURE.md` → "Authentication") would be
  refused on document writes. Release 1 (session cookie on `/workspace/`) is unaffected. #344
  makes `test_csrf.py` always run, so a change to the mixin fails CI. **Revisit when** resticus
  #25 merges (decide whether the mixin keeps the middleware check or goes back to `csrf_exempt`),
  or when a token-mode build saves documents.
- **Pinning django-resticus in sjvair.com.** _Deferred 2026-09-28 by the user, who is
  discussing it with resticus's developer._ sjvair.com installs
  `git+https://github.com/dmpayton/django-resticus@develop` unpinned, so any commit to
  `develop` reaches production at the next deploy. That is why the CSRF fix's rollout
  order matters. **Revisit after** the user's conversation with the resticus developer.
- **Server-backed saved documents & live share links.** _Sequenced later 2026-09-23;
  **scheduled into Release 1 on 2026-09-24** as a parallel server track (see
  `ROADMAP.md`)._ This includes local → account migration. It stays listed here until it ships, then moves to TODO → Done.
  **Still deferred within it:**
  - SJVAir-curated public templates, which come after the basic model ships.
  - A public listing or search of documents. `public` visibility is reserved until
    templates ship. **Revisit with** templates.
  - Promoting fields inside `body` to real database columns (the server stores `body`
    without interpreting it, so it can't query inside documents). **Revisit when** a
    server-side feature needs to query documents (e.g. "dashboards using monitor X").
  - **Real-time push of document changes** (WebSockets or server-sent events). _Deferred
    2026-10-28 (sync design)._ Open pages poll about once a minute while visible instead.
    sjvair.com runs WSGI under gunicorn, so push would need an async server, a Redis channel
    layer, and new Heroku connection limits; a minute's delay suits teachers, schools, and
    one person on two devices. **Revisit when** someone needs changes to appear instantly
    (e.g. live classroom editing), or polling load becomes noticeable.
  - **Server change-log retention beyond the last 500 versions.** _Deferred 2026-10-28 (sync
    design)._ A device offline for longer than that can't tell which edits overlapped, so it
    always gets the three-choice prompt rather than a silent merge. **Revisit if** those
    prompts are reported.
  - **Merging colliding layout moves more cleverly.** _Deferred 2026-10-28 (sync design;
    decided with the user)._ Layout moves never prompt: the last save wins, and step 2's
    tidy fixes any overlap. Keeping both sides' intent (e.g. per-widget last-writer) isn't
    attempted. **Revisit if** people report layouts jumping back while tuning on two devices.
    _Seen in the spec 3 hand check, 2026-11-02 (the user; reproduced against the stack with two
    browser contexts); left as designed for now (the user's call)._ What a person sees: both
    devices offline, device A moves widget 2 down and renames another widget, device B moves
    widget 3 to the top. After both sync, both show B's whole arrangement: A's rename survives,
    A's move of widget 2 doesn't, though B never moved widget 2 on purpose. Why: a `setLayout`
    records the new rect of **every widget the move pushed** (its `to`, and `target.widgetIds`
    equals `to`'s keys), and nothing in it says which widget the person moved, so replaying B's
    move over A's puts every pushed widget back where B's grid had it. A rename names one
    widget, so two renames of different widgets both survive; one device renaming and the
    other moving also merges fine, in either order. **The likely fix:** have `setLayout` also
    record the widget(s) the person moved (a new field, set by the arrangement and windowing
    code that builds it), and when replaying one over theirs, apply only those rects and let
    step 2's tidy settle the rest, so both devices' deliberate moves survive. It changes the
    change format and `rebase`/`applyForced` for `setLayout` (sync spec 2's merge rule), so
    it's its own small branch, not part of a spec.
  - **A new display name reaches open shared pages only with the dashboard's next edit.**
    _Deferred 2026-11-02 (sync spec 3 plan)._ An open shared page polls
    `shared/<token>/changes/?since=N`, which answers just `{ version }` while the version is
    unchanged, and setting a display name isn't an edit. A fresh load always shows the new name.
    **Revisit if** an owner reports a stale name on an open page, or with any server change to
    that endpoint.
  - **Shared pages don't show their own "Based on …".** _Deferred 2026-11-02 (sync spec 3
    plan)._ The shared response carries no `copied_from` (by design: it's the owner's data), so
    a shared copy of a copy shows only the made-by bar. Copies people make still show "Based on
    …" for the dashboard they copied. **Revisit if** people ask where a shared dashboard came
    from. _Looked at in step 6 spec 3 (2026-11-24): the credit row now exists only with a credit;
    this still describes the behaviour._
  - **Each open shared page polls on its own** (no one-tab-per-browser leader as signed-in
    dashboards have). _Deferred 2026-11-02 (sync spec 3 plan)._ Viewers are mostly signed out on
    one tab each, and the sync design's cost estimate already counts one request per viewer per
    minute. **Revisit if** load from shared pages shows up in the server's monitoring.
  - **An open shared page whose next version is invalid stops polling.** _Deferred 2026-11-02
    (sync spec 3, while building)._ The page refuses a version that fails validation or is too
    large, switches to the "can't be opened" view, and stops polling; the owner's fix shows only
    after a reload. Refusing is the safe side. **Revisit if** an owner reports it, or if the
    format's validation gets stricter.
  - **A share made or stopped in one tab can briefly show the old state in another tab of the
    same account.** _Deferred 2026-11-02 (sync spec 3, while building)._ A list answered just
    before the change can overwrite the newer state; it heals on the next poll (up to 60 s).
    **Revisit if** the dialog showing a stale link is reported.
  - **`?widget=` stays in the address bar when a fullscreen shared dashboard becomes
    unavailable.** _Deferred 2026-11-02 (sync spec 3, while building)._ Nothing shows; it is
    harmless. **Revisit with** any URL-state cleanup.
  - **"Based on …" looked up while offline stays hidden until the next page load.**
    _Deferred 2026-11-02 (sync spec 3, final review)._ The answer is cached per page load, so a
    lookup that failed offline is not retried. **Revisit if** people report a missing credit.
    _Looked at in step 6 spec 3 (2026-11-24): the credit row now exists only with a credit; this
    still describes the behaviour._
  - **The Help menu's feedback link still opens sjvair.com's contact form with no topic
    pre-filled.** _Deferred 2026-11-02 (sync spec 3, final review)._ The server pre-fills only
    the shared-page report. This was part of the removed "Pre-filling sjvair.com's contact form"
    entry. It needs a small server change to accept a Feedback topic. **Revisit with** the next
    sjvair.com contact-form change.
- **Server-synced preferences** (last-opened dashboard, active Collection, Widget
  Creation defaults). _Deferred 2026-09-14 (v1 spec); re-confirmed 2026-09-25._ Documents
  sync in Release 1; preferences stay local per device (they're conveniences, and devices
  can reasonably differ). **Revisit when** users ask for preferences to follow them
  across devices; this would add a `preferences` kind of `SavedDocument` or a user-settings
  endpoint.
- **Heavier WASM analysis engine (e.g. DuckDB-WASM).** _Deferred 2026-09-23 (IDEA.md Q6)._
  Plain TypeScript over typed arrays in a worker is enough for now. **Revisit when**
  researcher-scale datasets make the TypeScript engine too slow or memory-bound.
- **Server-side location/radius search.** _Deferred 2026-09-14 (v1 spec); narrowed
  2026-09-28; updated 2026-10-13._ Point → containing-region lookup is **scheduled**
  (Release 1 step 3, `regions/places/lookup/`; still name-only on the server today). The
  server now has radius and buffer queries for pesticides (`sections/` by
  `lat,lng,radius`; `locations/` by radius up to 10 mi; `notices/active/` by bbox or
  `region`+`buffer`, but not by radius) and `regions/<id>/?buffer=1|3|5`, which Release
  2's pesticide-notice rules can build on. Still deferred: general
  monitor search by location/radius. Needs sdk-js and server changes. Drawn-shape selection resolves on the client, so it doesn't depend
  on this. **Revisit when** client-side resolution gets too slow or needs data the client
  doesn't have.
- **Pinned dashboard versions and runtime config injection.** _Deferred 2026-09-24._
  sjvair.com builds dashboard `main` on each Heroku deploy, the same as monitor-map, and
  `VITE_*` keys come from Heroku config vars at build time. **Revisit when** dashboard and
  server deploys need to diverge (e.g. a server hotfix blocked by a dashboard build, or
  a need to hold the dashboard back), or when keys must rotate without a redeploy. The
  options then are a tag/version pin, a CI artifact, and config injected by the Django
  view.

- **Branch protection on `main`** (PRs only, required CI). _Deferred 2026-09-28._ The user
  sometimes pushes small fixes straight to `main`. **Revisit when** more contributors join,
  or at go-live, when `main` becomes the production deploy.
- **Uploading source maps to Sentry.** _Deferred 2026-10-13._ It needs a secret Sentry
  token in sjvair.com's Heroku build. Errors are reported without it, but with minified
  stack traces. The repo is public and MIT, so serving source maps publicly is a simpler
  alternative. **Revisit when** an unreadable stack trace first costs real debugging time.
- **Bulk migration of saved references on the server** (rewriting every saved widget or
  rule from a retired id to its replacement). _Deferred 2026-10-13._ The `replacedBy`
  pointer handles it one widget at a time, as an undoable edit. **Revisit when** a
  widely used id is retired and per-widget switching would affect many people.
- **Full version history for documents** (previews, side-by-side comparison, named
  versions). _Deferred 2026-10-13._ Release 1 has a dated "Restore an earlier version"
  list for recovery only. **Revisit when** people use restore for everyday undo rather
  than recovery, or ask to compare versions.

- **sjvair.com API v2 archive links point at v1.** _Noted 2026-10-19 (Alerts fix)._ The
  v2 monthly-archive list builds each file's `url` with `Archive.get_csv_url()`, which
  reverses the **v1** route (`/api/1.0/.../archive/<year>/<month>/`), and the v2 archive
  tests (`camp/api/v2/archive/tests.py`) also exercise the v1 routes, so the v2 endpoints
  are untested. No current client uses archives (the SDK wraps them). **Revisit when**
  anything starts using monthly archives (e.g. a dashboard download feature), or with the
  next sjvair.com API cleanup. Needs an approved sjvair.com plan.
- **sjvair.com test settings depend on the local env.** _Noted 2026-10-19._ Without
  `TWILIO_AUTH_TOKEN`, 23 Twilio signature tests fail; with `BAM_MIRROR_ENABLED=1` in the
  local `.env.test`, 2 BAM tests fail (they expect it off by default). `camp/settings/test.py`
  could pin a dummy token and `BAM_MIRROR_ENABLED = False` so the suite runs the same
  everywhere. **Revisit with** the next sjvair.com test or settings change. Needs an
  approved sjvair.com plan.
- **sjvair.com: `ensure_csrf_cookie` on the map page.** _Deferred 2026-10-21 (monitor-map
  SDK 4.7 design)._ The subscribe button's `X-CSRFToken` relies on the `csrftoken` cookie
  that Django sets at login (1-year cookie vs. a 2-week session), so the page doesn't set it
  itself. **Revisit if** the resticus rollout's end-to-end subscribe check finds the cookie
  missing, or sjvair.com changes its CSRF/session settings. Needs a sjvair.com plan.
  **Checked 2026-10-22:** the signed-in check on local sjvair.com found the cookie present,
  so it stays deferred.

- **App-wide Postgres JIT off, or fixing the queries that trip it (sjvair.com).** _Deferred
  2026-11-10 (the user, closest-monitor work)._ Option: `-c jit=off` in `DATABASES` `OPTIONS`
  (`camp/settings/test.py` already sets it for tests), or rewriting the queries whose planner cost
  crosses `jit_above_cost`. Deferred because it affects every query, summary rollups included, so
  it needs its own measurement; the closest fix doesn't need it (its rewritten query costs about
  16k, below the 100k threshold). Related: switching `get_active()` itself from the join and
  `DISTINCT` to `EXISTS`, which may have the same cost in its other callers (the list,
  `current/`, `at/`, alerts); that needs a caller list and tests pinning each caller's rows.
  A likely candidate (sjvair.com #327's measurements, 2026-11-10): `pm25/current/` cache misses still
  take about 950 ms with 4 queries locally, probably the same join plus `filter_healthy`; it's
  prewarmed, so most readers hit the cache. Its join was replaced in `CurrentData` by #328
  (2026-11-10), but JIT still fires on the new `current/` plans for about 25–50 ms (cost
  320k–410k), so this entry still covers it.
  **Revisit when** the post-deploy check shows production has JIT on, or another endpoint's
  `EXPLAIN` shows JIT time dominating. **Due now:** the check on 2026-12-12 found JIT on in
  production.
- **resticus streams JSON one token at a time (django-resticus).** _Deferred 2026-11-10 (the
  user, sjvair.com monitor-list work)._ `StreamingJSONResponse` (`resticus/http.py`) passes
  `JSON_ENCODER().iterencode(data)` straight to `StreamingHttpResponse`, so the 486 KB monitor
  list goes out as about 87,000 pieces; the per-piece cost in Django's streaming path and
  `GZipMiddleware` is about 160 ms of a 170 ms cache hit locally. Fix in resticus: group the
  pieces into chunks of about 64 KB. Deferred because it's a change to the resticus fork (a
  separate repo; sjvair.com installs `develop` unpinned, and the local stack mounts the
  `go-live` branch); sjvair.com's follow-up PR (`select_related('airgradient__place')` in
  `MonitorMixin`, and `CachedEndpointMixin` caching encoded bytes, opt-in for `MonitorList` and
  `CurrentData`) sidesteps it for those two endpoints. **Revisit when** another large streaming
  endpoint (such as entries JSON lists) shows slow body time, or at the next resticus release
  work.

- **Storage rough edges from sync spec 2.** _Deferred 2026-11-02 (Sync spec 2, Tasks 2 and
  4)._ The web adapter's `spaces.move` and `spaces.list` may leave a transaction's `done`
  rejection unhandled (as `commit` can; `clearAll` uses `allSettled`); `spaces.move` awaits
  each id in turn instead of batching; and the remote's validation error report could carry
  the failing zod issue paths (never values) to make server drift easier to read. **Revisit
  if** unhandled-rejection reports show up from storage, moves of many dashboards are slow, or
  a validation report is hard to act on.

- **"No Burning For All" burn status.** _Deferred 2026-11-03 (step 3 spec 1)._ The forecast
  feed's exact `status` string for it is unconfirmed, so the `burn-status` scale has no level
  for it. The server stores unknown values as received and logs them. **Revisit when** the
  ingest log shows the new value: add the level in sjvair.com `camp/apps/forecasts/scales.py`.
  Meanwhile the Forecast strip shows the feed's text (step 4 spec 4, 2026-11-08).

- **Region meta counts are cached for 1 hour with no invalidation.** _Deferred 2026-11-03
  (step 3 spec 1)._ `regions/meta/` `count` can lag an import by up to an hour. **Revisit if**
  an import flow needs the new counts immediately (then invalidate the key from the import
  commands).

- **sjvair.com `CLAUDE.md`: monitor and region ids in command examples (found 2026-11-09).** The CIMIS section
  (`restamp_cimis`, `rebuild_summaries`) and the `repair_summaries` example still show `--monitor <id>` / `--region <pk>`.
  A sqid can start with `-`, which argparse reads as a flag, so the `=` form is safe. **Why deferred:** it predates the
  scale-averaging branch and only affects ids that start with `-`. **Revisit:** the next time those docs are touched, or
  before any production CIMIS re-stamp (the deploy steps here already use the `=` form).

- **MapTiler's cache name is internal.** _Deferred 2026-11-11 (step 5 spec 1, the user)._ "Clear
  my data" deletes MapTiler's tile cache by its Cache Storage name, `maptiler_sdk`
  (`src/lib/platform/web/storage.ts`), because `@maptiler/sdk` 4.2 has no public way to clear it.
  A later `@maptiler/sdk` could rename it, and the delete would then quietly stop working. The
  dashboard's own `@maptiler/sdk` `~4.2.0` dependency (for `Marker`) must stay in step with
  map-sdk's. **Revisit whenever** map-sdk moves to a new `@maptiler/sdk`: check the cache name and
  move the dashboard's dependency with it.
- **CI's Firefox has no WebGL, so the map E2E skips there.** _Deferred 2026-11-11 (step 5 spec
  1)._ The Playwright container image's Firefox can't create a WebGL context, so `e2e/map.spec.ts`
  skips on Firefox, saying why. Chromium and WebKit run it. **Revisit when** the image's Firefox
  gains WebGL, or a Firefox-only map bug appears.
- **Prewarm the weather `current/` URLs (sjvair.com).** _Deferred 2026-12-14 (weather stations layer,
  sjvair.com PR #368)._ `cache_refresh_qs` is one query string for all of `CurrentData`'s
  `cache_refresh_kwargs`, so warming `?dataset=weather` too needs `CachedEndpointMixin` to take a list
  of query-string sets, a change to every cached endpoint (the explorers included), for a cold compute
  of about 40 stations at most once per reading per 90 s. **Why deferred:** the cost of the change
  outweighs an occasional cold miss. **Revisit when** weather `current/` misses show up as slow in the
  logs, or more opt-in datasets get map layers.

## Documents & saving

- **Copying a shared dashboard with a point needs the network.** _Deferred 2026-11-04 (step 4
  spec 2, Task 13 review)._ A copy made from a share (link, file, or live link) always swaps a
  point for its region, and that lookup needs the server; offline the copy fails with the
  generic "couldn't save" message. **Revisit on** reports of people copying shared dashboards
  offline, or if a share starts carrying the region along with the point.
- **The live-link point check trusts the stored copy.** _Deferred 2026-11-04 (step 4 spec 2,
  Task 13 review)._ Before a live link goes on without "Share my exact location", the share
  checks the stored dashboard for points (`onlyIf`) and refuses while edits wait to upload. When
  nothing is waiting it assumes the server's copy equals the stored one; if another device
  uploaded a newer version with a point and this device's swap was a no-op, that version could
  be shared. Why: needs two devices, a point added on one, and a share from the other within a
  sync interval. **Revisit if** multi-device sharing is common: check the server's copy (or its
  version) instead.
- **The Share dialog reads a dashboard's points once, when it opens.** _Deferred 2026-11-04
  (step 4 spec 2, Task 13 review)._ The notice and the live-link prompt come from the points
  present at opening, so a point added in another tab before "Create link" gets no prompt and
  skips the point check, and could be shared. Why: needs a second tab editing the same
  dashboard while the dialog is open. **Revisit if** it's seen: reread the points when the
  stored document changes while the dialog is open (or always pass the check).
- **"Share my exact location" is remembered on one device.** _Deferred 2026-11-05 (step 4
  spec 2, Task 16)._ The choice lives in this device's sync record (`shareExact`), not on the
  server. Another signed-in device sees the link as not exact, so its next edit of that
  dashboard (or a held upload there) swaps the exact points the owner chose for their regions.
  Why: it errs toward privacy, and needs the owner editing one live-shared dashboard from two
  devices after choosing exact. **Revisit if** that's seen, or when the server can store the
  choice with the link.
- **Server snapshots of a live-shared dashboard aren't held for points.** _Deferred 2026-11-05
  (step 4 spec 2, Task 16)._ The snapshot kept before restoring a version, and the one kept for
  "use theirs" or "discard" when settling a hold, send the local dashboard as it is, so an exact
  point waiting to be swapped can reach the account's snapshots. Why: snapshots are the owner's
  only (like the account copy of a dashboard without a link) and never shown on the link; holding
  them would lose the safety copy. **Revisit if** snapshots ever become visible to link viewers
  (or shareable), or the server starts reading points out of them.
- **A lookup that never succeeds leaves the dashboard unsynced.** _Deferred 2026-11-05 (step 4
  spec 2, Task 16)._ On a live-shared dashboard, a point whose region can't be looked up stays
  held: retried with the toast's Retry, when the connection returns, on the next edit, and when
  the dashboard opens, but not on a timer, and a held dashboard is only shown as having changes
  waiting. Why: the lookup fails only offline or with the server down, which those retries
  cover. **Revisit on** reports of a live-shared dashboard stuck unsynced with a point.
- **The live-point guard's retry outlives its session.** _Deferred 2026-11-05 (step 4 spec
  2, final review)._ After a failed lookup, the `online` listener and the persistent Retry toast
  stay after the dashboard is closed, so the toast can show on another dashboard, and a
  reconnect runs a guard on a closed session (harmless: the version check makes it a no-op).
  Why: needs a failed lookup and then leaving the dashboard before reconnecting. **Revisit if**
  it confuses anyone: tie the listener and toast to the session and drop them when it closes.
- **"Keep mine" during a failed lookup shows a generic error.** _Deferred 2026-11-05 (step 4
  spec 2, final review)._ In a conflict on a live-shared dashboard whose point can't be looked
  up, "Keep mine" fails with the generic error, not "Can't look up your area right now." Why:
  needs a conflict and a lookup failure at once; nothing exact is shared either way. **Revisit
  on** a report of it, or when the conflict dialog's messages are next reworked.
- **Exporting with points reports no errors.** _Deferred 2026-11-05 (step 4 spec 2, final
  review)._ `exportDashboard`'s catch turns every error from the swap (a bug included) into
  "Can't look up your area" with Retry, without `report()`. Telling a lookup failure from a bug
  needs a typed lookup error from `pointSwaps`, used by its four callers (export, copy link,
  copies from shares, the live-point guard). **Revisit when** the swap code is next touched, or
  on a report of an export that always fails with the lookup message.
- **A shared exact point outside SJVAir's area reads as the viewer's location.** _Deferred
  2026-11-05 (step 4 spec 2, final review)._ A viewer of an exact share whose point is outside
  the area sees "Your location is outside the area SJVAir covers.", worded as if it were the
  viewer's own location. Why: an owner can only pick a point inside the area, so it needs an
  edited or very old document. **Revisit on** a report of it: word it for the place, not the
  viewer, when the document isn't the viewer's own.
- **Points in a newer-format dashboard's export.** _Deferred 2026-11-04 (step 4 spec 2, Task 13)._
  A read-only (newer or invalid) dashboard is exported as stored; the location-privacy swap
  finds only points in today's shape (`body.widgets[].data.layers[].place`). A future format
  that keeps an exact location elsewhere would be exported as is by this build. **Revisit on**
  any schema change that stores a coordinate in a new place (that build's own export swaps it,
  but older builds sharing the same storage won't).

- **Deleting an unreadable dashboard is local only.** _Deferred 2026-11-03 (design pass, Task 15)._
  The list's Delete for a dashboard that can't be opened removes only this browser's copy; in an
  account space, sync may download a valid server copy again (arguably a repair). **Revisit on** a
  report of a deleted unreadable dashboard coming back, or with account-side deletion of
  unreadable documents.
- **A starter journal record can outlive its copy.** _Deferred 2026-10-25 (Foundations spec 3,
  task 6)._ If the page goes away mid-hand-off after the copy was stored but before its first
  save, the next load opens the (unedited) copy, not the starter, so the starter's journal
  record (its queued edits) is never replayed; it stays until journal cleanup removes it.
  Needs the page to die in a window of a few milliseconds. **Revisit on** a report of lost
  first edits: replay a `starter` record into a version-0 copy whose `copiedFrom` is the
  starter. _Looked at in step 4 spec 6, 2026-11-10: unchanged; the hand-off is the same code,
  though Share on the starter now hands off too (through `copyStarter`), a second way to start
  it._ _Looked at in step 6 spec 1, 2026-11-23: unchanged; the hand-off now waits for the monitor
  types first, which doesn't change when the copy is stored or journalled._
- **A starter replay can take a live tab's journal record.** _Deferred 2026-10-25
  (Foundations spec 3, task 7 review)._ `replayPending` replays every other tab's `starter`
  journal record, including one from a tab that is still open (hidden mid-hand-off, or whose
  hand-off failed); both tabs then hand the same edits off, making a duplicate copy. Narrow:
  it needs a storage failure or unlucky timing in the other tab. **Revisit on** a report of
  duplicate starter copies, or with server sync. _Looked at in sync spec 2, 2026-11-02: still
  deferred._ Sync dedupes nothing extra here; an account space would sync a duplicate copy as
  two dashboards, which the person can delete or restore. _Looked at in step 4 spec 6,
  2026-11-10: unchanged; Share on the starter's hand-off adds one more way to hit it._ _Looked at in step 6 spec 1,
  2026-11-23: unchanged; the hand-off waiting for the monitor types doesn't change what a journal
  record is or who replays it._
- **Another tab's starter shows a new chosen place only after reload.** _Deferred 2026-11-10
  (step 4 spec 6, Task 4)._ The starter's chosen place is a per-space preference, read when the
  app opens (and after "Clear my data"); preferences have no change event, so a starter already
  open in another tab keeps the place it opened with until that tab reloads (its first edit's
  copy keeps that place too). **Revisit if** people notice, or when preferences gain a change
  event. _Looked at in step 6 spec 1, 2026-11-23: unchanged. The monitor types aren't a
  preference; each tab loads them from the catalog itself._
- **Link decompression has no output limit.** _Deferred 2026-10-25 (Foundations spec 3,
  Task 8 review)._ `lz-string` can't cap its output, so a hostile 64,000-character link
  fragment can expand to a very large transient string before the post-decompression size
  check (a `RangeError` is caught and shown as an invalid link). **Revisit if** memory
  spikes are reported, or if a streaming or limited decoder becomes available.

- **`droppedEdits` on the starter is never shown.** _Deferred 2026-10-25 (Foundations spec 3, final review)._ Edits that can't be carried over
  from an older format are counted on the starter session too, but only an opened dashboard's
  page tells the person. Nothing can be dropped until a format changes. **Revisit at** the
  first `schemaVersion` bump. _Looked at in step 4 spec 6, 2026-11-10: unchanged; the real
  starter doesn't change this, since nothing can be dropped yet._
- **`files.open` can hang where the input's `cancel` event is missing.** _Deferred 2026-10-25 (Foundations spec 3, final review)._ Chrome 111–112
  don't fire `cancel` on a file input, so dismissing the picker there leaves "Import…" waiting
  forever. **Revisit if** a stuck import is
  reported.
- **IndexedDB reopen isn't memoized, and any `InvalidStateError` triggers it.** _Deferred 2026-10-25 (Foundations spec 3, final review)._
  Concurrent operations that fail together each open their own connection, and an
  `InvalidStateError` from another cause also reopens. **Revisit before** the next IndexedDB version bump.
- **`DocumentSession` is large (~870 lines).** _Deferred 2026-10-25 (Foundations spec 3, final review)._ The format-upgrade and hand-off helpers
  could move out. **Revisit when** a second document kind (Collections, Release 3) needs a
  session, or sooner if it keeps growing.
- **An unreadable journal `writtenAt` never expires.** _Deferred 2026-10-25 (Foundations spec 3, final review)._ The 30-day purge skips a journal
  record whose `writtenAt` can't be read, so it stays. Records are small and rare.
  **Revisit if** journal storage grows.
- **`rememberCopy` failing after a restore's commit counts it as skipped.** _Deferred 2026-10-25 (Foundations spec 3, final review)._ The
  dashboard is restored, but the summary says skipped and its fingerprint is missing (so "You
  already have a copy" won't find it). Low impact. **Revisit with** server sync. _Looked at in
  sync spec 2, 2026-11-02: still deferred._ Sync doesn't change it; the fingerprint is
  per browser, so the miss stays local.
- **A failed `lastShownAt` write lets the reminder show again next load.** _Deferred 2026-10-25 (Foundations spec 3, final review)._ And
  `NoticeBars` keeps its own guard around reading the reminder prefs instead of sharing one.
  **Revisit if** a repeating reminder is reported.

- **Upgrading `bits-ui` past 2.19.2.** _Deferred 2026-10-25 (Foundations spec 3, Task 13)._
  `npx shadcn-svelte add popover` bumped `bits-ui` from 2.19.2 to 2.20.2, which broke
  `src/lib/components/menu/context-menu.browser.test.ts` ("openMenuFor passes its payload to
  run": the menu item detaches and the click times out). It is held at 2.19.2 (the popover works
  there). **Revisit when** upgrading `bits-ui` or on the next `shadcn-svelte add`: check that
  test first.

- **bits-ui mounts a top-level menu's focus scope twice (worked around, not reported).**
  _Noted 2026-11-22 (step 5 spec 7c, Task 1)._ In `bits-ui` 2.19.2 the root context or dropdown
  menu's `FocusScope` mounts twice as it opens, so two one-frame open focuses are queued. The
  second mount's `unmount()` also briefly sends focus back to the trigger before its frame
  (harmless today). On a busy machine the second frame could land after ArrowRight had opened a
  submenu, focus the parent menu and close the submenu: the CI flake in "the submenu by keyboard:
  Enter repeats, focus leaves an item that turns disabled". It's worked around in
  `src/lib/components/menu/open-auto-focus.ts` (the menu content wrappers do the open focus
  themselves, skipped while focus is already in an open menu); the upstream issue isn't filed.
  **Revisit when** upgrading `bits-ui`: check whether it still mounts twice, and if not drop the
  wrapper (the test "a menu's late opening frame doesn't pull focus out of its open submenu"
  must still pass).

- **Link length in Google Classroom and webmail.** _Deferred 2026-10-25 (Foundations spec 3)._
  The 8,000-character share-link cap (`MAX_LINK_URL`) is provisional: it needs a manual check
  that long links survive Google Classroom and a common webmail client, which needs real
  accounts. **Revisit before** the private preview.
- **Collections and analyses in Share, Export, and backups.** _Deferred 2026-10-25
  (Foundations spec 3)._ Only dashboards can be shared, exported, and backed up; the envelope
  is shaped so other kinds can be added without a new format. **Revisit with** Collections and
  the Analysis step (Release 3).
- **Token-auth document saves are capped at 2.5 MB.** _Deferred 2026-10-28 (Sync spec 1)._
  The larger 16 MiB cap is lifted only for signed-in session PUTs, because resticus reads the
  body before authenticating and a site-wide raise would let anonymous callers make every
  endpoint buffer 16 MiB. Token saves keep the site's 2.5 MB request size. **Revisit when**
  token-mode (standalone or Tauri) sync is built: the pre-read step would need to
  authenticate tokens too.
- **Per-account document limits are soft under concurrency.** _Deferred 2026-10-28 (Sync spec
  1)._ The limits (50 dashboards, 25 MB) use a row lock per document, so simultaneous creates
  of different ids can overshoot slightly, bounded by the 120 saves per minute limit. A save
  that doesn't grow storage is always allowed. **Revisit if** overshoot is observed or abuse
  appears; the fix is to lock per owner.
- **Server Sentry scrubbing for documents is partial.** _Deferred 2026-10-28 (Sync spec 1)._
  It drops request data and frame locals only; exception messages and log breadcrumbs are left
  as they are. No current code puts document content in exception text. **Revisit if** any
  documents code formats content into exceptions or logs, or when the Sentry IP and scrubber
  settings are reviewed.
- **sdk-js documents schemas use strict enums.** _Deferred 2026-10-28 (Sync spec 1)._
  `visibility` and the snapshot `reason` are strict, so a new server value would fail
  validation. **Revisit when** `public` visibility or a new snapshot reason ships.
- **Share, revoke, and credit load the whole document body.** _Deferred 2026-10-28 (Sync
  spec 1)._ They only need metadata. **Revisit if** dashboards get large or those endpoints
  show up in performance work.
- **Sync spec 1 review leftovers.** _Deferred 2026-10-28 (Sync spec 1)._ Test and style polish
  with no behavior impact: no test at exactly the 16 MiB request cap; a missing
  `Content-Length` gets resticus's 400 instead of `too_large`; the rate-limit counter can
  undercount by one at a key-expiry race; the limit refusal tests don't also assert no
  snapshot or change rows; a few lines over 100 characters and import-order nits; the CSRF
  test's token setup could be simpler; no export test with non-ASCII bodies or many
  documents. **Revisit when** the files are next touched.
- **Oversized sync queues aren't uploaded in batches.** _Deferred 2026-11-02 (Sync spec 2,
  Task 6; call 7 of the plan)._ A queue whose changes pass `MAX_SAVE_CHANGES_CHARS` (1.5 M
  characters) is sent as one `replaceDocument` from the server's copy to the local one, so
  other devices with unsaved edits to it get a prompt instead of a silent merge. True batching
  needs the body after each batch, which the local log can't rebuild once server entries are
  interleaved. **Revisit if** people report prompts after long offline sessions.
- **A lost save answer is recognized only within one upload.** _Deferred 2026-11-02 (Sync spec
  2, Task 6)._ The record keeps one `inFlight` batch, and a retry overwrites it with its own
  before sending; the earlier batch is kept in memory for that retry's stale-base check. If the
  page closes during that retry and its answer is lost too, the server's copy of the first batch
  later looks like another device's edit: a conflict prompt, with nothing lost. **Revisit if**
  spurious conflict prompts are reported after flaky connections; the fix is a list of
  unanswered batches in the record.
- **Journal records of a moved document aren't carried over.** _Deferred 2026-11-02 (Sync spec
  2, Task 6)._ `finishMoves` carries the old id's log entries to the copy, but a tab still on
  the old id that journals edits on `pagehide` after the old document is removed leaves a
  record nothing replays. It needs a tab to miss the `moved` message and close within moments.
  **Revisit with** Task 8's moved-document handling, or on a report of lost edits after an id
  collision. (Task 8 made an open page flush its edits and follow the `moved` message; journal
  records written after that are still not carried over.)
- **"Keep mine" after a server log gap can't undo their widget deletes.** _Deferred 2026-11-02
  (Sync spec 2, Task 8)._ When the server's log no longer reaches the local base, their changes
  are unknown, so "Keep mine" replays mine over the server's version without first re-adding
  widgets they deleted; my edits to those widgets are dropped (the server keeps a snapshot of
  their version, and the local log keeps mine). Fixing it means sending the local document
  whole. **Revisit if** a log-gap conflict is reported (it needs 500 server versions while a
  device is offline).
- **A lost answer to "Keep mine" or "Restore" saves again on the next try.** _Deferred
  2026-11-02 (Sync spec 2, Task 8)._ The choice's save isn't recorded as `inFlight`, so if its
  answer is lost the hold stays and choosing again saves mine a second time on top of the first
  (an extra `conflict` snapshot; nothing lost). **Revisit if** duplicate snapshots show up in
  "Restore an earlier version". _Looked at in sync spec 4, still deferred:_ the list now shows
  any duplicate snapshot, which is the trigger to watch.
- **Another tab showing a purged dashboard that was discarded keeps its session.** _Deferred
  2026-11-02 (Sync spec 2, Task 8; the list part was fixed in the final review: every tab's
  list now refreshes on `sync`)._ "Discard" removes it here and posts `sync`, as the quiet
  purge does; a tab that has it open keeps showing it until it navigates, and its later edits
  store a new local copy. **Revisit if** a discarded dashboard is reported coming back.
- **One `BroadcastChannel` is left open per remount.** _Deferred 2026-11-02 (sync spec 2,
  Task 14)._ `TabChannel` has no `close()`, so each remount (an account switch) leaves the old
  app's channel open until the page goes away. They hold no document data of their own,
  though old subscribers may stay referenced; a handful is harmless.
  **Revisit if** tabs that switch accounts many times misbehave, or when the channel gains
  other resources to release.
- **The E2E documents mock's wire shapes aren't checked against the SDK's response schemas.**
  _Deferred 2026-11-02 (sync spec 2, Task 14)._ The mock server in the E2E tests answers with
  hand-written JSON, and the SDK doesn't export its response schemas, so a drift between the
  two would show only against the real stack (`npm run test:sync-stack`). **Revisit if** the SDK
  exports its schemas, or a mock drift bug recurs.
- **Rare two-write gaps when a dashboard moves to a new id.** _Deferred 2026-11-02 (Sync spec
  2, Tasks 6 and 8; triaged in the final review)._ (1) "Keep as a new dashboard" removes the
  old id right after posting `moved`; a tab flushing its last edits to the old id in that
  instant loses them (a few seconds of edits, in a rare race). (2) `finishMoveLocked` commits
  the carried-over edits and then records `through` in a second write; a storage failure
  between them carries the same edits over again (a duplicate change, such as a widget added
  twice). (3) `moveLocked` stores the copy and then the `moved` hold in a second write; a crash
  between them makes a second copy on the next try. Each needs a storage failure or a tab
  closing within moments; closing them needs the document, its log, and its sync record in
  one transaction. (4) To upload a moved copy at once, `moveLocked` posts a `committed`
  message; the app also reads that as the tab's first edit and asks the browser to protect
  storage (Firefox can show a prompt nobody asked for), and the worker retries every refused
  save. No data is lost; a direct upload request from the worker would avoid both (found in
  the final fix wave's re-review). **Revisit if** lost edits, duplicate widgets, or duplicate
  copies are reported after an id collision or "Keep as a new dashboard", or anyone sees an
  unexpected storage prompt.
- **Holds on dashboards that aren't open are never asked about.** _Deferred 2026-11-02 (Sync
  spec 2; found in the final review)._ The conflict, deleted-elsewhere, and purged dialogs
  open only for the dashboard on screen, so a hold on a dashboard in Recently deleted or one
  never opened in this tab is never prompted, and it counts as unsynced when signing out
  ("Finish saving" can't settle it). Related gaps in the dialogs: a server change while a
  choice is saved (a stale base) merges or holds again with no sign the dialog's choice
  didn't apply; "Keep as a new dashboard" is navigated twice (the dialog and the page's
  `moved` handler, harmless); and settling a purge clears other tabs' journal records for the
  old id. **Revisit with** spec 3's dashboards-list work, or if people report sign-out asking
  about dashboards they can't find. _Looked at in sync spec 4, still deferred:_ a held
  dashboard in Recently deleted answers "Delete now" with `deleted_not_saved`.
- **Sync worker edge cases.** _Deferred 2026-11-02 (Sync spec 2, Tasks 6 and 7)._ A local
  copy in a newer format (saved by a newer build in this browser) can show as synced in the
  Saved popover, since its log can't be read here; a tab that becomes visible polls at once
  only if it gets the poll lock (otherwise the poller's next minute); the worker can run two
  sweeps at start when the poll lock is granted during the first poll; `#refresh` rescans
  every stored document after each commit (fine at the 50-dashboard limit); and an oversized
  queue's single `replaceDocument` carries both bodies, so a large dashboard can pass the
  server's 2 MB limit and be held as too large. **Revisit if** the dashboard limit grows, a
  newer build is deployed alongside an older one, or a too-large hold is reported for a
  dashboard under 1 MB.
- **Test-suite cleanups from sync spec 2.** _Deferred 2026-11-02 (Sync spec 2, Tasks 1–13)._
  Test-only nits, none a gap in what's checked: an `overlap.test.ts` comment says both
  `setLayout`s move `a` (the first case shares only `b`); the storage contract's `record()`
  helper fixes `serverVersion` at 4; the web locks' fallback (no `navigator.locks`) is covered
  only through the memory platform's contract run of the same queue; the fake server's request
  label for a list is `list <cursor>`, it models daily snapshots and their expiry (added in sync spec 4) but not the snapshot cap, and
  `SYNC_STACK=1` lifts the network guard for the whole run; a `merge.test.ts` upgrade test
  mutates the global migrations (pass a chain to `fromRemote`); a `refuseNext` test in
  resolve hits `changes`, not `keepSnapshot`; `watchSpace` uses `new Date()`, not an injectable
  clock; the notice-bars test sleeps a fixed 100 ms; the E2E move test pins exact overlapping
  rects; the E2E sign-out test's request snapshot could race a late shutdown request; and the
  E2E helpers' `fromWireChanges` uses an `as never` escape, shadows `answer`, and `newDevice`
  copies only some context options. **Revisit when** a test in that area is next touched or
  turns flaky.
- **Code tidy-ups from sync spec 2.** _Deferred 2026-11-02 (Sync spec 2, Tasks 3–11)._
  Cosmetic only: `createQueueLocks` lives in `web/locks.ts` though the memory platform uses it
  (move to `platform/locks.ts`); a nested `if` in `overlap.ts` could be one condition; the
  upload's `confirmed` flag comment says "lost answer only" but it's set after any merge;
  `hold` (pull.ts) and `setHold` (upload.ts) are duplicates; `worker.svelte.ts` (about 420
  lines) and `app.svelte.ts` (about 390) could be split; `#onMessage` checks `SYNC_TAB`
  redundantly; and `beginSignOut` checks for the anonymous space twice. **Revisit when** that
  code is next changed.
- **Code tidy-ups from sync spec 4.** _Deferred 2026-11-03 (sync spec 4, task reviews)._ (5) After a
  restore's keep pulls in another device's change (stale base), the restore's `from` is built from
  the open session's document, which may lag the merged storage for a moment; undoing that restore
  could then drop the other device's merged-in edit, which stays recoverable from the conflict
  snapshot just kept. Rare. (6) Test gaps: the keep's `not_found` refusal (shares the `gone`
  branch); restoring with the keep skipped (anonymous or never uploaded); the "newer" message
  reaching the dialog; flush-before-load order; "Delete now" pulling in a real concurrent restore
  (the test uses a synthetic `not_deleted`); the two-tab "switches away" half of the account-gone
  flow (pinned by `space-switch` closing the old app first, not by a test). _Items (1)-(3) (error
  wording, the loading line and focus, and the "Delete now" wording) were done in the design pass,
  part 2; item (4), the initial bundle over budget, was done in step 4 spec 1._ **Revisit** (5) if
  an undo after a restore is reported to lose an edit, and (6) when next touching those files.
- **"Delete now" isn't queued offline in an account space.** _Deferred 2026-11-02 (sync spec 4
  plan, call 4)._ A permanent delete is destructive and rare, so offline it says it couldn't
  reach the account and leaves the dashboard in Recently deleted, rather than holding a pending
  purge that could fire later against a copy restored on another device. **Revisit if** people
  report needing to empty Recently deleted while offline.
- **Restoring an earlier version needs the account reachable in an account space.** _Deferred
  2026-11-02 (sync spec 4 plan, call 1)._ The restore first keeps the replaced version as a
  server snapshot, so it can be undone after a reload; offline (or refused) nothing is restored,
  even for the local kept original. A queued keep would need a new hold kind. **Revisit if**
  people report restoring while offline.
- **Unsynced edits in the browser where an account is deleted are lost with it.** _Deferred
  2026-11-02 (sync spec 4 plan, call 6)._ The dashboard removes the deleted account's space at
  once, and "Download my documents" on sjvair.com's delete page has only the server's copies, so
  edits that never reached the server go too. The person chose to delete the account. **Revisit
  if** anyone reports it; the fix is a dashboard-side "download a backup first" step before the
  account menu's link to the account page.

## Map & selection

- **An off-screen Map's title reads "Map" until its code loads.** _Deferred 2026-11-23 (step 6
  spec 1, Task 6)._ A Map's code now loads only once its frame is within 200 px of the screen,
  takes focus, or is fullscreen. Until then its title bar reads the type label "Map": it still
  names the widget, and it gets its full title ("PM2.5 map · Fresno County") once it loads. Why: the
  generated title is worked out in the Map's lazy module (`map-title.svelte.ts`), and moving it out
  would split the title from the module. **Revisit when** people using screen readers report it,
  or when a Map title change touches `map-title.svelte.ts` anyway.

- **Every measurement (raw) for ticked monitor types.** _Deferred 2026-11-21 (step 5 spec 7a, Task
  5)._ A ticked-type monitor set is fetched through the bulk monitor summaries, which have no raw
  entries, and fetching raw one by one for dozens of monitors is heavy. So the dataset rules count
  it as its own place kind, `monitor-types`: like regions for air quality, no raw, and a raw-only
  air-quality entry type offers nothing. Searched monitors alone still offer raw. **Revisit when**
  someone asks for raw across ticked types, or the server offers bulk raw entries.

- **Outlined regions read "No data" in a Map's feature list.** _Deferred 2026-11-22 (step 5 spec
  7a, Task 8)._ A Map with no pollutant and a region fill draws the region type's outlines,
  uncoloured, with no legend section: a null source scale under `regionsPlugin`'s
  `noFigure: "outline"`. map-sdk's feature list then reads each region as "<name>, No data" (its
  no-figure wording), though outlines alone mean no figure was asked for. @sjvair/map-sdk
  `0.1.0-beta.22` has no outline-only mode without that wording, and the dashboard doesn't change
  map-sdk. **Revisit when** map-sdk offers an outline-only (no-wording) mode for regions (raised
  with the coordinator).

- **A point in Where: the Map's schools layer keeps the region it found when the pollutant
  changes.** _Deferred 2026-11-22 (step 5 spec 7c, Task 4)._ A point's schools and child care load
  for the region `placeRegion` gives, looked up for the Map's pollutant. The layer is looked up
  again only when the Where or the layer's presence changes, so a pollutant change keeps the
  region found before. Why: points rarely change region by pollutant, and refetching sites on
  every pollutant change costs a lookup for nothing. **Revisit if** a point's schools are reported
  wrong after a pollutant change.

- **The Map's schools and child care sites are kept for the session.** _Deferred 2026-11-22
  (step 5 spec 7c; since 2026-11-25 there is no valley-wide list: a Map with no Where loads no
  sites)._ Sites are fetched once per session per region, shared across Maps and kept in memory,
  with no expiry and no size bound. Why: sites rarely change, the server caches its answers for 24
  hours, and refetching them per Map costs a request for nothing. **Revisit if** long-open tabs
  show stale sites, or memory grows with many regions visited.

- **Comparing mixed kinds of place in one widget.** _Deferred 2026-11-04 (step 4 spec 2);
  rewritten 2026-11-22 (step 5 spec 7a)._ Monitors and areas now combine: a Chart or Table's areas
  filter, its monitors (ticked types or searched) are listed. Schools and points stay single and are
  offered only for the Map and the single-place types, so what is left is a school or point beside
  other places in one widget. Why: a school or point has no data of its own (it stands for the
  areas it sits in), so there is nothing to draw beside other lines. **Revisit if** users ask, or
  when Release 3 analysis needs it.
- **Per-monitor pollutant coverage in the Monitors search.** _Deferred 2026-11-04 (step 4 spec
  2); reworded 2026-11-22 (step 5 spec 7a)._ The Monitors search in the Air quality section offers
  monitors by type (`monitors/meta/` `monitors[<type>].entries`), so a site whose type takes the
  pollutant but that doesn't measure it (an AirNow site without ozone) can still be picked and then
  shows "No data". Ticked types behave the same way. With several pollutants ticked on Current
  conditions (step 5 spec 7b, 2026-11-22), the Monitors search and its rows judge only the first
  ticked pollutant (`AirQualitySection.svelte` `purpose`/`monitorRows`): a monitor lacking it is
  greyed out though the card would read it for another pollutant. **Revisit when** the server
  exposes per-monitor entry types, or a monitor type measures a later pollutant but not the first.
- **Location type and region filters in the place picker.** _Deferred 2026-11-04 (step 4 spec
  2)._ One search box covers the brief; `searchLocations`' `type` and `region` options stay
  unused. **Revisit if** school searches return too many unrelated rows.
- **Recent places don't follow the account across devices.** _Deferred 2026-11-04 (step 4 spec
  2)._ They're kept per space in this browser's preferences, never sent to the server or saved
  in documents. **Revisit if** people ask for them on another device.

- **Per-type counts in Browse's "Inside" list.** _Deferred 2026-11-04 (step 4 spec 2)._ The
  list of child types under a region ("Inside Tulare County") shows names only; counts would
  need one `regionsIn` fetch per child type. **Revisit when** people need the counts, or the
  server adds counts within a parent.

- **A picked region whose type has no metadata label is dropped on Done.** _Deferred
  2026-11-05 (step 4 spec 2, final review)._ The picker names a picked region with its type's
  label from `regions/meta/`; a region whose type has none resolves as gone, so it isn't picked
  again and Done saves the widget without it. Why: every region type the server serves has a
  label today, and a gone place is already handled (see `ARCHITECTURE.md`). **Revisit if** the
  server adds a region type without a label, or a saved region vanishes after "Change place".

- **Browse's list state and paging semantics.** _Deferred 2026-11-05 (step 4 spec 2, final
  review)._ Back returns to a list with its filter cleared and only the first page shown; the
  paged grid (50 rows drawn of, say, ~1,160 ZIP codes) has no `aria-rowcount` or
  `aria-setsize`, so a screen reader hears the rows drawn, not the total (the count is
  announced once in the status); and Browse's "Loading…" isn't announced (the count is, when
  the list settles). Why: minor next to the rest of the picker; each is a small change. **Revisit
  on** a screen-reader or usability report about Browse, or with the accessibility audit.

- **Every county on multi-county place search rows.** _Deferred 2026-11-04 (sjvair.com
  [#308](https://github.com/SJVAir/sjvair.com/pull/308), the user: "option 2 might be the better
  way to go in the long run")._ `regions/places/search/` rows carry one `county`: the county
  holding the region's point-on-surface. A region that crosses county lines shows only that one.
  Locally, with a 1%-of-area threshold, that's 20 of 200 school districts, 21 of 237 ZIP codes,
  5 of 56 urban areas, and the Valley air district (8 counties). Cities, CDPs and AB 617
  communities sit in one county. Fine for telling same-named results apart; misleading if the
  picker shows it as the place's county. **Revisit when** the picker labels places with their
  county, or users read the one county as the whole story: serve `counties: [...]` using the
  region list's `also_in` 1%-of-area rule (measure search time first; the per-row area math is
  the cost).

- **The Census Bureau's short name for census tracts.** _Deferred 2026-11-05 (sjvair.com region
  display names, the user)._ A tract's display name is its full code, "Census Tract
  06019000100", from the `regions/meta/` `name_template` "Census Tract {name}". The Bureau's
  own form, "Census Tract 1, Fresno County", is friendlier, but a pattern around `{name}` can't
  produce it, and the short number alone is ambiguous: 274 short tract numbers repeat across the
  eight counties locally. The server already has the parts (each tract's `metadata` holds
  `namelsad` and `countyfp`). **Revisit when** tracts show up in resident-facing views (picker
  results, starter dashboards) or users ask what a tract code means: the server would then
  send a computed name for each tract.
  **Partly answered 2026-12-15 (HPI design, the user):** HPI's views are the first resident-facing
  tract views, so the trigger fired. The user chose a friendly name ("Census Tract 1, Fresno
  County") in HPI's responses only; the general `name_template` stays. **Revisit when** tracts
  appear in other resident-facing views (picker results, starter dashboards).
  **Kept 2026-12-15 (HPI spec 3's final review, the user):** a shared Neighborhood profile's share
  notice now names its tract this way ("Your location is shared as Census Tract 06019000602, not
  your exact position."), since sharing names any swapped region by its regions name. The user
  chose to keep it. **Revisit when** tracts appear in other resident-facing views (picker results,
  starter dashboards), users ask what the code in the notice means, or the server sends a computed
  friendly name for each tract region.

- **Region GeoJSON lookups beyond about 10 requests.** _Deferred 2026-11-04 (step 3 spec 4,
  the user)._ `getRegionsGeoJSON` (and the by-code lookups) send one request per 100 codes,
  concurrently; all 2020 tracts (~980) is about 10. A whole area doesn't need codes at all
  (`within` is one request). **Revisit when** a map regularly needs more than about 10
  requests, or the server slows under them: a POST lookup with codes in the body, or a higher
  cap for simplified shapes.

- **Saving land-use regions by code.** _Deferred 2026-10-22 (sjvair.com metadata plan,
  decided by the user)._ Land-use codes include the state dataset's `OBJECTID`, which a
  refresh can renumber, so they are excluded from code lookup and the permanence promise;
  the dashboard can't save a land-use region as a reference. **Revisit when** someone needs
  land-use areas in a saved widget or rule; the server first needs a stable code built from
  fields that survive a refresh.
- **Greying out places with no data in the place picker.** _Deferred 2026-10-22
  (sjvair.com metadata plan, coverage endpoint)._ Coverage has no bulk mode in Release 1
  (only per dataset and per single place), so the picker can't know which places lack
  data. A place without data shows a "no data for this range" state once chosen.
  **Revisit when** users struggle to find places with data; it would need a bulk coverage
  mode, probably backed by a precomputed table on the server.
- **Drawn-shape map selection (box/lasso/radius).** _Sequenced later 2026-09-23 (IDEA.md
  Q2)._ This comes after feature and region picking. It will be an opt-in `terra-draw`
  plugin in `map-sdk`. **Revisit when** feature and region selection have shipped.
- **Globe-projection zoom precision.** _Noted 2026-09-16._ Large counties are under-zoomed
  in the globe projection. **Revisit when** building the Map widget on `map-sdk`. _Noted
  2026-11-11 (step 5 spec 1): the Map widget uses the Mercator projection (no globe, no space
  backdrop), since a widget is a small flat view, so it doesn't hit this. It still applies to
  maps on the globe (monitor-map)._
- **Saving the Map widget's camera.** _Deferred 2026-11-11 (step 5 spec 1)._ Not saved, by
  design: a map always fits its places when it opens, so a document never holds coordinates the
  person didn't choose, and a shared map opens on its places. Panning and zooming last only for
  the moment. **Revisit if** people ask to keep a view they framed by hand.
- **Pollutants beyond the monitor map's `available_pollutants` on the Map widget.** _Deferred
  2026-11-11 (step 5 spec 1)._ The map takes only the monitors meta's `available_pollutants`
  (today PM2.5 and ozone). CO and other ppm-scale pollutants would read wrong, because map-sdk
  cuts readings to whole numbers (map-sdk's `DEFERRED.md` → "Milestone 2 review leftovers"), and the server
  doesn't list them. **Revisit when** map-sdk shows readings at the metadata's precision (map-sdk
  change 8 in the spec), or the server lists more pollutants.
- **Comparing two datasets** (two time windows side by side, each lined up). _Deferred
  2026-11-11 (step 5 spec 1, as "Year-over-year change on the map"); updated 2026-11-16 (step 5
  spec 5); reworded 2026-11-18 (step 5 spec 6a, the user's two-dataset idea); kept deferred 2026-11-22._ Under the
  "Datasets line up" rule a widget holds one dataset: one range at one resolution. Comparing two
  windows (this year against last, before and after a change) is two datasets, each following
  the rule, shown together, for example a change map on a diverging scale or two series on one
  chart. This includes the Pesticides Explorer's compare (its change map between two years).
  Why: it needs its own design (how two datasets are chosen, stored and drawn), and spec 6a
  only set the rule. Step 5 spec 6b didn't take it up. After 6b (2026-11-20), the user chose to look at it again after spec 7. When spec 7 was done (7c, #66), the user kept it deferred (2026-11-22). **Revisit when** an agency or researcher asks for trends, or at Release 2 planning.
- **An hourly or finer Map.** _Deferred 2026-11-18 (step 5 spec 6a)._ The Map steps by day,
  month or year (`MAP_LEVELS`). Why: an hour's figures over the valley need their own snapshot
  and many more stops (a week is 168), and nobody has asked. **Revisit when** someone asks to
  step a map by hour.
- **Smoke, fire and spray notices at Monthly or coarser** (for example days with smoke per
  month). _Deferred 2026-11-18 (step 5 spec 6a)._ They offer Daily only (`layerOffers` in
  `src/lib/data/dataset-rules.ts`, through `offeredLevels`), so a Monthly or Yearly Map, Chart or
  Table doesn't offer them. Why: the server has no monthly form of them, and the
  dashboard doesn't compute one. **Revisit when** someone asks for them in monthly data.
- **A trailing range cut at Yearly stops rolling.** _Deferred 2026-11-18 (step 5 spec 6a, Task
  8)._ When a range too long for the Map (over 366 stops) becomes a Map, it is cut to its last
  366 stops. At Daily and Monthly a trailing range stays trailing, so it keeps rolling; at
  Yearly it becomes a fixed custom range (`mapRange` in `src/lib/get-data/map.ts`), because
  trailing ranges have no `year` unit. Why: it almost never happens (at Yearly the cut needs a
  range over 366 years), and a `year` unit changes the stored range shape. **Revisit when**
  trailing ranges gain a `year` unit, or someone reports a Yearly Map that stopped rolling.
- **A township detail endpoint** (top chemicals per township). _Deferred 2026-11-16 (step 5 spec
  5)._ The township card shows the period's three figures and the section count, but no top
  chemicals, since only sections have a detail endpoint (`sections/<id>/`). Why: it needs a new
  server endpoint and SDK function, and the section card already names a section's chemicals.
  **Revisit when** someone asks for a township's chemicals.
- **The section card ranks top chemicals by pounds, not the shown figure.** _Deferred 2026-11-17
  (step 5 spec 5b, Task 8 review)._ `sections/<id>/` `top_chemicals` carry `lbs` only (also in
  sdk `5.0.0-beta.14`). **Revisit when** the server gives per-chemical acres and applications.
- **The Map widget's 25-place cap.** _Deferred 2026-11-11 (step 5 spec 1, the user)._ A map
  holds at most 25 places (`accepts.maxPlaces`). Picking more than 25 by hand is rare, but every
  ZIP code in Fresno County (about 60) would go over it. (The document-wide `SELECTION_MAX` was
  removed in spec 7a, 2026-11-22; Chart and Table have no cap, and the Map's is the only one left.)
  **Revisit when** drawn shapes (method C) or a "select all in this region" option
  arrive: raise the cap then.
- **`land_use` / `mtrs` region browsing ("progressive unlock").** _Deferred 2026-09-17
  (multi-region selector spec)._ These tables have roughly 66k and 28k rows. Browsing them
  only after narrowing to a small parent area needs its own design. **Revisit when**
  pesticide analyses need parcel-level selection in the place picker (for example, a Chart of
  several sections). _Step 5 spec 6b (2026-11-20, the user's option B) dropped itself as the
  trigger: a pinned section card charts that one section without browsing._
- **Readable names for MTRS sections.** _Deferred 2026-11-17 (the user, while planning step 5
  spec 6)._ A section's name is its PLSS code (for example `MDM-T14S-R20E-07`). The Map's section
  card shows it, and so does the Chart that a pinned section card opens (step 5 spec 6b,
  2026-11-20; its title is the code). The user accepted the codes for now,
  since the Pesticides Explorer shows sections the same way. A readable name would come from the
  server, never be built in the dashboard. **Revisit when** people find the codes confusing (for
  example in the private preview), or the explorer gets readable section names.
- **Show a township in a chart.** _Deferred 2026-11-20 (step 5 spec 6b)._ The township card has
  no "Show in a chart" button, since townships aren't a chartable region type (only a pinned
  section card has one). Why: charting a township's use needs the server to offer townships as a
  region type, which is outside the Map spec. **Revisit when** someone asks to chart a
  township's use.
- **Show in a chart from a minimized Map.** _Deferred 2026-11-20 (step 5 spec 6b)._ A minimized
  Map offers no "Show in a chart" or "Show in a table" (the spec had them in its taskbar menu).
  Why: a minimized Map isn't mounted, so nothing is drawn and no marks are known; the items
  list only while a mark would be sent. **Revisit when** someone asks, or when the Map's drawn
  set is computed outside the tile.
- **"Show in" stays busy while its request never settles.** _Deferred 2026-11-20 (step 5 spec
  6b)._ One "Show in" runs at a time (a second click is ignored until the first finishes or
  fails). A request that never answers, neither failing nor succeeding, leaves the items doing
  nothing until the page reloads. Why: it's close to unreachable. "Show in" waits on the dataset
  catalog and the Map's pollutant list, which are fetched once and shared, and the Map starts
  both when it opens, so they have nearly always answered before a mark can be sent; if one is
  still pending, the Map is waiting on that same request. The Data Portal's code fails rather
  than hangs when the network drops (the reload notice covers it), and the navigation is local.
  A failure already frees the items and says so. The data layer has no time limits anywhere, so
  one just for "Show in" would be a one-off rule. **Revisit when** anyone sees "Show in" do
  nothing, or the data requests get a shared time limit.
- **The Data Portal's Back to the previous page doesn't restore its Discard guard if refused.**
  _Deferred 2026-11-20 (step 5 spec 6b)._ Add, Save and Cancel put the "Discard changes?"
  guard back when their navigation doesn't happen; Back to the previous history entry
  (`history.back()` in `GetData.svelte`'s `goBack`) can't, since a history move can't be
  awaited. Why: nothing can refuse it today; the Data Portal's own guard is the only navigation
  blocker in the app, and it lets the page's own exits through. **Revisit when** a second
  `blockNavigation` is added anywhere, or a route gets a `beforeLoad` that can refuse.
- **`protected` / `custom` / `school_district` region data.** _Deferred 2026-09-17; re-checked
  2026-09-28 and 2026-10-13._ The `place` region type was **removed** from the server (migrations
  0009/0010); name lookup now tries city, then CDP, then urban area. New types exist: `air_district`
  and `ab617`. `school_district` has an import command (`import_school_districts`), and there is a
  new **`Location`** model for schools and child care (`import_schools`). Plans rely on
  **`school_district`** (school region alerts, the picker) and on the **3 `custom` forecast zones**
  (Tulare, Kern, Sequoia); the other 6 forecast zones, including Fresno, are county regions, so a
  zone lookup goes through the forecasts data or a metadata zone list, not `type=custom`.
  **Production checked 2026-10-14** (public API): 201 school districts and the schools are loaded,
  but there are **0 `custom` regions**, so the 3 forecast zones are missing and production has no
  forecasts for them (tracked as a separate fix in `TODO.md`). Nothing planned uses `protected`.
  **Revisit when** the step 3 metadata plan and the Release 2 alerts plan start, to confirm the
  zones were imported.
- **sjvair.com: a bulk summary request with two errors reports only the date error.** _Deferred
  2026-11-15 (sjvair.com #334, sjvair-com-8a)._ A request with neither `region` nor `type` and a
  bad date span gets only the date error, because `BulkSummaryDateRangeForm.clean` raises instead
  of calling `add_error` (the monitor bulk form shares it). It's a 400 either way. **Revisit
  when** the bulk date form is next touched, or if a client needs every error at once.
- **sjvair.com: old-vintage census tracts still get summaries.** _Deferred 2026-11-15 (the
  user; found while scoping spec 4's whole-type region summaries, sjvair-com-8a)._ Tracts whose
  boundary isn't `TRACT_VINTAGE` ('2020', `camp/apps/regions/querysets.py`) are "kept for
  CalEnviroScreen 4, never shown", but the region summary tasks still compute their rows (locally
  380 tracts have daily rows, 300 of them current). That's wasted work. The region list
  (`/regions/?type=tract`, all 1,161 tracts) stays as it is (the user, 2026-11-15), since the old
  tracts may serve CES4 lookups. Nothing shown uses the old rows: the whole-type scope and
  `/regions/geojson/` use `current_vintage()`. **Revisit with** the next sjvair.com change to the
  region summary tasks, or if summary task time becomes a problem.
- **"All counties" aggregate view.** _Deferred 2026-09-15._ The server doesn't support it,
  and we chose not to approximate it on the client. **Revisit when** the server gains a
  valley-wide region, or a custom region is defined for it.

- **One figure per place for a whole range ("where was it worst over the period").**
  _Deferred 2026-11-15 (step 5 spec 4)._ The Map shows one day at a time (the stepper), not a
  figure for the whole range. Why: a year of daily rows for a whole region type is too much to
  load, and the right shape is a server-side figure per region per range. **Revisit when**
  someone asks for it, or the server offers that figure.

- **A Map draws no smoke or fire, and says nothing, without catalog labels.** _Found 2026-11-12
  (step 5 spec 2)._ If the dataset catalog lacks `hms-smoke` or `hms-fire`, that layer isn't drawn
  (layer labels come from metadata, the source of truth). The real catalog has both. Since step 5
  spec 3 the toolbar's Fire & Smoke row uses map-sdk's own message, so only the layer labels need
  the catalog. **Revisit if** the server's catalog drops either.

- **Collocation sites on the Map.** _Deferred 2026-11-13 (step 5 spec 3, my call)._ The dashboard
  loads none, so the toolbar leaves `monitorsOptions`' Collocation Sites row out
  (`collocation: false`). **Revisit if** someone asks for them, or with a later Map data-set spec.

- **Other widgets adopting viewer changes.** _Deferred 2026-11-13 (step 5 spec 3)._ The mechanism
  is general (`src/lib/widgets/shared/tile-options.svelte.ts`), but no other widget has an
  in-tile switch for it yet; the calendars' day selection and the Map's marks are the only in-tile
  edits, and marks stay owner-only. **Revisit with** the next widget that gets an in-tile switch
  (a chart's series toggle, say).

- **The narrow options panel makes the Map's note banner inert.** _Found 2026-11-13 (step 5 spec
  3)._ map-sdk inerts its overlays while the options panel covers a narrow map, so the note's
  Retry button and status drop out of reach until the panel closes. **Revisit with** the next
  accessibility pass on the map, or if the panel stops inerting the overlays.

- **Step 5 spec 3 review leftovers.** _Deferred 2026-11-13 (step 5 spec 3, per-task and final
  reviews)._ Small things the reviews let stay:
  - **Code:** `activeFilters`' unused `offer` parameter; the unique refine and the bare `max(32)`
    on `hiddenTypes` duplicate `marks`' pattern; `routeOneOutline`'s non-null assertion. **Fix
    with** the next change to each.
  - **Test gaps:** no browser test for the "options" reason of the hidden-marks note; the E2E
    `expectStill` passes on its first sample. **Add with** the next change to each.
  - **From the final review** (2026-11-13), one line each; **add or fix with** the next change to
    each:
    - The test-only `TILE_OPTIONS_PROBE_KEY` lookup in `DashboardGrid`, and its
      `as TileOptionsContext` cast.
    - The icon tokens' contrast is checked only against `--background`, not the menu surfaces or
      the hovered `--accent`.
    - `MonitorTypeInfo.unflagged` is optional, so a stub that omits it reads as false.
    - `MapData`'s `unlisted` and `smokeAndFire` derive from the whole input, and `monitorsQuery`
      and `hmsQuery` are public.
    - The old unused `eslint-disable` warning in `sonner.svelte`.
    - The options schema test sits under the wrong `describe`, and `toOptions` builds an untyped
      `Record`.
    - The equal/read-only tile-options test has no real read-only session, and `SharedPage`'s doc
      comment sits above the `token` derived.
    - The newer/invalid grid test asserts only the frame's absence, and the deep-link source is a
      nested ternary.
    - The hidden Monitors group's defaults are still merged, and no test covers `drawn`
      undefined.
    - A toolbar change whose next options fail validation is skipped silently.
    - No test for `drawable` `[]`.
    - The E2E `waitForTimeout(1500)`, the `fake.signedInAs` reach-in, and the `liveLinkTo` cast.

- **Step 5 spec 4 review leftovers.** _Deferred 2026-11-15 (step 5 spec 4, per-task and final
  reviews)._ Small things the reviews let stay, each with its revisit trigger:
  - **`remPx` is read once** (`MapWidget.svelte`): a font-size change mid-visit leaves the 48rem
    toolbar breakpoint stale until the tile remounts. **Revisit if** someone reports it, or when
    the toolbar's breakpoint becomes a shared helper.
  - **Smoke and fire on a day poll only while that day's monitor figures aren't final** (the
    ruling recorded in `ARCHITECTURE.md`): HMS has no `is_final`, so a late plume for a settled
    day isn't picked up. **Revisit if** the server gives HMS a final flag, or late plumes are
    reported.
  - **Message key prefixes `getdata_` and `get_data_` are mixed** (the catalog already held
    both, e.g. `getdata_preset_*`). **Revisit with** a catalog-wide key tidy.
  - **The per-row figure logic is repeated** in `snapshot/regions.ts` and `snapshot/monitors.ts`
    (two copies of about 10 lines). Spec 5a didn't extract `figureOfRow`: pesticide use is read
    from `sections/` and `townships/` responses, not from summary rows, so no third copy exists.
    **Revisit when** a third summary-row snapshot appears.
  - **City and school district fills load unsimplified whole-type GeoJSON** (measured at most
    0.79 MB gzip, fetched once per page). **Revisit when** the regions meta gains a per-type
    `simplify` flag (already deferred), or a type's payload grows past about 1 MB gzip.
  - **Switching the pollutant on a day stop drops the monitors** for a moment, until the
    figure-label lookup (memoized metadata) settles. **Revisit if** it shows in testing, or when
    label lookups move into `MapData` (every layer pollutant's label looked up up front).
  - **On a past day, a monitor that has left the current monitors list isn't drawn**, and its
    mark is counted as "outside the places" rather than "no figure for this day": a day's
    figures are joined to the current list (`toDayFeatures`, `marks.ts`). Rare. Step 5 spec 6b
    doesn't change it (an undrawn mark isn't sent to a chart). **Revisit when** someone reports
    it, or when the Map reads a past day's monitors from that day's own list.
  - **A step can still fold into an unrelated edit** made within the 1 s `StepRun` window
    (`step-run.ts`): the run closes on time and on a drag's end, not on another kind of change.
    Rare (a person editing something else within a second of stepping). **Revisit if** someone
    reports a lost undo boundary, or when another control joins the undo runs.
  - **`fillRegionType` casts** (`as RegionSummaryBulkType`) where a type predicate on
    `fillableTypes` would do. Cosmetic; behaviour is covered by tests. **Revisit when** the
    function is next touched, or `fillableTypes` gains a second caller.

- **Step 5 spec 5a review leftovers.** _Deferred 2026-11-16 (step 5 spec 5a, spray notices;
  per-task and final reviews, and the final fix wave)._ Small things the reviews let stay. Unless
  an item says otherwise, **fix or add with** the next change to the code it names (spec 5b
  touches most of it).
  - **Limits found while building**, each with its own trigger:
    - **The notices' 2,000-match cap is unmeasured for early spring.** Production has no notices
      before late May 2026; its busiest 5-day window since then is 224, so the valley-wide request
      has about 9x headroom. **Revisit after** the first spring season, or on a 400 "bbox too
      large".
    - **The Map E2E clock is pinned to noon Pacific.** Playwright's fake clock makes the app's
      Pacific "today" follow the machine zone (after 21:30 PT on a New York machine), so the tests
      fix the time, and the New York run barely exercises the Pacific-date rule. The real clock
      is correct. **Revisit when** a late-evening Pacific check is needed.
    - **A server without `scales["spray-notice"]`** makes the legend say "isn't available right
      now" while the markers would draw (neutral). The server has the scale (#338). **Revisit
      if** the server drops it.
    - **Notices with no geometry are dropped without saying so.** **Revisit if** the server sends
      geometry-less notices in practice (count them in the legend note then).
    - **If the pesticides meta fails to load, a gone chemical shows Retry**, not filter-gone
      (`filtersGone` needs the meta's `notice_filters` first); the fetch, which needs the meta
      too, fails with Retry. **Revisit if** someone reports the wrong message.
  - **The notice card:**
    - The "Active" tag isn't live while a card stays open (it changes at most once per window).
    - When the open notice (or the focused list row) leaves on a refetch and one notice remains,
      focus goes to the card's root (`tabindex="-1"`, with a focus ring), not a control. Moving
      it to the card's first link is the alternative; **revisit with** the copy and accessibility
      check.
    - A notice card's snippet is cached when it is handed out, before it mounts
      (`notice-tooltip.ts`), so one handed out but never mounted stays cached until the plugin is
      removed (bounded by markers × forms). Spec 5b fixed this for the use cards (`use-tooltip.ts`
      caches from mount); do the same here.
    - A null `at` in `MapWidget` is treated as Now (`!days.onDay` would say it).
  - **Data blocks** (`src/lib/widgets/map/data/`):
    - `DayLayer`'s ahead input is silently capped at `AHEAD` (`MapData` caps it itself).
    - `MonitorsBlock` re-derives `#entryType`, `#loads`, `#day` and `#aheadKey` and inlines the
      ahead parsing (share a helper beside `AHEAD`); `monitors-block.svelte.ts` is 385 lines of
      moved code.
    - The `source as FillSource | null` cast in `loaded.svelte.ts` (a `DayLayer<T, S>` source
      type parameter would remove it).
    - `DayLayer.query` exposes the raw `NowQuery` (document it as read-only).
    - A day that settles while shown keeps polling until the polling effect next re-runs (at
      most one extra request).
    - `MapData` passes `noticesPolls` `Date.now()`, not the now client's clock.
    - Notice groups follow the server's order (sort them for deterministic markers).
    - The import cycle `metadata.ts` ↔ `pesticide-meta.ts` (`untilAborted`); it works today.
      **Revisit if** it bites.
  - **The Data Portal and the widget:**
    - The Data Portal's "doesn't apply" lines aren't tied to their filter field for screen readers
      (`aria-describedby`); the text sits next to the group.
    - A failed meta load in the Data Portal refetches only on toggle.
    - Before the pesticides meta loads, the legend's "Filtered by" can briefly name a skipped
      filter (self-correcting).
  - **Test gaps:**
    - No E2E opens a notice's detail and waits for a poll: the refetch browser tests call the
      plugin's `tooltip` by hand, as map-sdk's `MapTooltip` does, not the real `MapTooltip`.
    - No E2E for the Now "No spray notices right now" line (the browser tests cover it).
    - The `DayLayer` "remakes now source" test doesn't check the old key was released.
    - No tests for the midnight remake of smoke and fire or the fill on Now, `destroy()` stopping
      fetches, `setPolling(false)` reaching every block, or `monitorsCurrent` after a place
      change (each block is wired; the final review checked).
    - No browser test for the Spray notices section staying hidden with no catalog entry.
    - Cluster radius and max zoom aren't asserted, and no test runs with Clusters off.
    - No test opens a list row by Enter or Space (the rows are native buttons).
    - The MapWidget wiring tests cover only the pinned path (the fake map has no `focusedKey`);
      E2E covers focus.
    - The list-form axe run doesn't wait for the meta (E2E's axe run covers the full card).
    - E2E: `featureList()` leaves focus on the List button; `toContain("2026-11-14")` is met by
      Now's prefetch (the list assertion carries the proof); asserting the only dated request is
      the prefetch ties the test to prefetch internals; `toListRow` has bounded loops with
      non-retrying reads; the fixtures' `past` flag is never asserted in the UI (the UI doesn't
      use it); the Tulare fixture points are approximate real locations (county-level; use
      clearly fake points); `routeMapNotices`' doc comment runs over 100 columns.
    - Process: the Data Portal browser test never ran RED (written after the implementation), and
      the catalog fixture uses an `as CatalogEntry` cast.

- **Step 5 spec 5b review leftovers.** _Deferred 2026-11-17 (step 5 spec 5b, pesticide use; the
  task reviews and the review-leftovers sweep)._ Small things the reviews let stay, each with its
  own trigger.
  - **The Data Portal's filter set remounts when use turns on** (`MapSections.svelte`). The one filter
    set shows in the notices section, and moves to the use section once use is on, so it mounts
    again there: a half-typed chemical search is lost (focus is on the use switch, outside the
    set). Keeping it mounted means moving it out of both sections (a shared filters section) or
    moving a DOM node across accordion items, a layout change the sweep doesn't make. **Revisit
    with** the copy and accessibility check, or if someone reports losing a search.
  - **The mouse-drag pan path for sections is untested.** Dragging is map-sdk's job; the tests
    move the camera directly. **Revisit if** a drag bug is reported.
  - **Mid-zoom across the section zoom, the township id can briefly be a button that `pin`
    refuses**, because `map.camera` updates only on moveend. It's harmless (the click does
    nothing) and corrects itself at moveend. **Revisit if** map-sdk exposes the live zoom.
  - **`expectStill` (E2E) hides the card's box**, so a camera move small enough to keep the card
    inside its own box goes unseen. **Revisit if** a camera regression gets past it.
  - **The use block** (Task 5):
    - `refusedZoom` only grows (a refused bbox raises the section zoom for the rest of the
      session). **Revisit when** users report extra zoom on small tiles, or when the server
      publishes its bbox limit in meta.
    - When the lens's block has too many sections, it reads as a failure. **Revisit if** the
      server's limit falls below 324 sections (a 3 x 3 block of townships).
    - Superseded `sections/` requests aren't cancelled, because `getPesticideSections` takes no
      signal (their results are ignored). **Revisit if** panning piles requests up.
  - **The use scale's refs and stored scales grow without a limit** (`use-scale.ts`; one per
    figure, level and query, small), as does `filtersLine`'s cache of the last names per filters
    key (`filters-line.svelte.ts`; one short string per filter set used). **Revisit if** a long
    session shows growth.
  - **`fitCamera` and `syncMapTitle` are init-time functions** (`camera.svelte.ts`,
    `map-title.svelte.ts`), called once from `MapWidget`'s setup, unlike the split's other
    helpers, which are classes with `destroy()`. Both work as written. **Revisit when** either
    needs teardown or a second caller.
  - **With no fit target, Retry after a use error briefly takes the use plugins off** while the
    townships load (`MapWidget.svelte`: `useNothingToDraw` turns false on loading, and the
    latitude may still be unknown). It's brief and corrects itself once the townships arrive.
    **Revisit if** someone sees the flicker.
  - **`NoteWidget` and `DataTable` don't use `scrollFocusable` yet.** The cards and the map's
    legend wrapper (a named group) are Tab stops only while they overflow; `NoteWidget` and
    `DataTable` are always a Tab stop (`tabindex="0"`), even when nothing overflows. **Revisit
    with** the copy and accessibility check.
  - **Hand check for the user: an explorer page through the dev server.** The section card's
    links open sjvair.com's explorer pages, which sit behind the server's `beta_tools` gate, so
    opening one through :5173 needs a beta tester's sign-in (unchecked: sjvair.com answers 404
    without it). The dev proxy's `/static/` assets those pages load were checked (200 with the
    right types). **Revisit when** the user next signs in as a beta tester on the local stack.

## Analysis & data

- **HPI next to SJVAir's own measurements.** _Deferred 2026-12-15 (HPI design,
  `docs/superpowers/specs/2026-12-15-hpi-design.md`, the user)._ Joining the California Healthy
  Places Index to SJVAir data (for example a tract's measured PM2.5 against HPI's modelled PM2.5
  rank, or air quality across the least healthy 25%) is analysis, not a Data Portal display; the
  HPI work only shows HPI, with air data beside it on the Map. **Revisit with** the Release 3
  Analysis view (Collections and starter analyses).
- **HPI's logo in its attribution.** _Deferred 2026-12-15 (HPI design, the user: "text only for
  now")._ HPI's copyright notice asks for "proper attribution to the Public Health Alliance of
  Southern California, including copyright and trademark logos". The dashboard credits HPI in
  text (credit line and full notice); meta's attribution has an optional logo field, left empty.
  Showing a logo needs PHASoCal's permission and the file served by sjvair.com. **Revisit when**
  PHASoCal answers (the user may ask AskHPI@thepublichealthalliance.org), or if they ask for it.
- **HPI on 2010 tracts, and HPI for areas other than tracts.** _Deferred 2026-12-15 (HPI design)._
  The dashboard offers only HPI's 2020-tract file: the 2010 file is the same 2022 data on older
  tract outlines, and the dashboard draws only 2020 tracts. HPI also publishes city, county and
  other roll-ups that sjvair.com doesn't hold. **Revisit if** someone needs CalEnviroScreen-4-era
  tract joins, or asks for HPI by city, county or district (needs PHASoCal's roll-up files on the
  server, not averages of tract ranks).
- **An outline of the least healthy 25% of the Where's own tracts, beside HPI's statewide one.**
  _Deferred 2026-12-16 (the user: "put that idea somewhere where we won't lose it? I might want to
  add it later")._ The Map's "Outline the least healthy 25% of California tracts"
  (`hpiOutline: true`) draws HPI's `least_healthy` flag, the worst quarter of every California
  tract: about half the Valley's (480 of 952 scored tracts on the local stack, 112 of 225 in Fresno
  County), so at a county it outlines most of the map. The user wants a second choice that outlines
  the worst quarter of the tracts in the Where. My proposal, not yet approved: the Map only (Ranked
  tracts already sorts); the checkbox becomes one setting with three choices (no outline; the
  California one; "of these tracts"), one at a time, existing Maps keeping the California outline;
  "least healthy" by the overall HPI score's percentile among the Where's scored tracts; the new
  choice's label and legend line from HPI meta (a sjvair.com text and an SDK release, as
  `field_percentile`). Open: those four points, ties at the 25% cut, a Where with very few tracts,
  and the saved option's shape. **Why deferred:** it crosses sjvair.com, sdk-js and the dashboard
  and has open design questions; the HPI branch was ready to merge, and the user may not need it.
  **Revisit when** the user asks for it. A starting prompt exists:
  `coordinator/prompts/data-dashboard-hpi-where-outline.txt`.

- **The Data Portal preview not updating after Clear → Fresno County (not reproduced).**
  _Set aside 2026-11-25 by the user (`where-empty`)._ The user saw the preview not update after
  clearing Where and picking Fresno County (the default Chart, on the local stack's `/workspace/`).
  It couldn't be reproduced on the dev server or the stack (signed in), for every Show as type, by
  search and by Browse → Counties, and with every request slowed by 3 s (Clear while loading). Why
  set aside: the same change makes an empty Where mean nothing, so the state it was in no longer
  exists. One related defect was fixed: the preview's title kept the old place after Clear.
  **Revisit if** it is seen again: note the type, what the preview showed, and the steps.
- **A weekly data resolution.** _Deferred 2026-11-18 (step 5 spec 6a)._ The Data Portal offers
  Every measurement, Hourly, Daily, Monthly and Yearly. Why: the server has no weekly summaries;
  it would need server work, with weeks starting Sunday in Pacific time, and the dashboard
  computes no coarse figure itself. **Revisit when** someone asks for weekly figures.
- **Quarterly and Seasonal data resolutions.** _Deferred 2026-11-18 (the user, step 5 spec 6a)._
  The server and SDK have quarterly and seasonal summaries, but the dashboard never offered
  them (`LEVELS` in `src/lib/data/dataset-rules.ts`). Why: seasons cross the year boundary
  (December to February) and need their own whole-period rules and pickers. **Revisit when**
  someone asks for seasonal or quarterly figures.
- **Choosing the plain mean instead of the scale's figure** (for example a researcher's "monthly
  mean ozone" of all hours). _Deferred 2026-11-18 (the user, step 5 spec 6a)._ Every widget
  shows each pollutant's scale figure: the daily figure at Daily (ozone's highest 1-hour
  average), the average of the daily figures at Monthly and Yearly. The CSV's `mean` column keeps
  the plain mean, but no widget draws it. Why: one place and period should never show two
  numbers, and the scale's figure is what the levels are defined for. **Revisit when** a
  researcher or agency asks for the plain mean.
- **A just-ended month's row without a figure reads as complete for a few hours.** _Deferred
  2026-11-19 (step 5 spec 6a, final review)._ On the 1st, before the nightly rollup (about 02:15
  Pacific), the month that just ended is still the server's open row, but `toPoints`
  (`src/lib/data/adapters/air-quality-fetch.ts`) sets `partial` by time only, and `final` is set
  only on figure rows. So a row with no figure (weather, for example) reads as complete until the
  rollup replaces it. Why: a few hours once a month, and the value is the server's own running
  row. **Revisit when** someone sees a wrong last-month value early on the 1st, or the server
  marks every row with `is_final`.
- **"Pesticide Use" reads capitalised mid-sentence.** _Deferred 2026-11-19 (step 5 spec 6a, final
  review)._ Notes such as "Pesticide Use isn't reported daily" name the dataset by the server
  catalog's label, which is title case. Why: labels come from the metadata (never rewritten in the
  dashboard), so a sentence-case label is a server catalog change. **Revisit when** the server
  catalog's labels are next edited, or with a copy review.
- **The Data table's notes aren't `role="status"`.** _Deferred 2026-11-19 (step 5 spec 6a, final
  review)._ The notes under a Data table (a layer that doesn't line up, a failed overlay) aren't
  announced when they appear. Why: graded minor; they sit just above the table, so a screen
  reader reaches them in reading order. **Revisit with** the next accessibility pass on the
  widgets, or if a screen-reader user misses one.
- **Chart figure loose ends.** _Deferred 2026-11-19 (step 5 spec 6a, final review, Task 11)._ A
  figure with no server label falls back to the "Daily average" or "Monthly average" series
  names, which would misname a peak figure (only if the server leaves out a label); the chart goes
  briefly blank while a new figure is looked up; and there are no tests for `DataWidget`'s
  `figurePending` → error → retry, or for `year` through the widget. Why: the server labels every
  figure today, and the blank is a short loading state. **Revisit when** the server ships a figure
  without a label, or with the next change to `src/lib/widgets/shared/data-widget.svelte.ts`
  (add the tests).

- **sjvair.com: profile and speed up the nightly current-periods run.** _Deferred 2026-11-18
  (the user, session `sjvair-com-93`, sjvair.com #342)._ Profile a scoped nightly run phase by
  phase (DB reads, t-digest merge, upserts, daily-figure fill), then pick from:
  - (a) merge the month incrementally (last night's partial row plus yesterday's daily sketch,
    not up to 31 sketches); the stats stay exact, and only p25/p75 can differ slightly until
    the final rollup;
  - (b) split owners across Huey tasks, which helps only with more than one summaries worker;
  - (c) a compiled t-digest library in place of the pure-Python `tdigest` 0.5.2.2: every
    rollup gets faster, but new rows' percentiles differ slightly, and the stored-sketch
    format needs checking;
  - (d) a numpy centroid merge of our own (the server session prefers (c)).
    Local laptop timings: deploy night 34.9 s (monitors) and 62.3 s (regions); a near-steady
    night after the Nov 8–17 catch-up (540 of 568 monitor and 1,122 of 1,216 region owners
    reporting, month rolls merging up to 17 daily sketches) 49.9 s and 92.9 s. **Why deferred:** the
    user wants to go through optimizations together later, and #342 doesn't depend on it.
    **Revisit when** the user starts the optimization pass, or the production nightly run
    (02:15 / 02:20 Pacific) runs long or overlaps the 02:30 integrity check.

- **sjvair.com: daily rows written by the hourly summarizer, in place of `daily/open/`.**
  _Deferred 2026-11-18 (the user, session `sjvair-com-93`, branch
  `feature/period-daily-statistic`)._ That branch writes the current month, quarter, season and
  year rows nightly (through yesterday), but today's daily figure stays on the request-built
  `daily/open/`. Writing today's daily rows from the hourly summarizer (:45/:50) would retire
  that endpoint. It's deferred for three reasons: it removes an endpoint `@sjvair/sdk` uses, it
  adds work to the timing-sensitive hourly tasks, and it needs a guard so a late hourly run
  can't overwrite a final daily row. **Revisit after** that branch merges and the nightly
  task's production cost is known. It's a separate follow-up branch.

- **A server test for the lone empty `?date=` on the HMS lists.** _Deferred 2026-11-04 (step 3
  spec 4 final review, graded minor)._ Since sjvair.com #303, an empty `date` counts as no date
  filter, so `hms/smoke/?date=` alone now gets the today default (before, it returned every
  row). That was a deliberate call, but no test pins it. **Revisit when** someone next touches
  `camp/api/v2/hms/` (add the test to `DateRangeTestsMixin`).

- **Places in one forecast zone share no request.** _Deferred 2026-11-05 (step 4 spec 3, Task
  5)._ The forecasts overlay asks once per place per month, even when several places map to
  the same zone (the spec's "one request per distinct source"): the zone is only known from the
  answer. A 10-place Data table makes up to 10 small requests a month. **Revisit if** request
  counts matter, or the server returns the zone up front (then group places by zone first).

- **`calenviroscreen/meta/`.** _Deferred 2026-11-04 (step 3 spec 4, the coordinator and the
  user)._ The sdk-js CalEnviroScreen wrapper takes the version (`4.0`/`5.0`) as a required
  argument and returns raw indicator fields, because no metadata describes them: the catalog's
  `calenviroscreen` entry has an empty `meta_url` on purpose. Clients need the indicator
  labels, units and the versions on offer from the server rather than hardcoding CES field
  names or picking a version. Needs sjvair.com work (the endpoint) and an sdk-js wrapper.
  **Revisit before** Release 3 starter analysis #7 or any CES display.

- **Collections and "Mark for analysis" in Release 1.** _Deferred 2026-10-25 (Foundations
  spec 4 planning, decided by the user)._ The 2026-09-24 plan shipped a minimal Collections
  (the store, the drawer, "Mark for analysis" / "Analyze" / "Add to collection ▸", staging
  that freezes rolling ranges, and a placeholder Analysis view) in Release 1, so IDEA.md's
  widget actions were complete from the start. But a Release 1 Collection could only be
  gathered, not used: there are no analyses and no download until Release 3's notebook
  bundle, and Release 3 still has to decide the Analysis view's layout and how items bind
  to an analysis, so a drawer built now would likely be redone. Foundations spec 4 is
  dropped; Collections move to Release 3 step 1. Release 1 widgets keep `analyzable`, and
  `defaultCollectionId` stays an optional field. **Revisit with** the Release 3 step 1 spec
  (Collections and the analysis engine), or sooner if people ask to gather data across
  dashboards before then.
- **Outside health data (HCAI ED visits, CDC PLACES, etc.) and the "smoke → ER visits"
  lag analysis.** _Deferred 2026-09-23 (IDEA.md Q6)._ The server holds no ER,
  hospitalization, or incidence data, so health analysis is limited to CalEnviroScreen's
  tract indicators for now. Adding outside data needs new server importers plus a
  privacy and small-number-suppression policy. **Revisit when** the pre-built analyses
  have shipped and there's demand, or when a data partner is available.
- **Entry types beyond PM2.5/O3.** _Deferred 2026-09-15; mechanism decided 2026-09-24._
  Pollutants offered in the frontend (widgets, analyses, alerts) will be gated by a
  server **available-pollutants** metadata list (PM2.5 + O3 today), replacing the
  v1 hardcoded `"pm25" | "o3"` (which goes away with the v1 code).
  **Revisit when** SJVAir is confident in NO2/SO2/CO (or others) — enabling them is then a
  metadata change.

- **In-browser R and JavaScript kernels in JupyterLite.** _Deferred 2026-09-23
  (IDEA.md Q6)._ Embedded JupyterLite ships Python (Pyodide) only; R/JS/TS users use
  export bundles in their local tools. xeus-r lacks `openair`/`sf`/CRAN; the webR
  JupyterLite kernel is stale; xeus-javascript can't start offline and
  `jupyterlite/javascript-kernel` is alpha. Full findings in
  `docs/reference/jupyterlite-kernels.md`. **Revisit when** `openair`/`sf` reach
  emscripten-forge or webR's kernel is revived (R), `jupyterlite/javascript-kernel`
  ships a stable 0.4 (JS), or schools/community users ask for them.

- **CEIDARS facility emissions.** _Deferred 2026-09-24 (docs review); updated 2026-10-13._ On
  the server (yearly facility emissions + health risk indices) but no widget, analysis,
  or SDK wrapper is planned. sjvair.com PR #282
  (Facility Emissions Explorer, merged 2026-10-13) moved the API to
  `/api/2.0/emissions/…` and added CEPAM, dairies, wells, and toxics, so anything we build
  uses `emissions`. **Revisit when** an emissions or facility-proximity use case comes up.
  _Map ideas added 2026-11-11 (step 5 spec 1):_ on the Map widget, facilities sized by their
  emissions, plus wells, dairies and methane plumes, as on sjvair.com's emissions explorer. Same
  trigger.
- **Combined heat + air-quality tier bump** (raise the tier by one when both conditions
  are at tier ≥ 2, reflecting combined heat and ozone effects). _Deferred 2026-09-28._ It
  is a health claim needing expert backing. **Revisit when** the user or a health advisor
  confirms a rule.
- **Pesticide timing → health analysis** (from IDEA.md's prior brainstorm). _Deferred
  2026-09-24._ No health outcome data beyond CalEnviroScreen; closest planned work is
  starter #9 (use trends) and #7 (CES indicators). **Revisit with** the outside-health-data
  entry above.
- **Server summaries for PM10.** _Deferred 2026-09-25; updated 2026-11-05._ CIMIS weather now
  has monitor summaries (sjvair.com #313: 11 types, all but wind direction, through a
  per-monitor-type switch). PM10 is still raw: the client fetches it span-capped and chunked and
  downsamples it in a worker. **Revisit when** raw PM10 fetches get slow or large. It's now a
  one-line switch per monitor type (or the model flag, if regions should get it too).
- **Region-level weather summaries.** _Deferred 2026-11-05 (Data Portal layers, the user)._ CIMIS
  stations get monitor summaries only; there are never region rows for weather. Region
  weighting is built on air-sensor grades and health checks, so weather would need its own
  rule. The Data Portal gives a place its weather through the nearby-stations list
  (`monitors/weather/place/`) and one station's summaries. **Revisit when** a place needs one
  blended weather value instead of a station's.
- **sjvair.com: CIMIS ETr is never stored.** _Deferred 2026-12-02 (the user; found in the production
  `cimis-restamp` dry run)._ ETr (alfalfa reference evapotranspiration, `HlyAsceEtr`) is meant to be
  saved like ETo: the CIMIS model maps it with `'summarize': True`, it has an entry model, the meta
  catalog lists it (bar chart, sum rollup), and the import requests `hly-asce-etr`. But all 23 stations
  hold 0 `etr` rows, on production and the local stack. The import's `readings()` skips an item without
  an error when the record lacks it, CIMIS flags it unavailable (`Qc` `N`) or its value is empty, so the
  guess (not checked) is that CIMIS's hourly answers carry no usable `HlyAsceEtr`. Why deferred: it
  touches no air-quality data or post-deploy repair. To do: look at a raw CIMIS hourly response for
  `HlyAsceEtr`, then fix the import or drop ETr from the CIMIS config and the catalog. **Revisit when**
  sjvair.com next works on CIMIS, or before the dashboard offers ETr as a dataset.
- **Wind direction summaries (circular mean).** _Deferred 2026-11-05 (Data Portal layers, the
  user)._ `winddirection` stays raw: averaging angles is wrong. A circular mean (and perhaps a
  prevailing-direction stat) would need its own aggregation. **Revisit when** a chart or the
  pollution-rose preset needs daily or monthly prevailing wind.
- **Sub-yearly pesticide analysis.** _Deferred 2026-09-24; updated 2026-10-13._ The server
  now has **monthly pesticide rollups** (`PesticideUseRollup`, with month 0 for undated
  records), exposed through the new `sections/` and `townships/` endpoints (`month=`) and
  section detail. The `region/<id>/summary/` endpoint is still chemical × commodity ×
  year. **Updated 2026-11-05:** `pesticides/place/` (sjvair.com #310) now serves monthly
  pounds, acres and applications for any place, for the Data Portal. Starter analysis #9
  stays yearly for now. **Revisit when** users need seasonal pesticide timing in an
  analysis; it now needs only a client adapter on `getPesticidesForPlace`.
- **Pesticide use within a distance of a place.** _Deferred 2026-11-05 (Data Portal layers,
  the user)._ `pesticides/place/` counts a place's use by region membership: a region's
  touching MTRS sections, a monitor (or a school, via the client) by its ZIP. "Use within 1
  mile of this school" would need a buffer (the `shapes.BUFFERS` choices, as `sections/`
  already takes). Region membership is the rule for every Data Portal layer today. **Revisit
  when** the dashboard wants a distance option or users ask about nearby use.
- **Fast pesticide totals for multi-county places.** _Deferred 2026-11-05 (sjvair.com #310
  final review)._ `pesticides/place/` sums a non-county place through the MTRS sections it
  touches. A place spanning several counties takes that path too: the SJV air district
  touches 24,090 sections, and its aggregate took about 5 s cold locally (cached for 24h
  afterwards; counties themselves take a fast path, ~1.2 s cold). Counting whole counties
  with `county__in` and only partial ones by section would fix it. **Revisit when** a
  widget uses a multi-county place (air district, legislative district) or cold requests
  show up as slow in production timing.
- **Smoke "no data" vs "no smoke".** _Deferred 2026-11-05 (Data Portal layers, the user)._
  `hms/smoke/place/` (sjvair.com #312) reads a day with no stored HMS outlines as no smoke
  (`density: null`). An empty HMS file and a fetch that never ran store the same nothing, so a
  missed day reads as clear sky. Fix: record each successful daily fetch (a small per-day
  table) so a missed day reads as unknown. The user decided a new table isn't worth it yet:
  production fetches about 13 times a day plus a final pass. **Revisit when** a missed day
  turns up in production data or users report false clear days.
- **`pesticides/place/`: a buffer and a radius.** _Deferred 2026-11-06 (sjvair.com pesticide
  place filters spec)._ The Pesticides Explorer's region pages take a 0/1/3/5 mi buffer
  (`regions/meta/` `buffers`), and its near-me pages take a point plus 1/3/5 mi. `place/`
  addresses only a region or a monitor. **Revisit when** the dashboard wants "around this place"
  or "near me" pesticide totals.
- **A per-place pesticide breakdown endpoint.** _Deferred 2026-11-06 (same spec)._ The explorer
  shows per-place top chemicals, products and commodities, use by application method, and
  biggest movers between years. `place/` returns only monthly and yearly totals. One
  `pesticides/place/breakdown/?by=chemical|product|commodity|method` could serve them all.
  **Revisit when** the dashboard designs a "what's used here" view.
- **Schools' 3×3 section block for pesticide totals.** _Deferred 2026-11-06 (same spec)._ The
  explorer answers "within about a mile" of a school from the section holding it plus the eight
  around it (`stats.block_sections_many`). `place/` can't address a location, and the shared
  place resolver would need a location form.
  - **Until then** (the user, 2026-11-06), a school or "my location" uses its ZIP, then its
    city, then its county for pesticide totals (the dashboard's `placeRegion`), and the legend
    names that area.
  - **Revisit when** the dashboard or its users need "within about a mile" totals.
- **`hms/smoke/place/` speed.** _Noted 2026-11-06 (sjvair.com #314)._ The `Smoke` date index
  (#314, migration `hms/0003`) made `hms/smoke/` list and range queries index scans (a month's
  first page: 1.6 ms → 0.07 ms on five synthetic seasons), but it didn't speed up the place
  endpoint. A county over a year still takes 1.6–1.9 s on a synthetic heavy season (2,460
  outlines; 12,300 over five seasons): the planner keeps the GiST index, and about 1.3 s is
  `ST_Union`/`ST_Intersection` on the outlines. A ZIP takes 51–67 ms. Ranges ending today
  aren't server-cached. A fix would change the query or the geometry (e.g. simplified or
  pre-clipped outlines). **Revisit when** production timings for `hms/smoke/place/` show slow
  requests, or the dashboard's smoke layer feels slow on county or larger places.
- **CarbonMapper data source.** _Noted 2026-09-24; updated 2026-10-14._ The server now
  imports Carbon Mapper methane sources and plumes and serves them under
  `emissions/methane/` (merged with #282), so the dashboard would read them from the
  server and needs no `VITE_CARBONMAPPER_KEY` (remove it from `.env.example` when
  convenient). Carbon Mapper's terms are **non-commercial and share-alike**, which its
  catalog entry's `license` and any export must carry. Nothing is designed in the
  dashboard. **Revisit when** a methane layer or analysis is scoped. Same for the unused
  `VITE_OPENWEATHERMAP_KEY` — remove it if no use appears.
- **Calibration choice on layers.** _Deferred 2026-10-22 (Foundations spec 2)._ The data
  layer always uses each monitor type's published series (e.g. EPA-calibrated PM2.5 for
  PurpleAir) and reports which one it used; `QueryDescriptor` has no processor field. An
  optional field can be added later without a document migration. **Revisit when**
  researchers ask for uncalibrated or alternative-calibration data.
- **The query client has no `dispose()`, and its poller is never stopped.** _Deferred
  2026-10-22 (Foundations spec 2)._ `getQueryClient()` returns one app-wide client, so nothing
  needed teardown. **Revisit when** HMR or tests recreate clients, or anything creates more
  than one.
- **`adapter.target` takes no `AbortSignal`.** _Deferred 2026-10-22 (Foundations spec 2 final
  review)._ Resolving a layer's target can't be cancelled when its subscriber moves on; today
  it makes no network calls (the web region resolver answers at once), so nothing is wasted.
  **Revisit when** step 3's region resolver makes network calls: pass the subscription's
  signal through.
- **Updating a subscription to an input with the same key detaches first.** _Deferred
  2026-10-22 (Foundations spec 2 final review)._ `Subscription.update()` with a different
  input that resolves to the same cache key (e.g. a selection's ids reordered) shows
  `loading` for a moment and, if it was the entry's only subscriber with a fetch in flight,
  aborts and restarts that fetch. **Revisit when** widgets edit selections in place (Release
  1 step 4) and the flash or the extra fetch shows. The same detach shows when a poll finds the
  range has grown across a resolution boundary (_noted 2026-11-04, step 4 spec 1 final
  review_): the subscribers move to the new resolution's entry and the widget shows loading
  once, without the old data, until it arrives. **Revisit** both together: keep the old data
  showing while the new entry loads.
- **A new subscriber refetches an errored entry at once.** _Deferred 2026-10-22 (Foundations
  spec 2 final review)._ Attaching to a cache entry whose last fetch failed refetches
  immediately, skipping the poller's backoff, so widgets opening one after another against a
  failing server each send a request. **Revisit if** that shows up as load during an outage;
  the fix is to respect the entry's backoff when attaching.
- **Midnight race on rolling keys.** _Deferred 2026-10-22 (Foundations spec 2 final review)._
  A subscriber that attaches across midnight to a rolling entry ("last 7 days") whose fetch
  started before midnight gets the older dates until the next poll. **Revisit if** a widget
  shows yesterday's window after midnight for longer than a poll; the fix is to compare the
  in-flight request's dates when attaching.
- **A point's or school's fallback isn't shared with plain region widgets, and re-runs each
  poll.** _Deferred 2026-11-04 (step 4 spec 2, Task 7 review)._ A fallback query (ZIP → city →
  county) is its own cache entry, so a ZIP widget and a point widget using that ZIP fetch it
  separately, and each poll walks the chain again from the ZIP (a point with data only at the
  county makes 3 requests per poll). Why: correct, and the HTTP cache absorbs most repeats.
  **Revisit if** point or school widgets show up as load, or the polls are slow: share the
  per-region entries, or remember the region used until the range changes.
- **The monitors list is fetched once per session.** _Deferred 2026-11-04 (step 4 spec 2, Task
  9 review)._ It's memoized, so a monitor added to the server after the page loaded isn't in it:
  a widget saved with it elsewhere reads "no longer available" here, and the picker doesn't
  offer it, until a reload. Why: new monitors are rare, and a reload fixes it. **Revisit if**
  it's reported, or a long-lived page (Tauri, a kiosk) needs it: refresh the list on a miss, or
  on a timer.
- **A failure fetching monitor names fails the whole data query.** _Deferred 2026-11-04 (step 4
  spec 1 final review)._ Monitor places are named from the monitors list; if that fetch fails,
  the query fails with it, though the readings themselves came back. Why: the list is memoized
  and shared with the processor lookup, so it rarely fails alone. **Revisit if** it's seen: fall
  back to the monitor ids as names and let the next poll fill them in.
- **Yearly requests' `fetchEnd` is the segment end.** _Deferred 2026-11-04 (step 4 spec 1 final
  review)._ Yearly summaries come in one call whose end date is the segment's end, not a whole
  year's, so the same fixed past range can produce different request URLs depending on where its
  segment ends, and those URLs don't cache as stable ones. Why: correctness is fine, only
  caching suffers, and yearly views are rare. **Revisit when** HTTP caching of past summaries
  matters (the server or a CDN caches them): round the end up to the year.
- **The seasonal `{year}` path for a winter season is unverified.** _Deferred 2026-11-04 (step 4
  spec 1 final review)._ Single-monitor seasonal summaries are fetched by year from the unit's
  first month (`pathConfig` in `src/lib/data/adapters/air-quality-fetch.ts`), so the season
  starting December 2025 goes to the 2025 path, while the dashboard's own season rules put that
  season in 2026 (`seasonStartMonth` in `src/lib/format/range.ts`). Not checked against the
  server. **Revisit when** a seasonal view is first tested against sjvair.com (check which year
  the server files December under, and fix the path or the rule).
- **Whole-layer backfill gaps.** _Deferred 2026-11-04 (step 4 spec 1 final review)._ For a
  whole-layer (every monitor) query, the backfill that fills recent periods drops a monitor that
  appears only in the backfill response, and a place with no data in the window costs a backfill
  request on every poll. Why: whole-layer queries feed only the map (not built yet). **Revisit
  when** the map widget uses whole-layer queries (Release 1 step 5). _Noted 2026-11-11 (step 5
  spec 1): the Map widget uses map-sdk's live monitors store, not whole-layer queries, so this
  doesn't bite yet._ _Noted 2026-11-15 (step 5 spec 4): the Map's ranged data uses the snapshot
  query (one bulk request per day), not whole-layer range queries, so it still doesn't bite.
  **Revisit when** a whole-layer series is needed._

- **sjvair.com: AirNow −999 hours are still stored in production.** _Found 2026-11-09; deferred
  2026-11-28 (the user)._ AirNow sends −999 for a missing hour. The importer has skipped it since
  sjvair.com a7507e9d, but 1,823 older hours remain in 32 AirNow monitors (2022-01-26 to 2026-10-21),
  and their summaries and their regions' count them. **Why deferred:** the first version of the fix
  would have re-imported five years for every monitor. A sjvair.com session will fix only the
  affected days and the periods above them. **Revisit when** the user starts that session; the
  coordinator has its prompt.
- **sjvair.com: new gaps in single regions' hourly summaries go unnoticed.** _Found 2026-12-01
  (read-only, production)._ Tract weeks in mid-2026 were missing 366 to 671 region hours. The repair
  filled them, but nothing stops new ones, and `check_summary_integrity` flags only hours where every
  region is missing. Likely causes: a monitor's position or a tract's boundary added after the hour was
  written, region jobs running while monitor jobs still do, and `rebuild_summaries --monitors-only`
  without the `--regions-only` run after it. **Why deferred:** sjvair.com #357 covered only the dry
  run's noise. **Revisit with** the next change to region summaries: check whether the 2026-07-05
  Merced gap ended when a region or boundary was created.
- **sjvair.com: region hours missing one entry type are ignored.** _The user's call, 2026-12-01
  (sjvair.com #357)._ `--region-hours` counts an hour as missing only when it has no row of any type.
  **Revisit if** a widget shows a region hour for one pollutant and not another while the monitors
  reported both.
- **sjvair.com: `repair_summaries --region-type` skips retired regions.** _Noted 2026-11-04._ It covers
  current regions only, so a retired one needs `--region=<pk>`. **Revisit with** the next production
  repair.
- **sjvair.com: the valley-wide `pesticides/locations/` answer may not fit the cache.** _Noted 2026-11-22
  (sjvair.com #351)._ Without an area it's about 1 to 1.5 MB, and the cache's limit is 1 MB an item. A
  refused write only logs "Could not cache", and each request then takes about 0.8 s. **Why
  deferred:** the dashboard hasn't asked for it since 2026-11-25. **Revisit if** another client does: a
  second GET should show `X-Cache-Status: HIT`.
- **sjvair.com: no test for a malformed id on Smoke and Fire.** _Left from 2026-11-05._ resticus #27
  (merged 2026-11-26) makes `hms/smoke/<id>/` and `hms/fire/<id>/` answer 404 for an id that doesn't
  parse. The tests cover only an unknown id. **Revisit with** the next change to those endpoints.
- **`schedule.hour_for_run` docstring overstates the integrity check.** _Deferred 2026-11-04
  (summary-rollup follow-up, sjvair.com #305)._ It implies `check_summary_integrity` catches a
  late run, but when both hourly jobs (monitors and regions) are an hour late together the check
  doesn't flag it. Docs only; the behavior is as designed. **Revisit when** someone next edits
  `camp/apps/summaries/schedule.py`.
- **Hidden monitors' summaries are readable by anyone with the id.** _Deferred 2026-11-04
  (summary cache and place lookup; predates this work)._ **Revisit when** "hidden" gets a
  defined read policy.
- **`regions/places/lookup/` answers are cached 24 hours.** _Deferred 2026-11-04 (summary
  cache and place lookup)._ After a boundary re-import, cached answers stay stale until they
  expire (like spec 1's place endpoints). **Revisit if** an import flow needs fresh answers:
  invalidate the keys from the import commands.

## Map plugins

- **Upgrading to `@sjvair/map-sdk` 1.4.0 (spray notices) and 1.5.0 (options restyle).** _Deferred 2026-12-16
  (the user; map-sdk #51 released 1.4.0 while the dashboard stays on 1.3.0); 1.5.0 added 2026-12-17 by the
  coordinator (map-sdk #52)._ (1) **Required with the upgrade:**
  `MAP_MESSAGES: Record<MessageKey, Message>` (`src/lib/widgets/map/host/messages.ts`) must add the
  37 new `mapsdk_spray_*` keys, plural forms included (map-sdk README "Changes → 1.4.0"; source
  `src/lib/data/messages/en.json`; 37 checked 2026-12-17). Nothing breaks while the dashboard stays
  on 1.3.0. (2) **Optional, the dashboard's own decision:** map-sdk's spray-notices preset
  (`createSprayNoticesStore`, `sprayNoticesPlugin`, `sprayNoticesOptions`) could replace the
  dashboard's own notices layer (`src/lib/widgets/map/data/notices.ts`, NoticesLayer/NoticeCard).
  As map-sdk #51 describes it (not checked here), the preset shows only open or upcoming notices,
  with no day picker, no filters, no per-notice links, paint-gun badges and a 6-hour refresh. (3)
  Everything else in 1.4.0 is opt-in (`pointsPlugin` `countChip`, `FormatProvider.shortDateTime`
  and `shortDate`, `symbols` legends' `unitsLine` and `note`). (4) **1.5.0** (map-sdk README "Changes →
  1.5.0" and its spec `docs/superpowers/specs/2026-12-17-options-restyle-design.md`; checked against
  this repo 2026-12-17): **required:** `MAP_MESSAGES` adds `mapsdk_options_group_toggle` ("{label}
  choices"), `mapsdk_options_clusters_monitors` and `mapsdk_options_clusters_spray_notices`. **Changes
  that arrive with it:** every toolbar's options rows are restyled (headings not bold, icons in one
  column, nested rows at the parent's text), and every `group` row becomes a dropdown with a chevron
  button, including the Monitors menu's Reference-grade and Low-cost groups; check the Map toolbar's
  tests and screenshots. map-sdk's "Basemap" now reads "Map Style": the dashboard keeps its own text
  (`messages/en.json`, `mapsdk_options_basemap`), so change it there to match. **Optional:**
  `settingsGroup`'s `clusters.types` gives a Marker Clusters toggle per layer (keys `clustered:<id>`);
  the dashboard stores one `clustered` in a tile's options (`src/lib/widgets/map/options.ts`,
  `toolbar/values.ts`), so adopting it means map-sdk's `carryClustered` when a tile's options are read,
  and a schema change. **Why deferred:** not part of the HPI or drag work. **Revisit when** the
  dashboard upgrades map-sdk.

- **The regions meta doesn't say which types the server simplifies.** _Deferred 2026-11-15
  (step 5 spec 4, Task 12)._ `regions/geojson/?simplify=1` is accepted only for county,
  zipcode and tract (sjvair.com answers 400 for any other type), and no `regions/meta/` field
  says so, so the dashboard holds that list (`SIMPLIFIED_TYPES` in
  `src/lib/widgets/map/regions.ts`). It also stops the outline lookup asking for simplified
  city or school district shapes, which the server refuses. **Why deferred:** a server
  metadata field is a sjvair.com change, and the list changes only with the server's.
  **Revisit with** the next sjvair.com regions meta change: add a per-type `simplify` flag
  and read it here.

- **Map plugins for the remaining server datasets.** _Deferred 2026-09-24 (docs review);
  updated 2026-11-03 (map-sdk milestone 1 spec)._ map-sdk milestone 1 covers monitors, region
  fill, HMS smoke and fire, **CalHeatScore ZIPs, and forecast zones** (the user moved the last
  two in). Collocation, EV, and wind are milestone 2 (below); "weather" in monitor-map is only
  the detail panel's temperature lookup, not a map layer. Deferred: CalEnviroScreen tracts,
  CEIDARS facilities, TEMPO rasters (pesticide use and SprayDays notices were too). **SprayDays
  notices are done** (the dashboard's Map, step 5 spec 5a, 2026-11-16, on `pointsPlugin` with
  count markers), and **pesticide use is done** (spec 5b, 2026-11-17, on `shapesPlugin` and
  `shapesLens`). Most can run
  on map-sdk's general points and shapes plugins plus their metadata scale with little or no
  preset code; rasters need the raster plugin (map-sdk's `DEFERRED.md`). **Revisit when** a widget or analysis
  needs one on a map.
- **A heatmap layer over the map, of daily values.** _Deferred 2026-11-09 (step 4 spec 5
  brainstorm; the user's idea)._ What the user means by "heatmap": a map layer shading the area
  by each day's values, the way GitHub shades a day by its commits, not an hour × weekday grid
  (that widget was dropped; see "Dropped"). It belongs to the Map widget and map-sdk (step 5),
  not spec 5. To settle when designed: a smooth heatmap fills in between monitors, so it shows
  values where nothing was measured; the day it shows; and which daily figure (spec 5's
  per-scale daily figure, `scale.daily_statistic`). **Revisit when** the Map widget is designed
  (step 4 → step 5/6), or map-sdk takes on a new layer type. _Updated 2026-11-15 (step 5 spec
  4): day-by-day monitors and region fills are built (the stepper, and a fill by region type). A
  smooth interpolated surface stays deferred, because it shows values where nothing was
  measured. **Revisit if** someone asks for it._
- **Mapping user GeoJSON or CSV files.** _Deferred 2026-11-03 (map-sdk milestone 1 spec, the
  user's call: "prepare for it")._ map-sdk's data sources accept plain GeoJSON and a
  host-supplied scale, so only the importer and a "pick a column and colors" step are missing.
  **Revisit when** users ask to put their own data on a map.

- **The BAM 1022's map label stays "BAM 1022", not "SJVAir".** _Held 2026-11-12 (the user, in
  the sjvair.com monitor-meta groups session `sjvair-com-8d`)._ The user first meant to rename the
  `bam1022` type to "SJVAir" on the server. That label is the model's `verbose_name`, which also
  names the type in the admin's choices (the user wants those to stay "BAM 1022", since SJVAir may
  run other reference monitors) and is every BAM's `device` fallback in the monitor API. Why held:
  those side effects. **Fix when wanted:** a separate public label read only by
  `/api/2.0/monitors/meta/`, leaving `verbose_name` alone. **Revisit when** SJVAir branding for
  BAMs is wanted on the map or the dashboard. monitor-map 5.0 goes live showing "BAM 1022" in its
  Monitors menu where 4.3 shows "SJVAir" (the user, 2026-11-13, in monitor-map's shared-toolbar
  spec): a known difference from 4.3 for the parity review.
- **The Monthly and Yearly legend line takes its units from the catalog.** _Deferred 2026-11-20
  (step 5 spec 6b, Task 11 review)._ map-sdk's own "(units)" line reads the monitors meta's scale
  units, while the Monthly or Yearly figure line that replaces it ("µg/m³ · Average of 24-hour
  averages") reads the dataset catalog's `entry_types[].units`. Two server sources that match
  today. Why: reading the scale's units needs a change in `MapWidget.svelte` beyond the pin.
  **Revisit when** the two sources ever differ, or `MapWidget` next reads the scale's units.

## Widgets

- **The Map's card helpers repeat the focused-or-pinned rule.** _Deferred 2026-12-15 (HPI spec 2,
  Task 8 review)._ `use-tooltip.ts`, `notice-tooltip.ts` and `hpi-tooltip.ts` each decide the same
  way when a card is the static hover form or the interactive pinned/focused one. Three copies are
  still easy to keep in step, and extracting one now would touch two finished features. **Revisit
  when** a fourth card helper is added, or one of the three changes that rule.
- **An HPI-only Map that draws nothing shows an empty map, not "add layers".** _Deferred 2026-12-15
  (HPI spec 2, Task 7 review)._ When the HPI layer is hidden, or its field is None with no outline,
  `drawsAnything` still counts it, so the Map shows a blank map instead of the "add layers" prompt.
  That matches how a hidden pesticide use layer already behaves. **Revisit when** someone finds the
  blank map confusing, or the "add layers" rule is next changed (change both layers together).
- **A new widget's pollutant from the monitors meta's `default_pollutant`.** _Deferred 2026-11-22
  (spec 7c brainstorm, the user's call)._ A new widget, the starter dashboard, a Map added from the
  Add menu, the Forecast strip's monitor search and the Where pickers use PM2.5 from
  `DEFAULT_LAYER` (`src/lib/widgets/defaults.ts`), though `monitors/meta/` sends
  `default_pollutant` and the SDK exposes it. Why: people pick the pollutant in the Data Portal,
  and PM2.5 is the one most will want (the user: "Users will edit things as they need, and PM2.5
  will probably be the most common one they want"). **Revisit when** people often switch away
  from PM2.5, or a deployment needs another default. The readers are synchronous; the brainstorm's
  lean then was a `defaultPollutant()` metadata method read where widgets are created.

- **"Can we go outside?" with several pollutants: combining their guidelines.** _Deferred
  2026-11-22 (spec 7b plan, the user's choice)._ The widget holds one pollutant, chosen from those
  whose monitors meta has `school_guidelines` (PM2.5 alone today). Giving one answer from two
  pollutants' guidelines needs a rule nobody has decided (the strictest one, say). **Why
  deferred:** only PM2.5 has guidelines, so it can't be built against real data or tried. **Revisit
  when** the server adds guidelines for a second pollutant: decide the combining rule with the
  user, then let the widget hold several, as Current conditions does.

- **Share opens its dialog only after the link is built.** _Noted 2026-11-11 (the WebKit share
  test fix, #54); left as it is by the user._ With no exact points, `shareDashboard`
  (`src/lib/sharing/actions.ts`) awaits `copyOf` (building and compressing the link) before
  `openShare`, so nothing shows until it's done. Measured locally after drawing: about 25–50 ms
  at 50 widgets, about 0.3 s at 1,000 on WebKit (roughly 5× slower on CI). The points path
  already opens at once and fills in later. **Revisit when** someone reports Share feeling slow on
  a large dashboard: open the dialog first and build the link inside it, as the points path does.

- **sjvair.com: chemical re-imports don't retire cached notice days.** _Deferred 2026-11-16
  (sjvair.com [#335](https://github.com/SJVAir/sjvair.com/pull/335), session `sjvair-com-5a`)._
  `import_prop65`, `import_carbtac` and `import_comptox` don't bump the notices cache version, so
  `notices/active/?date=` answers for settled days can show `category`/IARC matches and
  `is_of_concern` up to 24 h stale after a reclassification. Why: rare and bounded at 24 h, and the
  fix (bump the notices version from those imports) touches import commands outside #335's spec.
  **Revisit if** a reclassification is visibly wrong on the dashboard's notices, or the next time
  those import commands change.
- **The Pesticides explorer doesn't read the new pesticide meta or class breaks.** _Deferred
  2026-11-16 (sjvair.com pesticide Map work, session `sjvair-com-5a`; the user's rule for that
  work: the Pesticides and Facility Emissions explorers must not change behaviour, only get more
  efficient)._ The explorer keeps its own templates and on-screen ranking. It doesn't read
  `pesticides/meta/` `notes`, `badges` or `ramp`, or the valley-wide `classes` the dashboard's Map
  uses, so the two can shade the same section differently. **Revisit when** someone decides the
  explorer should match the dashboard's valley-wide shading, or when the explorer's copy is next
  reworked.
- **Pesticide widgets and `pesticides/meta/`.** _Deferred 2026-11-03 (step 3 second batch,
  agreed with the user)._ No step 4 widget shows pesticide data, and widgets need more than
  metadata: the numbers the Pesticides Explorer shows (year-over-year change, month × year
  grid, top lists, movers, method breakdown, average-county comparison) are computed only
  for its HTML pages, and the one API place summary returns raw rows (Fresno County 2023:
  about 1.8 MB, 2.5 s, uncached). Its labels, badges, colors, the "flagged" rule, and health
  notes are scattered across the server's models, templates, Sass, and JavaScript. The later
  sjvair.com spec covers `pesticides/meta/`, aggregate endpoints reusing the explorer's
  cached stats, and the explorer reading the same metadata. Also found: the region summary
  probably counts a multi-ingredient record's acres once per ingredient (not yet proven
  with data). Research and widget ideas: `docs/reference/pesticides-explorer-research.md`.
  **Revisit when** step 3's spec 1 is done, or pesticide widgets are planned.
- **Widget state across the starter's first edit in fullscreen.** _Deferred 2026-10-29 (spec
  2b)._ An edit made while a starter widget is fullscreen hands off to the copy and keeps
  `?widget`, but the page moves from Home to the copy's dashboard page, so the grid and the
  fullscreen widget are mounted again once (a widget's own state, such as zoom, resets). Why:
  keeping the grid mounted across Home → the dashboard page needs a router restructure.
  **Revisit when** a step 4 widget has internal state (zoom, scrub position) that is visibly
  lost on the starter's first edit. _Looked at in step 4 spec 6, 2026-11-10: this may now apply.
  The real starter has a chart (with zoom) and a month calendar (with a selection), so an edit
  made in fullscreen resets them once. Not measured or reported; revisit if anyone notices._ _Looked at in step 6 spec 1, 2026-11-23: the starter now also swaps to
  a fresh starter when the monitor types arrive. The widget ids stay the same, so fullscreen and
  open dialogs keep their target, and it swaps only an unedited starter (never one that has begun
  its hand-off). The reset on the first edit's move to the copy is unchanged._
- **Widget state when another tab minimizes or restores a fullscreen widget.** _Deferred
  2026-10-29 (spec 2b)._ The widget stays fullscreen, and focus moves back into it, but it moves
  between its grid frame and the frame a minimized fullscreen widget gets, so it's mounted again
  (a widget's own state, such as zoom, resets). Why: the widget moves between the grid frame and
  the minimized-fullscreen frame, so it remounts. **Revisit when** a step 4 widget has internal
  state that's visibly lost.
- **The page behind a fullscreen widget is not fully scroll-locked.** _Deferred 2026-10-29
  (spec 2b)._ The fullscreen frame uses `overscroll-contain`, so the page behind it can still
  scroll in some cases. Why: it's cosmetic, and a full scroll lock is fragile across browsers.
  **Revisit when** people report the background scrolling, especially on iOS Safari.
- **A no-op `setLayout` entry still counts in overlap detection.** _Deferred 2026-10-29 (spec
  2b)._ `touches()` in `src/lib/changes/overlap.ts` counts a `setLayout` entry whose fields
  are unchanged against a concurrent `removeWidget`, so it can raise a rare spurious conflict
  dialog. Why: it is harmless to correctness and rare. **Revisit when** it's reported, or when
  sync spec 2 touches overlap detection.
- **Fixed sleeps in the "no stray toast" fullscreen tests.** _Deferred 2026-10-29 (spec 2b
  final review)._ Three tests in `src/lib/components/dashboard/windowing.browser.test.ts` (a
  deep link that waits for the dashboard, Delete in fullscreen, a deep link on a read-only
  dashboard) wait a fixed 100 ms before checking that no "isn't on this dashboard" notice
  appeared. Why: such a wait can only miss a late toast, never fail falsely, and there's no
  event to wait on for something that shouldn't happen. **Revisit when** one of them is seen to
  pass while the notice shows up later by hand, or the suite gets a shared "settled" helper.
- **Focus when another tab deletes the focused widget.** _Deferred 2026-10-29 (spec 2b final
  fix wave)._ A focused grid widget that leaves the grid by undo or another tab's minimize now
  hands focus to its taskbar item (or its title bar after a page swap), but one deleted in
  another tab drops focus to the page, as before. Why: the hand-off has no widget left to
  target, and choosing a neighbour is a separate design question. **Revisit when** cross-tab
  editing gets its keyboard and screen-reader pass, or it's reported.
- **Zoom and pan on charts.** _Deferred 2026-11-04 (step 4 spec 1, the user)._ Changing the
  date range covers looking closer, and zoom needs its own keyboard design. **Revisit when**
  people ask to zoom, or with the Analysis view (Release 3).
- **The worst hour beyond 3 months, or with several places.** _Deferred 2026-11-04 (step 4
  spec 1)._ Daily views show each day's worst hourly average only up to 92 days and for a single
  place (chart, Data table, and CSV): longer or multi-place views would fetch up to 8,760 hourly
  points per place, and overlapping sticks are unreadable. **Revisit if** people ask for it, or
  if sjvair.com adds a daily worst-hourly-average to its summaries (the better fix; tell the
  coordinator).
- **"Stopped reporting" for monitors.** _Deferred 2026-11-04 (step 4 spec 1, builder check)._
  Retired regions get the "stopped reporting" note and "Switch to the replacement", but there's
  no server lookup telling a retired monitor from one that never existed. **Revisit when**
  sjvair.com adds that lookup.
- **Generated widget titles are never cleared.** _Deferred 2026-11-04 (step 4 spec 1 final
  review)._ The map of generated titles (`src/lib/widgets/titles.svelte.ts`) only gains
  entries: an undone delete can briefly show the old generated title until the widget's data is
  ready again, and the map grows by one entry per data widget opened in a session. Why: each
  entry is a short string, and a stale one is replaced as soon as data arrives. **Revisit if** a
  stale title is noticed, or long sessions open many widgets (clear an entry when its widget
  unmounts or is deleted).
- **A widget whose code fails to load has no Retry button.** _Deferred 2026-11-04 (step 4
  spec 1 final review)._ When a widget type's lazily loaded file can't load (offline, a deploy
  replaced it), the widget shows the failure without a Retry; remounting it (minimize and
  restore, switch dashboards) or reloading the page tries again. Why: rare, and a reload is the
  usual fix after a deploy. **Revisit if** it's reported, or with the offline work.
- **A free "last N days" entry for trailing ranges.** _Deferred 2026-10-13._ The Rolling
  method offers presets (24 hours to 12 months) and Custom covers anything else; the
  saved format already holds any amount and unit. **Revisit when** people ask for a
  length the presets lack.
- **Linking widgets**: _deferred 2026-09-28._ (The "Change place" bar on the starter and its
  copies is the narrow form, and "replace place A with place B across a dashboard"
  (`src/lib/places/replace.ts`, built in step 4 spec 6, 2026-11-10) is the mechanism it uses.
  A dashboard-wide place should build on both; design the two together.) First step: a **dashboard-wide place and date
  range** that widgets can choose to follow ("change the county once, everything
  updates"). Later: full **cross-filtering** (e.g. clicking a map region filters a chart and
  calendar; a calendar selection narrows a chart). Both touch the document model, Widget
  Creation, and undo. **Revisit when** pilot or private-preview users ask for it.
- **Closing the place bar can bring up the sync-conflict question.** _Deferred 2026-11-25 (nav and
  place bar spec, final review; the user agreed to park it)._ "Hide place bar" is one
  `replaceDocument` change (as the bar's own "Change place" is), and a whole-document change
  overlaps any change made meanwhile in another tab or device (`changesOverlap`), so closing
  the bar while the same dashboard is edited elsewhere, before they sync, asks "which version do
  you want to keep?". It's a prompt, not lost work, and rare. A narrower change (a `setField`
  path for the bar) would avoid it but touches the change format the server syncs. **Revisit
  if** someone reports the prompt after closing the bar.
- **A "Change place" bar for dashboards not made from the starter.** _Deferred 2026-11-10
  (step 4 spec 6, Task 8)._ "Duplicate for another place" works on any dashboard, but a copy of
  one without a bar doesn't gain one (only the starter and its copies have the bar), so such a
  copy is changed widget by widget afterwards. A dashboard-wide place belongs with "Linking
  widgets" above. **Revisit with** "Linking widgets". _Changed 2026-11-25 (nav and place bar spec): dashboards with
  a bar now have "Change place…" in their ⋯ and right-click menus, and the bar can be closed for
  good. Offering it on any dashboard where most widgets share one place (asking which on a tie,
  as "Duplicate for another place…" does) was considered and left out "for now" (the user); it
  would start the dashboard-wide place that belongs with "Linking widgets". Revisit unchanged._
- **Which widgets "Change place" moves isn't shown anywhere.** _Deferred 2026-11-11 (step 5
  spec 1; the user raised it as a dashboard-wide issue)._ A widget with one place follows the
  bar; a widget with several keeps its own, and nothing tells the person which did what. It
  applies to every widget, not just the Map. Ideas: a toast after the change ("Moved 5 widgets
  to Tulare County. 1 kept its own places.", with Undo), or a "Dashboard place" tag on widgets
  that follow the bar. Why deferred: it's a dashboard-wide design question, outside the Map
  widget. **Revisit at** the first usability testing. _Changed 2026-11-23 (the user, step 6 spec 1): the
  step 6 starter review no longer counts. In the starter every widget with a place, the Map
  included, follows the bar, so the starter can't show the gap._
- **"Duplicate for another place…" in the dashboards list always shows.** _Deferred 2026-11-10
  (step 4 spec 6, Task 8)._ The list's rows don't have their documents loaded when the menu is
  built, so the item can't tell whether the dashboard has a place to replace; when it has none, a
  toast says so after the click (it is hidden on the open dashboard). **Revisit if** people find
  it confusing; the fix is a replaceable-place flag on `DashboardSummary`.
- **More Note formatting.** _Deferred 2026-11-10 (step 4 spec 6)._ Notes allow paragraphs, one
  heading level, bold, italic, bulleted and numbered lists and links. Images, tables, code,
  quotes and more heading levels show as plain text; images would also need CSP and privacy work
  (remote loads from a shared page). **Revisit when** people ask.
- **Nested lists in Notes flatten to text.** _Deferred 2026-11-10 (step 4 spec 6, Task 1
  review)._ The viewer draws one list level; a nested list shows its inner lines as plain text.
  **Revisit if** people ask for nested lists.
- **Lexical is pre-1.0.** _Deferred 2026-11-10 (step 4 spec 6)._ The Notes editor uses Lexical
  0.53.0, pinned exactly (with every `@lexical/*` package), so a minor release can't break
  it unseen. **Revisit at** Lexical 1.0 or on any upgrade (re-run the editor round-trip tests).
- **A content fit applied during an effect flush remounts widgets.** _Deferred 2026-11-10
  (step 4 spec 6, phone Note fit)._ A Note reports its text's height through `FitContent`, and
  the frame applies it to the grid in a microtask. Applied during an effect flush instead, the
  state write re-runs every frame's `{#await loadWidget(type)}` block, remounting the widgets
  (and looping, for a widget that measures on mount). The microtask and the `FitContent` doc
  comment guard against it, but the frame's load block is still fragile. **Revisit when**
  another widget type adopts `FitContent`, or the frame's load block changes (e.g. hold the
  loaded module in state instead of an `{#await}`).
- **"Shorter" on a phone Note grown to fit its text changes nothing you can see.** _Ruled
  acceptable 2026-11-10 (step 4 spec 6 follow-ups)._ Shift+Up, Size ▸ Shorter or the handle
  dragged up shrink the Note's own height (growing starts from the rows shown), but its text still
  needs the rows it shows, so the Note looks the same and the announcement repeats its height.
  The drop still writes the smaller height: an undo step, and a shorter Note on a desktop.
  Starting from the rows shown instead would raise the desktop height on "Shorter". **Revisit if**
  people find it confusing.
- **A Note fitted on a phone can leave a gap under its text.** _Deferred 2026-11-10 (step 4
  spec 6, phone Note fit)._ It grows in whole rows (4 rem plus a gap), so up to about 75 px can
  stay blank under the text. **Revisit if** it looks odd (e.g. finer rows on phones).
- **Crossing the phone breakpoint mid-arrangement can slide widgets on a dashboard with a
  Note.** _Deferred 2026-11-10 (step 4 spec 6, phone Note fit, CI fix)._ The grid watches the
  phone query while some Note has phone rows, which is most real dashboards, the starter
  included (its welcome Note). Then crossing the breakpoint in either direction re-renders the
  grid, which uses up the FLIP's breakpoint jump, so the drop or cancel that follows slides
  every widget instead of jumping. It happens only when the breakpoint is crossed while a
  widget is being arranged (e.g. rotating a phone or resizing the window mid-drag); dashboards
  without a fitted Note are unchanged. A sticky jump (kept until a play that moves something)
  was tried, but a spurious column change at startup then made the first real move jump.
  **Revisit if** someone sees it, or the FLIP's breakpoint handling changes (e.g. tie the jump
  to the arrangement that spans the breakpoint).
- **Step 4 spec 6 review leftovers.** _Deferred 2026-11-10 (step 4 spec 6, per-task and final
  reviews)._ Small things the reviews let stay; the first ones a person could meet:
  - **A task list shows its box and label on separate lines.** `- [ ] c` reads as the text
    "[ ]", a line break, then "c", with no checkbox. Only in a document the editor didn't save
    (the editor writes a typed `[ ]` as `\[ \]`, which is text). **Revisit if** people write
    checklists in Notes.
  - **Link reference definitions show as their source.** `[r]: https://…` stays visible text
    (its `[x][r]` link works when the address is allowed). Showing it is the safe choice.
    **Revisit if** people paste Markdown with reference links.
  - **`safeHref` accepts `https://user:pass@host`.** The link text is the author's anyway, so a
    hostile link can already say anything; the userinfo adds no new power. **Revisit if** links
    get a visible-host cue.
  - **The character counter counts Markdown,** so `**`, `## `, each link's whole address and
    the backslashes that keep typed `[`, `_`, `*`, `\` and the like as text count but don't
    show; "too long" says "Formatting and link addresses count too". **Revisit if** people find
    the count confusing (count visible text instead).
  - **A typed email address with `_` after the `@` doesn't link** (the editor escapes the `_`,
    which ends the address there); it shows as typed, as text. Hostnames can't hold `_`, so no
    real address is affected. **Revisit if** one turns up.
  - **Change place on the starter drops the pick if the hand-off fails.** The session already
    shows its save error and the edits stay queued. **Revisit on** a report. _Looked at in step 6
    spec 1, 2026-11-23: unchanged; the hand-off waits for the monitor types (which never fail the
    wait: an empty list stands in) before it stores anything._
  - **A thrown hand-off on Share gives two failure signals** (the save status and a toast). Only
    on a storage failure. **Revisit if** it happens outside storage failures.
  - **Double-clicking Share opens the dialog twice** (one copy is made). Harmless. **Revisit
    with** the next Share dialog change. _Looked at in step 6 spec 1, 2026-11-23: unchanged._
  - **"Duplicate for another place…" edge cases:** a pick that resolves to `default-place` closes
    silently (unreachable: the picker never offers it), and picking the same place makes a plain
    copy with no feedback (still a correct copy). **Revisit if** someone is confused by either.
  - **Test gaps:** `notes-excluded.test.ts` has no positive control, and `NoteWidget`'s imports
    aren't in the usual order; the `setWidgetData` case in the `replaceChange` tests is muddled;
    axe on "Which place?" runs only in the default scheme and viewport (the spec asks light and
    dark only for the starter, a Note and its editor); a duplicate `toHaveText` in the starter
    e2e; the starter chart layer's days aren't asserted; no browser test for
    `DashboardPicker`'s `afterMenuClose` fix (the e2e that found it covers it). **Add with** the
    next change to each.
- **Step 5 spec 1 review leftovers.** _Deferred 2026-11-11 (step 5 spec 1, per-task and final
  reviews)._ Small things the reviews let stay; the first ones a person could meet:
  - **Some places fit silently, with no note.** A selection with retired or missing monitors, or
    with some regions missing, fits to what it finds. A single unlisted monitor does get a note.
    **Revisit if** someone is confused by a map that shows fewer places than they picked.
  - **No Data Portal test for a failed map pollutant list.** The Data Portal treats `"unavailable"`
    like an empty list, the same as before. **Revisit with** the next change to the Data Portal's
    Map path.
  - **The no-key "Map unavailable" isn't a `WidgetState` card,** and it hides an idle map's
    "Choose a place". Only a build without a MapTiler key shows it. **Revisit with** the next
    change to the widget's states.
  - **The feature list is tabbable under the loading skeleton.** (The legend toggle's missing
    `aria-controls` is fixed: the "Legend" header that folds it at any width, 2026-11-23.) **Revisit with** the next accessibility pass on the map.
  - **eslint is a runtime dependency** through `@maptiler/sdk`'s `eslint-plugin-compat`. The
    license check passes and nothing is bundled. **Revisit when** raised upstream with MapTiler.
  - **Code and type gaps:** `isNowShaped` doesn't check a Map draft's pollutant (the widget
    guards it); the Pollutant group is empty while the list loads; `now.ts` has a long doc
    comment and an `eslint-disable`; `messages.ts` casts params to `never`; the `RegionType`
    cast; maps don't share a region fetch in flight; the two-frame fit wait
    isn't cancelled on unmount. **Fix with** the next change to each file.
  - **Test gaps:** no test that `addWidget` passes the doc (the registry tests register types
    globally); the abort-rethrow branch of `mapPollutants` has no test; `start.test.ts` builds
    docs with `as unknown as` casts; the browser test's absent-note check; the messages coverage
    loop checks only `count`; no test that a failed region fetch isn't cached; `points.test.ts`
    indexes `widgets[1]`; the loop test doesn't assert the title, and it uses
    `setTimeout(500)`. **Add with** the next change to each.
  - **E2E gaps:** the "fullscreen keeps the map" identity check is weak; the fixme tests use
    `waitForTimeout`; stubbed MapTiler 404s are ignored; `reuseExistingServer` may reuse a
    preview built with the real key; the WebGL probe falls back to webgl1. **Add with** the next
    change to `e2e/map.spec.ts`.
- **Step 5 spec 2 review leftovers.** _Deferred 2026-11-12 (step 5 spec 2, per-task and final
  reviews)._ Small things the reviews let stay:
  - **Monitor-place tiles each fetch the whole Valley's current list** under their own key and
    filter client-side (`data/monitors.ts`); keying by entry type would share one request.
    **Revisit when** a dashboard has several monitor-place maps, or in a performance pass.
  - **Small behaviours kept:** `serverScale` falls back to the monitors meta for unknown datasets
    (guard on air-quality); `mapMetadata.entryType` reads the catalog only (no scale fallback);
    `monitorsUnavailable` is written inside a now-client fetch; the HMS cache key's date is fixed
    when resolved (harmless: the fetch asks for the server's today); the raw "air-quality" id is
    the fallback section label without a catalog; the e2e point test has a 3 s hard sleep
    (MapTiler's metrics timer). **Fix with** the next change to each.
- **Step 6 spec 1 review leftovers.** _Deferred 2026-11-23 (step 6 spec 1, per-task reviews)._
  Small things the reviews let stay:
  - **The starter Map E2E skips Firefox entirely** (T4-a), though its geometry checks don't need
    WebGL. **Revisit with** the next change to `e2e/starter.spec.ts`: run the geometry part on all
    three engines.
  - **The starter Map's full-width check is "more than 85% of main"** (T4-b), which is loose.
    **Tighten with** the next change to that test.
  - **A nit in the Lighthouse script** (T5-a): `signedInProfile`'s doc comment sits above the
    `SignInFailure` class, and the header comment has a line over 100 columns. **Fix with** the
    next change to `e2e/lighthouse/`.
  - **The load-when-near test never unregisters its fake types** (T6-a). **Fix with** the next
    change to `load-when-near.browser.test.ts`.
  - **`OnScreen` observes the implicit root, not `root: document`** (T6-b), so a dashboard
    embedded in an iframe would clip the 200 px margin that starts a Map's code loading. No iframe
    embed is planned. **Revisit if** an iframe embed is planned.
  - **A phone test reads the Map's title at a fixed index** (T6-c: `PHONE_TITLES` relies on
    `MAP_INDEX` being 4). **Fix with** the next change to the starter's layout or that test.
  - **A generated Map title joins its notes two ways** (T6b-a): the generated branch uses
    `sentence_join`, the typed-title branch `map_label_marks_hidden`, so the two could drift.
    **Revisit with** the next change to `map-title.svelte.ts`.
  - **A default-zone E2E flake: "Show as Chart from a Map with schools notes them left out"**
    (T6b-c). It flaked in a default-zone run and passed when run alone (twice). _Not reproduced
    2026-12-16 (flake fixes on `feature/hpi`):_ CPU throttling at 4x and 8x, 200–2000 ms delays on
    every endpoint and two whole default-zone runs of `map.spec.ts` (98 passed) never failed it. The
    only failure came from adding 2 s to every request, which ran the school's area lookup past the
    5 s check: a slow network, not a lost click. **Why open:** a fix without a reproduction would be
    a guess (the user, 2026-12-16). **Revisit if** it fails again: the failure's output (and, in
    Firefox, its trace) is the evidence to start from.
- **WebKit's worker CSP violations aren't seen by the check.** _Deferred 2026-11-23 (step 6 spec 2,
  ruling T2-b)._ Playwright's WebKit exposes no worker CSP event and no worker console message, so
  the CSP walk can't see a violation raised inside a worker there. Workers are covered on Chromium
  (through CDP Audits) and on Firefox (through the console). The worker self-test in
  `e2e/csp-walk.spec.ts` is `test.fixme` on WebKit. A WebKit-only violation would go unseen; the Map's
  worker code is the same across engines. **Revisit if** Playwright's WebKit exposes worker CSP
  events, or if a code path that runs only in WebKit workers appears.
- **Lazy parts the CSP walk doesn't open.** _Deferred 2026-11-23 (step 6 spec 2, final review
  Important 3)._ The walk opens each widget type, the menus' dialogs, Help's privacy page and Clear
  my data, Restore an earlier version, Sign out's question, a CSV download and a calendar's "Open
  these days in a chart" on both targets, and Move to account and the downsample worker (a raw-only
  PM10 fixture) on the fakes. Left out:
  - **Which place** (`WhichPlaceDialog`): it asks only when a dashboard's widgets tie between places
    and no widget shows the place bar's place, which a walk step can't make without fixture places.
    On the fakes, `e2e/starter.spec.ts`'s tie test opens it under the contract CSP.
  - **The threshold watcher** (`ThresholdWatcher`): it loads once a dashboard is watched, which
    needs an alert level and the notifications permission. On the fakes, `e2e/thresholds.spec.ts`
    loads it under the contract CSP.
  - **Move to account on the stack:** it needs the stack's session signed out and back in (a
    logout and a login), which the stack run doesn't do.
  - **The placeholder widget** (an unknown or not-yet-loaded type's frame): nothing in the built
    app shows it on purpose.

  **Revisit if** one of these changes how it loads (a new chunk, a new worker or a new host), or
  if a walk step can reach it without fixture data.

- **Step 6 spec 2 review leftovers.** _Deferred 2026-11-23 (step 6 spec 2, per-task reviews)._
  Small things the reviews let stay:
  - **The eval self-test's predicate is a little loose** (T1-m1): any `script-src*` violation whose
    sample is "eval". **Tighten with** the next change to `e2e/csp.spec.ts`.
  - **A redundant `{ auto: false }`** (T1-m2) in `e2e/fixtures.ts`. **Remove with** the next change
    to that file.
  - **The zod-import-ban test may be slow, and a template-literal `import(`zod`)` isn't caught**
    (T1-m3). **Revisit with** the next change to the ESLint zod rule.
  - **Violations after a watched context closes can be lost** (T1-m4). Inherent to the watch.
    **Revisit if** a violation is ever seen to slip through.
  - **A step's route check can be met by the step before it** (fix wave 3 review, minor 2). The
    walk records the page's navigations from the moment a step starts, so a redirect the previous
    step set off that lands late (after its network went idle) counts for the next step. If the
    next step claims that route and never goes there itself, the check passes when it shouldn't.
    It can only pass wrongly, never fail wrongly, and needs a late redirect onto exactly the route
    the next step claims, which is unlikely, so it's left. **Revisit with** the next change to the walk's route
    checks (for example, wait for the URL to settle before a step starts, or count only
    navigations the step itself started).
  - **The stack run has data needs:** the show-in step needs at least one monitor row, the
    share-link step needs sync, and the csv-download step needs the first calendar to have data
    (T2-m6; failures say so). **`previewEachType` times out if a Show as
    choice renders no preview or is disabled** (T2-m8). **Failed CDP sends are swallowed silently**
    (T2-m9). **A worker started from inside another worker isn't watched** (T2-m10). **Revisit
    with** the next change to the walk or the stack run.
  - **Sign-in and header-check violations are labeled with the first walk step** (T3-m1), **the
    per-step summary prints only if the walk completes** (T3-m2), **and Sentry is detected by
    hostname only, so a same-origin tunnel wouldn't be seen** (T3-m3). **Fix with** the next
    change to the stack run.
  - **A read-only `arrangeBy` no longer closes the menu** (T4-m2). Unreachable today: the Move and
    Size items are disabled on a read-only dashboard. **Fix with** the next change to `arrangeBy`
    in `src/lib/actions/widget.ts`. _Looked at in the final review's fixes, 2026-11-23: the stale
    comments (T4-m1) were fixed there; this one left, being unreachable._
  - **Export after a failed hand-off adds no toast of its own** (T5-m2); the starter's save error
    from step 6 spec 2 task 4 shows. **`duplicateSource`'s `doc` is null for the starter, so the
    starter doc is built twice** (T5-m3). **The tie test doesn't assert two candidates remain**
    (T5-m4: add `expect(placesToReplace(...)).toHaveLength(2)`). **Fix with** the next change to
    `src/lib/actions/dashboard.ts` or its tests.
  - **The setter path could discard a just-kept starter if the current one is another kept
    starter** (T7-m2). Unreachable today. **Revisit with** the next change to the starter claims
    in `src/lib/store/app.svelte.ts`.
  - **Opening a starter widget in the Data Portal: `starterPlace` and `resetCount` dependencies are untracked**
    (T8-m2, likely unreachable; _looked at in the final review's fixes, 2026-11-23, which changed
    `GetData.svelte`'s Save: left, still unreachable_); **the Edit-data-on-the-starter tests that check the page stays
    where the person went use a `setTimeout(200)` negative check** (T8-m8, and the two the final
    review's fixes added beside it: nothing observable changes when the page rightly stays);
    **`air-quality-section.browser.test.ts` (about line 58) has an implicit any that
    `npm run check` misses** (T8-m5, pre-existing). **Fix with** the next change to each file.
- **The startup chain keeps LCP over 2.5 s on a throttled phone.** _Deferred 2026-11-23 (step 6
  spec 1, the Lighthouse check; the user: revisit at go-live)._ The LCP element is the welcome
  Note's text. It waits for the app chunk (188 KB gzipped) to download and run its startup
  tasks, so LCP is 5.4 s with gzip and 8.6 s uncompressed on the fakes, and the same without the
  Map (5.3 s and 8.7 s). The local stack's saved dashboard had 10.35 s. Compressing the uploads or
  loading the Map later doesn't fix it; a smaller first chunk, or painting the Note before the
  rest of the app runs, might. Numbers and the chain's timings:
  `docs/reference/lighthouse-2026-11-23.md`. Since 2026-11-25 (`where-empty`, the user's new
  starter layout) the starter's Map is second, above the fold on every screen, so its code loads
  up front again: the 2026-11-23 "Map fetched up front" numbers are the ones that apply; re-measure
  at the revisit. **Revisit** shortly after launch (the user, 2026-11-23: launch doesn't wait for
  it; it was "at go-live").
  _Looked at 2026-12-08 (the welcome tour, on the E2E fakes, DevTools throttling, median of 3;
  gzip / uncompressed):_ first visit LCP 5.53 s / 9.43 s, saved dashboard 5.43 s / 8.96 s, CLS
  0.109, with the tour; 5.44 s / 9.26 s and 5.30 s / 8.89 s, CLS 0.109, on the same day without
  it (`237ffac`). The tour adds about 0.1 to 0.2 s of LCP (1 to 3%, near the run-to-run spread; TBT
  was lower, 372 and 332 ms against 536 and 499 ms gzipped) and 5 KB of script. The 2026-11-23
  "Map fetched up front" numbers (5.37 s / 9.14 s, CLS 0.055) are older: the starter's layout
  changed since, probably why CLS had already doubled before the tour (not measured). LCP still
  misses 2.5 s, as it did.

- **Additional widget types.** _Deferred 2026-09-23 (IDEA.md Q8)._ Brainstormed but not in
  the first-release widget set (see `ARCHITECTURE.md` → "Widget catalog"). **Revisit
  when** the first-release widgets ship, or a specific audience asks for one. The list:
  - **Rankings**: worst-N monitors/regions right now, with sparklines.
  - **Days-per-level stacked bars**: by month (widget form of starter analysis #1).
  - **Range bands chart**: mean + p25/p75/min/max bands from summaries.
  - **Pollution rose**: pollutant by wind direction/speed from CIMIS stations.
  - **Region comparison bars**: regions ranked by mean over the date range.
  - **Smoke & fire map preset**: map widget + HMS plugins.
  - **TEMPO satellite layer**: NO₂/O₃ raster overlays. Needs SDK wrapper + a raster map
    plugin.
  - **Pesticide notices**: upcoming/recent SprayDays applications near a place (list or
    timeline).
  - **Monitor health**: QA/QC scores and sensor agreement (research).
- **Chart axis numbers aren't tabular figures.** _Deferred 2026-11-04 (step 4 spec 1, Task 11)._
  uPlot draws its axes on a canvas, and canvas text can't turn on font features, so Inter's
  tabular figures (`tnum`) aren't used there; value-axis labels are right-aligned, so they still
  line up at the right. The readout, keys, and table are HTML and use `tabular-nums`. **Revisit
  if** the axes look uneven in testing (then draw the axis labels as HTML, or bundle a font face
  with tabular digits as the default).
- **A fifth place's partial dot isn't hollow.** _Deferred 2026-11-04 (step 4 spec 1, Task 11)._
  The fifth series' marker is a cross, which has no fill to leave out, so its partial (today so
  far) point looks like any other; the readout still says it's incomplete. **Revisit if** five-
  place charts are common, or when the series markers are reviewed.

- **Air monitors' temperature and humidity as Data Portal overlays.** _Deferred 2026-11-05 (step 4
  spec 3)._ They stay unsummarized on the server (raw readings only), so the weather summaries
  work (CIMIS stations only) doesn't bring them. **Revisit if** the server summarizes them, or a
  raw-only overlay is wanted.
- **Fires near a place or per day, TEMPO, and emissions series in the Data Portal.** _Deferred
  2026-11-05 (step 4 spec 3)._ None has a per-place time series today: TEMPO isn't in the SDK,
  and emissions are yearly snapshots. **Revisit when** a widget needs one of them, or the Map
  widget (fires) is built.
- **An overlay on its own.** _Deferred 2026-11-05 (step 4 spec 3); updated 2026-11-07 (step 4
  spec 3b)._ Number layers (a temperature-only chart, pesticide use alone) are done in spec 3b.
  Level layers alone (smoke days, no-burn days) still can't make a widget or a CSV: the reason
  shows. Spec 5's calendars kept to pollutants, so this waits on "Other data in the calendars"
  (under Widgets). **Revisit with** that item.
- **Wind direction in the Data Portal.** _Deferred 2026-11-07 (step 4 spec 3b)._ It's raw-only, and a
  compass bearing is circular (a line jumps between 359 and 0). **Revisit if** the server
  summarizes it (a prevailing direction), or someone asks for a wind rose.
- **"Every measurement" for weather.** _Deferred 2026-11-07 (step 4 spec 3b)._ Weather offers
  no raw level: "Data resolution" lists Hourly and coarser, and the raw CIMIS readings (with their
  dew point and soil temperature `*_f`/`*_c` fields) aren't offered. CIMIS readings are hourly,
  so Hourly shows the same values, and raw rows carry no `value`. A small narrowing of the spec
  ("read the °F field when Every measurement is chosen"). **Revisit if** someone asks for the
  raw CIMIS readings, or the server adds `value` to them.
- **Pesticide breakdowns** ("top chemicals, products or crops here", by method, biggest
  movers). _Deferred 2026-11-07 (step 4 spec 3b)._ Needs a ranked-list widget and a server
  breakdown endpoint. **Revisit when** a later step adds ranked-list widgets, or users ask.
- **The school "within about a mile" pesticide block, and buffer or radius.** _Deferred
  2026-11-07 (step 4 spec 3b)._ Server-side deferrals (the coordinator records them). The
  dashboard side (a school uses its ZIP, then city, then county) **revisits when** the server
  adds a location place.
- **Choosing a weather station per place or per layer.** _Deferred 2026-11-07 (step 4 spec
  3b)._ One station per Weather section, and the choice shows only for one place (rain from two
  stations, or a station for each of several places, can't be asked for). **Revisit if**
  researchers ask to compare stations.
- **One chart row per place (small multiples) for overlays.** _Deferred 2026-11-05 (step 4 spec
  3)._ When a Chart's places fall in different forecast zones, the Chart's "Overlay for" choice
  picks which place's overlay it draws (the Data table and CSV have every place's). **Revisit
  when** users ask to compare overlays across places, or with spec 5's chart work.
- **The Data Portal's Detail limits are estimates.** _Deferred 2026-11-05 (step 4 spec 3, Task
  9)._ "Data resolution" (a closed section in the Data Portal's left column) greys out levels using guessed
  limits: places × periods over 50 000 blocked, and 720 raw readings a day per place. No level
  has a range cap of its own: the server's 31-day cap is per request, and the adapters ask a
  month (or 31 raw days) at a time
  (settled in the final review). **Revisit after** real use, or when the metadata gives reading
  intervals. _Reworded in step 6 spec 3 (2026-11-24): "More options" is gone; the limits are
  unchanged._
- **A possible bug in the custom date range picker with the year calendar.** _Noted
  2026-11-09 (the user, after spec 5)._ The user saw what looks like an error when choosing a
  custom range of 8/10/24 to 10/09/24 (read as Aug 10 – Oct 9, 2024) while the year calendar
  (the contribution calendar, `calendar-contribution`) was shown. Not investigated yet: the
  exact symptom and the cause are unknown. **Revisit when** the user picks it up (they said "we
  will revisit this later"): reproduce with that range on a year calendar in the Data Portal first.
- **Step 5 spec 7a review leftovers.** _Deferred 2026-11-22 (step 5 spec 7a, final review)._
  Minor; none affects what ships. **Fix with** the next change to the code around each:
  - E2E documents are hand-written types (`DocWidget`, `SharedDocument`): derive them from the
    documents schema.
  - The arranging test's `frame.animate` patch is never restored.
  - Test-only `as Layer` casts (`input.test` selection and filters, `heat.test`).
  - `replace.test` has no assertion that a widget with no Where is left alone.
  - The toolbar's Pollutant group code path is dead: remove it with the next toolbar change.
  - `snapshot/monitors.ts` `scopeRequests` makes a second valley-wide request for searched ids.
  - The `air-quality.test` "series only for ticked types" test relies on the server's filtering.
  - "Also change N" counts before the pick.
  - The map-widget test's `setTimeout(100)` negative check.
  - The Map title reads label-only briefly while the area name loads.
  - `NamedKind` is declared after its use.
  - `pickedData` drops a monitor with no note.
  - `toNowDraft`'s air-quality-overlay monitors path is untested.
  - `MonitorsControl` skips `addRecent` on an unchanged selection.
  - The widget-state test's reset is incomplete.
  - `fromRangeDraft` rebuilds the draft from four fields.
  - The pre-catalog now-type "alert" note path is unverified.
  - `show-as.test` depends on its `ranged` list.
  - `toMapDraft`'s `noPollutant` checks the first air-quality layer only.
  - ChartWidget's `drawn` comment wrap.
  - An unreachable `throw` in the weather adapter's `fetchEveryStation`.
  - `map.spec`'s `types.all()` could read a partial list.
  - `get-data.spec`'s columnheader count is brittle.
- **`getMonitors` has no type option.** _Deferred 2026-11-22 (step 5 spec 7a, final review)._ The
  Map on Now filters monitor types in the dashboard (decision 35), after loading every monitor.
  **Revisit when** the SDK adds a `type` option to `getMonitors`: filter on the server then.
- **Data Portal review leftovers.** _Deferred 2026-11-05 (step 4 spec 3, final review)._ Small
  things the review let stay, each rare or harmless today:
  - **A forecasts 404 gives an empty series, not "unavailable"** (Task 5 ruling): `fetch` can't
    return unavailable per place, so "this place isn't covered" reads the same as "no forecasts
    yet". **Revisit if** users ask, or the server says which it is.
  - **One month's 404 drops every month** of that place's forecasts (it assumes a 404 means the
    region, not the dates). **Revisit if** the server ever 404s for a date range.
  - **A failed overlay can't be retried on its own:** Retry also refetches the main layer's
    levels (the shared `#levelsTry`). **Revisit if** overlay failures are reported.
  - **The overlay legend's highlight matches level keys across overlay lanes.** **Revisit
    when** two overlays share level keys.
  - **Overlay rows carry the main place's columns**, not the zone or region the value came from
    (by design: "a column per place"). **Revisit if** researchers want the source zone's id.
  - **The draft's debounce timer is module-level, shared across spaces.** **Revisit if** a
    draft is lost on a space switch.
  - **A `?type=` override keeps Chart options on a Data table draft** (harmless; Show as does
    the same by design). _Looked at in step 6 spec 3 (2026-11-24): calendars now have a "Calendar
    options" section, but the level line kept across Chart and calendar is the same one, kept by
    design; the Data table still has no options, so a kept threshold there stays unused and
    harmless._ **Revisit when** the Data table gains options of its own.
  - **Dashboard size measures the whole view's width,** so a wide `defaultSize` may clip.
    **Revisit with** spec 5's wider types.
  - **Rare storage failures when adding:** a failed starter hand-off keeps the add queued (a
    retry adds two widgets), and `createBlank` followed by a session-open failure leaves an
    empty dashboard. **Revisit if** reported.
  - **Opening a widget in the Data Portal, edges:** a replayed size clamp overwrites a concurrent move (last wins); Back
    while dirty flickers the URL, and a second Back while the dialog is open isn't handled; a
    dataset gone entirely shows no "Choose another" (⋯ Open in Data Portal still works); the
    unknown-widget page links only to "Your dashboards". **Revisit if** reported, or with
    sv-router's next `blockNavigation` change.
  - **Two `regions/meta` fetches** (the resolver's and the directory's), and `regionsMeta()`
    adds a `.catch` per call (harmless). **Revisit if** request counts matter.
  - **The Add widget list is built twice** (`src/lib/actions/dashboard.ts` and
    `AddWidgetButton.svelte`). **Revisit when** a third caller appears.
  - **The Data table shows an AQI forecast's level, not its number** (the CSV has the number in
    `mean`). Showing "Moderate (72)" needs a wording choice and the value in `TableRow`.
    **Revisit when** the new strings go to the user with the PR, or someone asks for the number.
  - **Test gaps and one duplication** (the user kept these 2026-11-06 out of the review's
    eight nits): no test pins the Add widget menu's order (data types first) or `typeBlock`
    with no layers; the Chart's "borrowed place" test doesn't prove the overlay asked for the
    main layer's place, and nothing tests an overlay whose levels fail to load; opened on a
    widget, the Data Portal repeats `DashboardPage.svelte`'s fetch-a-server-only-dashboard steps and its not-found
    markup (`src/routes/GetData.svelte`), so the two can drift. **Revisit when** those files
    are next touched (the duplication first: a shared helper and not-found component).
- **Data Portal layers review leftovers.** _Deferred 2026-11-07 (step 4 spec 3b, final review)._
  Small things the review let stay, each rare or harmless today:
  - **With the catalog down, `mainLayer` falls back to the first layer with an entry type,**
    which can be a level layer, so the place picker could write places onto an overlay.
    **Revisit with** the next place-picker change.
  - **The weather station fallback from ZIP to city is untested** (when the first region key
    has no stations). **Revisit at** the next weather adapter change.
  - **Smoke chunks are fetched with `Promise.all`** (not `runLimited`), and a 404 on one chunk
    drops that place's whole smoke series. **Revisit if** multi-year smoke ranges become common
    or users report missing smoke.
  - **Pesticide filter labels are fetched in the same `Promise.all` as the data,** so a
    transient meta failure fails the fetch (Retry), and an id removed mid-session can loop on
    Retry instead of showing "filter gone". **Revisit if** seen.
  - **The last covered pesticide month is marked complete** even when coverage ends mid-month.
    **Revisit when** coverage stops being month-aligned.
  - **Main-chart month bars are centred on the month's start,** while strip bars span
    `[start, next)`, and a strip's value axis counts points outside the visible range.
    **Revisit in** the next chart design pass.
  - **The pesticide empty text is keyed on the dataset id** in `ChartWidget` and `DataTable`.
    **Revisit when** a second dataset needs its own empty text (then the adapter supplies it).
  - **The category checkbox at `CATEGORIES_MAX` is disabled without a visible reason**
    (unreachable today: 6 categories are in use). **Revisit if** the server has more than 10
    in-use categories.
  - **Pesticide layer rows are keyed by index:** after Remove, a neighbour's open "Filters"
    and typed query shift rows. **Revisit if** layers get stable ids, or users report it.
  - **The filter search shows an empty input when a saved id's name lookup fails** (the layer
    itself shows "filter gone"). **Revisit with** the next picker change.
  - **The Data table's note for an unavailable number overlay doesn't name the layer** (it reads
    "A filter this widget uses is no longer available."), so with two number overlays it's
    unclear which one it means. The Chart shows it in that layer's own strip. **Revisit with**
    the next Data table change, or if users report it.
  - **Missing `layers.ts` unit tests** for removing a middle layer, and for removing the
    pollutant when the next number layer is a pesticide layer. **Add with** the next
    `layers.ts` change.
  - **No smoke e2e coverage:** the `hms` fixtures are there, but the e2e catalog has no
    `hms-smoke`. **Revisit at** the next smoke change.
- **Other data in the calendars** (weather, smoke days, pesticide use, forecasts). _Deferred
  2026-11-09 (step 4 spec 5, the user: "keep it to air quality and defer the rest")._ Each kind
  needs its own daily figure named in metadata (as `daily_statistic` does for pollutants), and
  coloring for scales without levels (temperature); a "smoke day" at a point or school needs an
  area rule; pesticide use is monthly; forecasts must not be confused with measured days. The
  calendars read their datasets and day figure from the type and metadata, so adding one is
  registration. Smoke days (HMS, one category per day with levels) are the likely first.
  **Revisit when** someone asks for a non-pollutant calendar.
- **The Chart's worst hour could use the server's `max_1h`.** _Deferred 2026-11-09 (step 4 spec
  5)._ The Chart computes each day's worst hourly average in the browser from hourly summaries
  (`src/lib/data/worst-hour.ts`, up to 92 days, no completeness rule). The server's daily
  `max_1h` (SDK 5.0.0-beta.8) could replace it and save the hourly fetch, but it's only published
  for 1-hour scales and is null on incomplete days, so the Chart's meaning would change. **Revisit
  when** beta.8 is pinned and the Chart's daily view is next touched.
- **The Data table's column for the day's figure.** _Deferred 2026-11-09 (step 4 spec 5, builder
  check)._ The calendars' CSV gets the figure that colors a day and whether it was rated; the
  Data table still shows the daily mean, which for ozone, NO2, SO2 and CO isn't the colored
  number. **Revisit when** the Data table is next touched, or a screen-reader user needs the
  figure in the table.
- **Several places in one calendar** (a row of calendars per place). _Deferred 2026-11-09 (step
  4 spec 5)._ One place keeps cells readable, and `maxPlaces: 1` greys the calendars out for a
  multi-place draft. **Revisit if** people ask to compare places day by day.
- **Dragging across days by touch.** _Deferred 2026-11-09 (step 4 spec 5, Task 8; Ruling 12)._
  A swipe over a calendar scrolls the widget (the month calendar stacks months on phones and
  needs it), so a touch drag doesn't extend the selection. Touch already has a full alternative:
  tap a day, then tap another to select the days between (the range-picker pattern every pointer
  uses); a mouse can also drag or Shift-click, and the keyboard uses Shift+arrows. A
  long-press-then-drag (like the title bar's lift) would add touch dragging without taking the
  scroll. **Revisit if** phone or tablet users find tap-tap slow for long ranges, or ask to drag.
- **Calendars review leftovers.** _Deferred 2026-11-09 (step 4 spec 5, per-task reviews and the
  final review)._ Small things the reviews let stay; the first ones a person could meet:
  - **The narrowest month calendar scrolls.** At 3 columns and the default height the legend wraps
    to four lines, so the last week sits below the fold (the default 4 columns fits). **Revisit
    if** people use the month calendar that narrow, or with the next legend change.
  - **A saved selection the range has moved past stays saved.** "This month" on the 1st no longer
    shows last month's days (and no longer offers "Open these days in a chart"), but the stored
    `timeSubRange` stays until the next selection replaces it, and Escape can't clear what isn't
    shown. Harmless, but a shared copy carries it. **Revisit if** it confuses anyone, or with the
    next selection change (clear it on the next pick, or when the range moves).
  - **The tooltip holds while the pointer is on it** (WCAG 1.4.13, final review M8). It lets clicks
    through, but moving the pointer across it (say up a column) keeps the first day's tip until
    the pointer leaves the tip's box. **Revisit if** that feels sticky in the year calendar.
  - **Leaving the grid with the pointer clears a tooltip the focused day was showing.** Moving
    focus brings it back. **Revisit with** the next tooltip change.
  - **The year calendar scrolls back to the latest week at midnight** (its range moves). **Revisit
    if** someone scrolled back loses their place.
  - **The live region can announce a selection again when its values refresh,** at most hourly
    (the summary poll) and only while the selection includes today. **Revisit if** screen-reader
    users find it noisy.
  - **Small month cells drop the words for days that aren't rated** (Not rated, No data so far):
    the number shows, and the name and tooltip carry the state. **Revisit if** people miss it.
  - **Selected days are named ", selected" with no `aria-selected`** (chosen in Task 8 so the state
    reads with the rest of the name; not yet tried with screen readers). **Revisit at** the manual
    screen-reader pass.
  - **The year calendar's patterns are drawn in full ink** (the user's visual review is pending).
    **Revisit with** that review.
  - **Switching a calendar whose range is exactly "Last 30 days"** (the app default) to the other
    calendar gives it the new type's default range, as an untouched range would (Ruling 9's
    `wasDefault`). **Revisit if** someone loses a chosen 30-day range that way.
  - **The Data Portal keeps one note slot:** a range note replaces an earlier conversion note.
    **Revisit if** both are needed at once.
  - **`moveFocus` assumes the selectable days run first ≤ last.** Today a range with no selectable
    day (all still to come) sets `selectable: null`, so the grid never calls it then. **Revisit
    if** `selectable` is ever built another way, or with the next keyboard-navigation change (add
    the guard and a test).
  - **Code tidying:** the hardcoded ring widths in the selection shadow (token discipline, low
    risk), the year calendar's `pt-5.5` label offset, the `$derived.by` comment in
    `calendar-data.svelte.ts` stating a cause as fact, the `hidden: 0` that wants a comment, the
    `export *` at the bottom of `format/index.ts`, `final` copying `is_final` without a boolean
    check (the SDK types it), and open-day loaders built for non-figure requests (cheap closures).
    **Revisit with** the next change to each file.
  - **Test gaps:** `daysInclusive` across spring-forward and with start after end, an all-null
    column, six-row months; `ratedForCount`'s positive cases, pending and today days in a summary
    fixture, the `unrated` doc comment, duplicate same-date points (the later wins); a selection
    after a range change; Home/End/Page Up/Page Down, drag and Shift-click in the year calendar's
    weeks layout; the cross-widget patterns on-again check and the misnamed "a fresh space starts
    with patterns on" test; races and midnight rollover in the calendar data; real (not synthetic)
    drags, including a release outside the grid; Escape's `stopPropagation`; the Data Portal keyboard
    Show-as test (loose), its weather case using census, and the span reason; the adapter's bulk
    all-places path, figure at non-day resolutions, with `worstHour`, and the client carrying
    `figure` (was `dailyFigure`); an open-days call failing the whole query (deliberate: no partial
    data), a monitor with no published processor, the bulk memo across units, and a yesterday-only
    open row; the e2e's hard-coded ZIP 93721 and its empty bulk-monitor open route. **Add with** the
    next change to each.

- **Hiding activities on the "Can we go outside?" card.** _Deferred 2026-11-08 (step 4 spec 4,
  brainstorm)._ The card shows all four school activities compactly (layout B); a way to hide
  the ones a school does not have was offered and left out. **Revisit if** schools ask to hide
  activities.
- **Now widgets review leftovers.** _Deferred 2026-11-08 (step 4 spec 4, per-task reviews)._
  Small things the reviews let stay; the first ones a person could meet:
  - **A failed `setNotifyEnabled` write is not handled:** the Notifications switch should revert
    and say so. **Revisit if** storage write failures are reported.
  - **The now client reports a throwing listener with `console.error`,** not
    `platform().errors` as the project rule says; its subscribe-time and `changed()` listener
    calls are unguarded. **Revisit with** the next now client change.
  - **A failed watcher chunk load retries only on the next dashboard or watched-set change.**
    **Revisit if** seen on flaky connections.
  - **The Forecast strip's Where list is filtered to PM2.5 monitors** (coverage unconfirmed), and
    a names-only Data widget runs a 30-day query. **Revisit** when coverage is checked, or if
    seen.
  - **Air Alert dates are evaluated at fetch time,** so the banner can be stale across midnight
    until the next hourly poll; a heat score with an unknown level reads "No heat score today".
    **Revisit if** seen.
  - **The Chart threshold label on the canvas is not accessible text** (the key item under the
    chart is). **Revisit with** the chart accessibility pass.
  - **Unit-test gaps:** re-arm through the watcher and after firing, `decide` with a threshold
    missing from the scale, the alert banner's timestamp bounds, a retired-school tile, and
    `convertToNow` edit-during-load. **Add with** the next change to each.
  - **A live stack check of a PurpleAir tile at `ok` ("60-minute average") did not run;**
    browser tests and `e2e/current.spec.ts` cover it. PurpleAir's alert series is PM2.5
    `PM25_UnivariateLinearRegression`, and the local stack has no trained calibrations (no rows
    with that processor, and no calibration rows). So every local PurpleAir alert row reads
    `no_data`, even though raw and `PM25_EPA_Oct2021` data are current. **Revisit** when the
    local stack has a trained linear calibration, at the first check against production after
    the develop deploy, or before step 4 merges into `main`.
  - **While a tile has fallen back from the alert value to hourly averages** (the alert request
    failed or timed out), a crossing can be told up to about an hour late: the watcher skips
    hourly readings older than the last alert evaluation. The tile's mark stays right meanwhile,
    and nothing is told twice. **Revisit if** alert-request failures turn out to be common.

## Alerts

- **Thresholds on the Forecast strip** (tomorrow's category or a no-burn day). _(step 4 spec 4, 2026-11-08)_ Left out
  of spec 4 so the strip stays plain display; Release 2's server forecast rules cover it with
  the dashboard closed. **Revisit with** Release 2's rule UI, or if people ask for an
  in-dashboard heads-up.
- **Toasts or notifications from Chart threshold lines.** _(step 4 spec 4, 2026-11-08)_ Charts only display the line,
  to avoid noise from widgets people are not watching. **Revisit if** people ask to be told
  from a Chart.
- **A minimized untitled card's notifications use the type's name.** _Deferred 2026-11-22 (step 5
  spec 7b)._ Generated titles live only in memory and are set by the mounted component
  (`widgets/titles.svelte.ts`), so a minimized untitled card is never mounted and its notification
  title stays the type label (e.g. "Current conditions") until the card is shown; the body still
  names the pollutant and place. Pre-dates 7b. **Revisit if** someone reports it: work out the
  generated title in a shared helper the watcher can call.
- **A client-side daily "still bad" reminder.** _(step 4 spec 4, 2026-11-08)_ The server's 10 AM reminder is for
  texts; the dashboard tells you once per rise. **Revisit if** people keep a dashboard open all
  day and ask for one.
- **A sub-hourly value for regions.** _(step 4 spec 4, 2026-11-08)_ Regions show hourly averages in Current
  conditions, and Release 2's region alerts use the same. **Revisit if** people find region
  tiles too slow to react.
- **Additional automated-alert sources and targets.** _Deferred 2026-09-24 (alerting
  design)._ First server iteration covers pollutants (monitor/region targets),
  forecasts, and nearby pesticide notices. Deferred: **HMS smoke** over an area
  (density ≥ X), **heat** (CalHeatScore ≥ level), **fire detections** within N miles,
  and **drawn-area / near-a-point targets** (resolved to monitor sets per Q2).
  **Updated 2026-11-05:** the server now has the per-day smoke a smoke alert would read:
  `hms/smoke/place/` (sjvair.com #312) gives the heaviest density and the share covered for
  any place. The alert source itself is still deferred. **Revisit when** the first alert-rule
  iteration ships, or ahead of wildfire/heat season if demand appears.

- **Should hidden monitors be subscribable and send alert texts?** _Deferred 2026-11-08
  (sjvair.com alert current value spec)._ `is_hidden` only hides a monitor on the map. The
  subscribe endpoint accepts hidden monitors, and `periodic_alerts` evaluates and texts them
  like any other. Monitors are usually hidden for a reason, so texting from one may be wrong.
  Changing it alters SMS behaviour and raises its own questions: existing subscribers, whether
  they're told, and refusing new subscriptions. The new `monitors/<id>/alerts/current/`
  endpoint serves hidden monitors so the tile matches the texts. If hidden monitors stop being
  evaluated, it follows on its own. **Revisit before** public go-live, or when a monitor is
  first hidden on purpose while it has subscribers.

- **An opt-in "back to normal" message by email.** _Deferred 2026-10-13._ All channels follow
  the server's escalation-only rules, with no all-clear; the in-app inbox shows when an
  alert eased or ended. An email-only all-clear has no per-message cost and could be
  offered as an opt-in. **Revisit when** users ask to be told when conditions improve.
- **Opt-in quiet hours for alert texts** (e.g. none between 10 PM and 7 AM). _Deferred
  2026-10-13._ The server's escalation logic makes this safe: a held text leaves the user
  "not yet told", so the alert goes out at the next check after quiet hours. It could
  only be opt-in, since smoke often worsens overnight. **Revisit when** people complain
  about night texts, or when the rule UI gains a settings page.
- **Numeric alert thresholds** (e.g. "PM2.5 > 25 µg/m³"). _Deferred 2026-09-24 (alerting
  design)._ First iteration uses level categories only: simpler for community/schools
  and consistent with the level colors shown everywhere. **Revisit when** researchers or
  advocates ask for raw-value alerts; offer as an "advanced" option.

- **Web push for alerts.** _Sequenced as next iteration 2026-09-24._ Reaches desktop
  and Android with the dashboard closed, no per-message cost; iOS only for home-screen-
  installed sites. Brings in the dashboard's **first service worker** (served by Django under `/workspace/`,
  since static files are on another origin; none in Release 1;
  `ARCHITECTURE.md` → "Platform strategy"),
  VAPID keys, and a server push-subscription table. **Revisit when** the first alerting
  iteration (SMS and email, plus the inbox) ships. **Constraint:** the bad-build block list
  relies on a reload always fetching the current build, so this worker must not serve a
  stale app shell. That service worker also enables **in-browser
  self-monitoring notifications on Android/iOS** (desktop-only in Release 1). **Optional
  add-on:** app-shell caching, decided when the worker is built.
- **Remove the legacy subscription endpoints.** _Deferred 2026-09-28._ They remain a
  compatibility layer over alert rules, with usage logged by app version. **Revisit when**
  mobile **and** any sjvair.com pages use the new rule endpoints, **and** legacy usage
  has been near zero for a set period (e.g. 4–8 weeks), or a mobile minimum-version
  prompt guarantees nobody needs them. Removing them doesn't affect anyone's alerts.

## Accounts

- **Gaps in "Add the dashboards made on this browser to your account?"** _Deferred 2026-11-02
  (sync spec 2, Task 10; other tabs' stale lists were fixed in the final review)._ (1) Journal
  records the browser refused to move (quota) stay in the anonymous space; the move reports
  how many (`move-to-account`) but doesn't retry them. (2) Anonymous dashboards whose ids the
  account space already holds aren't offered (the move would replace them), and a space with
  only Recently deleted dashboards isn't asked (there's nothing to count in the question).
  (3) The "Couldn't add the dashboards" toast also shows when the move worked but a step after
  the answer was stored failed (the upload, say); two tabs answering yes at once both move
  (by id, so harmlessly); and a failed move of the "You already have a copy" fingerprints
  leaves them in the anonymous space. **Revisit when** the error report shows stranded
  journal records or failed fingerprint moves, the toast is reported as wrong, or the
  account-space ids start to collide.
- **Sign-out and space-switch rough edges.** _Deferred 2026-11-02 (sync spec 2, Tasks 9 and
  11)._ Identity messages from other tabs can be missed during a remount (the next re-check
  heals it); when "Sign out" itself fails the dialog closes and only a toast explains (not
  covered by a test); an Escape blocked while the dialog is busy drops its request to return
  focus to Sign in; and the sign-out lock is exclusive, so a second tab signing out at the
  same moment waits its turn. **Revisit if** people report a tab stuck in the wrong account,
  a confusing failed sign-out, or lost focus after the dialog.
- **A sign-out dialog that fails to load says only "reload".** _Deferred 2026-11-04 (step 4
  spec 1 final review)._ The sign-out dialog now loads on demand; if its file can't load, the
  sign-out is cancelled and only the generic reload bar shows, with nothing saying the sign-out
  didn't happen. Why: rare (offline or a deploy replacing the file), and the person is still
  signed in, so nothing is lost. **Revisit if** it's reported, or with the offline work (add a
  message that sign-out didn't happen).
- **Returning to the dashboard after sign-up and verification.** _Deferred 2026-10-27
  (Foundations spec 5b)._ A new account still goes sign-up, the "enter your code" page, then
  the profile page. During the preview `/workspace/` is behind `beta_tools`, so only people who
  already have accounts reach it and they use the login page; sign-up from the dashboard is
  first reachable at go-live. The email-only accounts track rewrites sign-up and verification,
  so the return trip is designed once there. Passing `next` to sign-up would skip phone
  verification (`SignupView` sends the person to `next` instead of the code page); doing it
  right means carrying `next` through sign-up and the code page. The dashboard has no "Create
  account" button for the same reason. **Revisit with** the email-only accounts track, and
  **before go-live at the latest**.
- **Account UI in token-mode builds.** _Deferred 2026-10-27 (Foundations spec 5b)._ In a Tauri
  build, or a standalone one on another origin (`VITE_PROD_URL`), the cookie re-check can only
  answer 401 and the relative `/account/login/` link goes nowhere. No such build ships in
  Release 1, and the adapter's `authMode` is always `"cookie"`. **Revisit when** the first
  token-mode build is planned. It needs in-app sign-in (Release 2) and a "no account UI" or
  token-sign-in state in the shell.
- **Shared-computer guest mode.** _Deferred 2026-09-24._ A mode (e.g. enabled by a
  teacher-distributed `?guest` link) where nothing persists after the tab closes.
  Current approach: per-account local spaces (sign-out removes them), the browser profile
  as the boundary for signed-out work, "Clear my data", and session-only sign-in. **Revisit when** a school reports shared-device problems (i.e. students share
  one browser profile).
- **Accounts for children under 13** (with verifiable parental or school consent).
  _Deferred 2026-10-13._ It needs consent workflows, record-keeping, and stricter data
  rules. Under-13s use the dashboard anonymously. **Revisit when** a school partner needs
  student accounts, together with class accounts below.
- **Teacher / class / organization accounts.** _Deferred 2026-09-24._ Rosters, class
  dashboards, shared org alerts. Teachers share via links for now. **Revisit when**
  schools ask for managed class use, likely after server-backed live share links exist.

- **Multiple editors on a shared document** (group/co-owner permissions). _Deferred
  2026-09-25; model prepared 2026-09-28: editors would be a separate access table (document,
  user, role); only the owner deletes._ The most plausible real need is a community group maintaining one
  dashboard, taking turns. It works with the existing versioned sync plus automatic
  replay, and needs no CRDT. **Revisit when** community groups or schools ask for shared
  ownership.
- **Real-time co-editing (Automerge or similar CRDT).** _Deferred 2026-09-25._ Automerge's
  core library works over our existing Django HTTP API (it merges in the browser and
  Django stores bytes); its optional `automerge-repo` sync server isn't required. No
  demand is expected: research and school workflows are solo work with handoffs.
  **Revisit when** simultaneous editing is actually requested, or overlap prompts turn
  out to be common. **Note:** adopting it means a one-time conversion of all stored JSON
  documents to Automerge's format, plus reworking `schemaVersion` upgrades as CRDT
  changes.

## Internationalization

- **Translations and language switching.** _Deferred 2026-09-24; narrowed 2026-12-14 to the dashboard's
  part._ The app ships in English but is ready for translation (`ARCHITECTURE.md` →
  "Internationalization"). Left to do here: message files for Spanish, Filipino (tl) and Hmong (hmn); a
  language picker that saves to `User.language` when signed in; keeping cached metadata per language;
  and a formatting fallback for `hmn`, which browsers barely support. Health guidance and alert text
  need a person to translate or review them. **Why deferred:** no translations exist yet, and the
  server's text needs them too. **Revisit when** translators or funding are available.

- **Right-to-left map labels.** _Deferred 2026-11-11 (step 5 spec 1, the user: "we will deal
  with RTL if we end up needing it")._
  - **Meanwhile:** a map tile with right-to-left labels makes MapTiler try to load its text
    plugin from `cdn.maptiler.com`. The CSP blocks that, so those labels draw unshaped and the
    browser sends a CSP report. `check:build` allowlists the host as "library default, blocked
    on purpose".
  - **Plan if needed:** serve `@mapbox/mapbox-gl-rtl-text` (BSD-2-Clause) ourselves as a static
    file, through a map-sdk option for the plugin's address. Never allow the CDN.
  - **Revisit when** the dashboard adds a right-to-left UI language (Arabic, Hebrew, Persian,
    Urdu, Punjabi in Shahmukhi), or right-to-left map labels are wanted.
- **The map's relative times use map-sdk's English default.** _Deferred 2026-11-11 (step 5 spec
  1)._ The map's `format` provider wraps the dashboard's `format` module, except relative time
  ("5 minutes ago"), which stays map-sdk's en-US `Intl.RelativeTimeFormat`, because `$lib/format`
  has no relative-time helper. **Revisit when** `$lib/format` gains one, or with translation.

## UI & UX

- **Empty states tell viewers to use the Data Portal, which they can't open.** _Deferred 2026-12-16
  (the user; found in review on `feature/hpi`)._ `widget_empty_add_layers`, `map_empty_add_layers`
  and `map_empty_add_place` say "…in the Data Portal" on a dashboard (and "…under What/Where" in the
  Data Portal's preview, `isDraft`). A viewer of a live share link (tile options `mode: "view"`) or
  a dashboard opened read-only (`readOnly`, e.g. `"unkept"`) gets the dashboard wording, though they
  have no "Open in Data Portal". The old "…in Edit data" wording had the same gap. Checked in the
  code (`MapWidget.svelte`'s `idleText`, `idle-text.ts`, `RankedWidget.svelte`), not seen on a live
  share link. A fragment share link isn't affected: it saves the person's own copy (`Import.svelte`
  → `saveCopy`). **Why deferred:** the user's call; it needs view-only wording, as the sites' note
  has ("This map has no place, so {layers} can't be shown."). **Revisit when** live share links or
  read-only dashboards get their next change, or someone reports it.
- **The top bar is three rows on a phone.** _Deferred 2026-11-25 (the user, after #77)._ With the
  logo on its own and "Dashboard" and "Data Portal" as ghost-button nav links
  (`src/lib/components/shell/TopNav.svelte`), a phone-width top bar wraps to three rows (`data-dashboard-d4`'s finding). The user saw it in the
  mock-up and chose this layout. **Why deferred:** the user's call; a fix needs a phone top-bar design
  (e.g. folding the right-hand buttons or the nav into a menu below `sm`). **Revisit when** someone
  reports the phone top bar taking too much room, or at the next top-bar change.
- **Command palette (Ctrl+K) and per-action keyboard shortcuts** (beyond undo/redo and
  menu-opening keys, which ship in Release 1). _Deferred 2026-09-23 (IDEA.md
  Q5)._ The shared action registry is designed to feed these. **Revisit when** the action
  registry and the widget "⋯" menus have shipped.
- **Asking before closing the tab or reloading with unsaved changes to a widget in the Data
  Portal** (a browser `beforeunload` prompt). _Deferred 2026-11-05 (step 4 spec 3, "Edit data",
  now the Data Portal opened on a widget; ruled out of scope
  for the task)._ Cancel, Back, forward and in-app links ask "Discard changes?"; closing the
  tab or reloading drops the unsaved edit without asking (the dashboard itself is untouched,
  since nothing is applied before Save changes). sv-router's `blockNavigation` already takes a
  `beforeUnload` callback. **Revisit when** people report losing Data Portal work to a closed
  tab or reload, or when the Data Portal grows long-running edits.
- **Rare read-only dashboards in the Data Portal's "Add to" menu.** _Deferred 2026-11-05 (step 4 spec
  3, Task 10)._ A dashboard saved by a newer build, or one that couldn't keep its original, opens
  read-only, but the dashboard index carries no read-only flag, so the Data Portal's target menu still
  lists it and adding fails with an error toast. Shared dashboards are never offered. **Revisit
  if** it's reported (then put a read-only flag on the index).
- **A toast that appears under a still pointer can stay up forever in Firefox** (svelte-sonner
  1.2.1–1.2.3). _Deferred 2026-11-10 (the Firefox e2e failure on PR #50)._ Firefox fires
  `mouseenter` when a toast appears under the pointer, then `mouseleave` 1px away as the toast
  settles; svelte-sonner's Firefox workaround ignores a leave within 1px of the last position,
  so the toaster stays "expanded" (paused) until the pointer enters and leaves it again. Seen
  after "Add to …" (the "Saved as your own dashboard" toast lands where the pointer was). Why
  deferred: it's in the library, and since toasts now sit above the Data Portal's action bar
  (`toastClearance`) the stuck toast covers nothing the person is using; moving the mouse over
  it and off dismisses it. **Revisit when** svelte-sonner changes that check (report it
  upstream), or if people report toasts that don't go away.
- **Visual and brand design system.** _Deferred 2026-09-14; **scheduled 2026-09-28** as its
  own sub-project before Release 1 step 4 (Foundations builds the theme-token layer it
  plugs into)._ It stays listed here until it ships.

- **Aggregate usage counts** (e.g. which widgets get used; cookieless, never per-person).
  _Deferred 2026-09-28._ Release 1 sends no analytics, only scrubbed error reports.
  **Revisit when** someone needs usage numbers (e.g. for funding reports or prioritizing
  widgets).
- **Context menu loose ends.** _Deferred 2026-10-20 (Foundations spec 1 review); narrowed
  2026-10-29 (step 2, the Move and Size submenus)._ Done in that change: the menu items,
  context, and dropdown state are `$state.raw`, the module-singleton dropdown state has a
  comment, and submenus, disabled items (live and at their limits), `keepOpen` items, and
  separators have tests. Still open: menus have no reduced-motion test (the existing one checks
  a dialog), and whether the Windows Menu key opens the menu twice is unverified (it needs a
  Windows machine). **Revisit in** the first Windows testing pass, or when menus next get an
  animation change.
- **Shell keyboard handling.** _Deferred 2026-10-20 (Foundations spec 1 review)._ The
  text-entry check treats every `input` as text entry; IME composition (`isComposing`) isn't
  skipped; shortcut labels say Ctrl on macOS; `contenteditable` is untested; and the
  undo/redo buttons and shortcuts call `session.undo()` directly instead of the registered
  global actions (the spec has nav controls be views onto actions). **Revisit in** Release 1
  step 4 (its first checkbox or range input), with the command palette (the actions), and
  before translations ship (IME).
- **Read-only dashboards in Recently deleted can't be undeleted by a restore.**
  _Deferred 2026-10-25 (Foundations spec 3, Task 11 review)._ Restoring a backup undeletes
  a stored dashboard that is in Recently deleted through an ordinary edit, and read-only
  sessions (newer or unreadable documents) refuse edits, so such a dashboard is counted as
  kept and stays deleted. The Recently deleted list's **Restore** has the same limit: for a
  read-only dashboard it only shows a toast saying it can't be restored here. **Revisit if** read-only dashboards become restorable or
  undeletable.
- **Dashboard page and list loose ends.** _Deferred 2026-10-20 (Foundations spec 1 review)._
  The delete action's `deletedAt` comes from `new Date()`, not an injected clock; the
  previous `document.title` lingers while a session loads; the conflict dialog watches only
  the current session; list-row sessions are never disposed. Untested: leaving when another
  tab deletes the dashboard, save-as-copy navigation, the `conflict_failed` toast, and
  row-duplicate navigation. **Revisit with** the next change to the dashboard page or list,
  or if many open list-row sessions start to cost memory.
- **Visual dashboard picker** (thumbnail grid instead of the dropdown). _Deferred
  2026-09-24._ IDEA.md: "at minimum via dropdown; ideally via a nicer visual picker".
  Release 1 uses a top-nav dropdown. **Revisit when** people routinely keep more than
  about 5–7 dashboards, or public templates ship and need browsing.
- **A "present" mode using the browser's own full screen.** _Deferred 2026-10-28 (step 2
  design)._ Widget fullscreen covers the dashboard area only; the browser's F11 / fullscreen key
  already gives an edge-to-edge projector view. The Fullscreen API would add a second Esc-to-exit
  that fights our own focus restore, and needs its own exit control. **Revisit if** teachers in
  the private preview ask for one-click projector mode.
- **A separate tablet layout (fewer columns).** _Deferred 2026-10-28 (step 2 design)._ Release 1
  has two layouts: the 12-column grid from ~768 px up, one column below. A derived 6- or 8-column
  view would have to translate tablet moves back to 12 columns. Only the desktop layout is saved
  and the engine takes the column count as input, so adding one later is a display change.
  **Revisit if** preview users find portrait tablets cramped.
- **Spot-specific context menus on touchscreens.** _Deferred 2026-10-28 (step 2 design)._ On touch,
  long-press no longer opens the context menu (it picks up widgets and is the browser's own
  gesture); the ⋯ buttons open the same menus but have no "point". Items tied to a pressed spot
  (e.g. "Analyze this monitor" on a map feature) need another touch path, such as the feature's
  own tap popup. **Revisit with** the map widget (step 5) and Release 3's analysis actions.
- **Drag performance threshold is loose, and its calibration is approximate.** _Deferred
  2026-10-28 (step 2, spec 2a)._ The check requires p95 under 34 ms at 4x CPU (2x the 16.7 ms
  baseline). Frame times come in 16.7 ms steps, so it catches only about 2 dropped frames at p95.
  After it failed on GitHub's runner (p95 50 ms on a CPU about half as fast as the reference
  desktop), the throttle became calibrated: a fixed piece of JavaScript is timed and the rate set
  so the page runs at 4x the reference machine's time (`REFERENCE_WORK_MS`, 10.3 ms), and the
  check runs alone in its own Playwright project. The calibration times JavaScript only, not
  style, layout, or painting, and the reference value is tied to one machine and Chromium
  version. **Revisit with** the low-end Chromebook check before go-live, if CI flakes again, or
  when a Playwright upgrade moves the reference timing (re-measure it as the spec's comment
  says). _Looked at in step 6 spec 1, 2026-11-23: Lighthouse measures page loads, not dragging, so
  it says nothing about this. The starter's TBT (the main thread's blocking time while it loads)
  is 116–152 ms on the throttled profile, under the 200 ms mark, and 224 ms on the local stack's
  saved dashboard. Still open for the real Chromebook._
  _Flaked again in CI on 2026-11-24 (step 6 spec 2, run 45470864704, Chromium; passed on rerun)._
  _Looked at 2026-12-16 (flake fixes on `feature/hpi`): the check measured correctly; the drag had
  got slower_ (p95 33.3 ms in 4 of 5 local runs, 4–5 frames of 33–50 ms per drag; it failed on
  2026-12-16 at p95 50 ms). **Cause found and fixed 2026-12-17** (`fix/drag-performance`, spec
  `docs/superpowers/specs/2026-12-17-drag-performance-design.md`): each frame's grid place was set
  with inherited custom properties, so a retarget restyled every element inside the ~20 frames it
  moved (530–610 elements), and frames had grown from 15 to 24 elements since October (Minimize and
  Fullscreen); `Flip.play` also forced 20–30 style and layout passes per retarget. The properties
  are now registered non-inheriting (`--frame-col`, `--frame-row`, `--frame-prow` in `src/app.css`)
  and `play` reads every box in one pass. Locally, 12 runs: no dropped frame in 11, one 33 ms frame
  in one; p95 16.7–16.8 ms, the October baseline. One forced style and layout per retarget stays in
  the pointer handler (FLIP must read where frames landed before the frame paints; the user,
  2026-12-17, kept it there). **Still open:** the loose threshold, the JavaScript-only calibration
  and the real Chromebook check above.
- **Pen long-press still opens the context menu.** _Deferred 2026-10-28 (step 2, spec 2a)._ Only
  touch is blocked. **Revisit if** pen users report it.
- **Screen-reader check of keyboard arranging (NVDA/JAWS browse mode, VoiceOver).** _Deferred
  2026-10-28 (step 2, spec 2a final review)._ The title bar is a focusable group, and browse
  mode may intercept Enter and the arrows before they reach it. A mitigation is in (a click
  with `detail` 0 on the title bar acts like Enter), but no real screen reader has been tried.
  On 2026-11-02 the user chose to merge `layout` into `main` first and do this check later
  (the touch check had passed). **Revisit** shortly after launch (the user, 2026-11-23:
  launch doesn't wait for it; it was "before Release 1 goes live or beta testers get the
  dashboard"), or sooner when the user has time: a hand check with
  NVDA (and JAWS if available) on Windows and VoiceOver on macOS/iOS, also covering the Move ▸
  and Size ▸ submenus (#18), their announcements, and the taskbar. _Widened 2026-11-03 (design
  pass Task 19):_ also check that announcements and toasts made while a dialog is open are read
  once, from the dialog's own live region (tested only against Chromium's `aria-modal` pruning).
- **An announcement still being read when its dialog closes is cut off.** _Deferred 2026-11-03
  (design pass Task 19 review)._ A message belongs to the topmost dialog's live region and is
  dropped when that dialog starts closing (moving it to the page's region would read it again;
  a message sent after that waits and is read from the page's region once the dialog is gone). An
  announcement or toast made in the same 100 ms as another also replaces it. **Revisit if** the
  screen-reader check above finds messages lost this way.
- **The e2e `liveRegion()` helper assumes one live region.** _Deferred 2026-11-03 (design pass
  Task 19 review)._ Each open dialog now has its own region with the same attributes, so a test
  that reads announcements with a dialog open would match two (a strict-mode error). No e2e does
  today. **Revisit when** one does: pick the region holding text, or the topmost dialog's.
- **Keyboard arrangement request-chain cache can thrash in very long pick-ups.** _Deferred
  2026-10-28 (step 2, spec 2a final review)._ The preview cache keeps 512 request prefixes;
  past 512 keyboard steps in one pick-up it evicts the current chain, and each keypress then
  recomputes every step. Nobody makes 500 moves in one pick-up in practice. **Revisit if**
  keyboard arranging feels slow on long dashboards; fix by never evicting the current chain or
  by collapsing the steps into one request.
- **Spec 2a test-coverage gaps.** _Deferred 2026-10-28 (step 2, spec 2a final review)._ The
  behavior is in place and covered elsewhere; these tests are missing or loose: a `setLayout`
  journal / `upgradeChanges` round trip; keyboard replay after a remote change; a pointer move
  after keyboard steps; no animation on rename, remote save, or viewport switch; listeners
  released when a frame is destroyed mid-drag; the click test asserting title-bar focus; the
  Tab test asserting the focus target; the locked/minimized test via the real menu (it builds
  its own `Arrangement`); a synthetic window blur; the width-change test relying on a viewport
  resize; E2E `boundingBox` reads right after a reload without a web-first wait, and ±0.5 px
  tolerances; the perf check's throttle reset not in `finally` and idle frames in its sample;
  engine calls with unknown ids; and `items.test` not unregistering its test widget type.
  **Revisit when** touching each area, or if any of these tests flakes.
- **WebKit E2E runs at 1x, so it doesn't cover drawing at 2x.** _Noted 2026-11-22 (step 5,
  WebKit E2E fix)._ The WebKit project now sets `deviceScaleFactor: 1` (`playwright.config.ts`),
  like the Chrome and Firefox devices. Playwright's "Desktop Safari" device draws at 2x, and in
  CI's software rendering on shared CPUs a 2x frame took 0.5-2.5 s (a probe logged the gaps while
  timers ran on time), so anything waiting on frames ran out of time: a dialog's close animation
  (`safety.spec.ts` "Delete now moves focus…", "Clear my data with two tabs…"), Playwright's
  "stable" check (`recovery.spec.ts` "restore an earlier version…"), the map (`map.spec.ts` "the
  view summary follows a refresh…", the township card's "Show square miles…") and the Share
  dialog (`place-picker.spec.ts`). These were the "WebKit E2E tests flake on CI" failures (6 of 9
  manual runs failed WebKit before the fix). Reproduced locally in the Playwright image capped to
  2 CPUs: 11 of 27 failed at 2x, 27 of 27 passed at 1x in half the time, and the full WebKit
  suite passed at 1x. Why deferred: the tests check the app's behaviour, not 2x drawing, and real
  Safari draws with the GPU. **Revisit if** a bug shows only on a 2x screen, or CI gets GPU
  rendering or more CPU (then try 2x again).
- **"A Chart and a Data table: data, readout, CSV, duplicate, reload" flaked once in Firefox CI.**
  _Noted 2026-11-22 (step 5, WebKit E2E fix)._ In run 45116032796 on `step-5` (one of three
  baseline runs), `e2e/widgets.spec.ts` failed in Firefox: the Data Portal's heading was still
  visible 5 s after the save that should close it. It passed in the other two runs and in every
  Chromium run. Why deferred: a single failure outside the WebKit task, with nothing yet to go on.
  _Not reproduced 2026-12-16 (flake fixes on `feature/hpi`):_ the CI log puts the failure at the
  second "Add to …" click, 1.9 s into the test, so the click seems lost; it passed 10 and 36 times in
  Firefox locally (12 workers), and a probe showed the button there at once, enabled and still.
  Since then Firefox CI keeps a trace of each failed test, in the HTML report the job uploads
  (`playwright.config.ts`, the user's okay 2026-12-16). **Why open:** a fix without a reproduction
  would be a guess. **Revisit when** it fails again: open the trace and see what took the click.
- **The WebKit E2E job is slow on CI.** _Noted 2026-11-10 (the `step-4` → `main` PR, #50)._ The
  `e2e-full (webkit)` job takes 10–13 minutes on GitHub's runner, against about 4 for Chromium
  and 6 for Firefox, and about 2 minutes for the same suite locally in the same Playwright image
  (podman). Two WebKit-only flakes came from it, both fixed:
  - the starter's "the bar on a copy" test, about 30 s of clicks on the runner (fixed in #50:
    one step fewer and `test.slow()`);
  - `e2e/sharing.spec.ts`, "a dashboard too big for a link offers only the file" (1,000 widgets),
    which failed on #50, #51 and #52 and passed on each re-run. Share builds and compresses the
    link before the dialog opens, and the test clicked Share while the 1,000 widgets were still
    drawing, so the dialog didn't open within the 5 s check. Fixed 2026-11-11: the test waits
    until every widget is drawn and is marked `test.slow()`. Measured locally in the Playwright
    image, once drawn, Share to dialog takes about 0.3 s on WebKit at 1,000 widgets.

  The user found the WebKit job too slow (2026-11-10). Candidate speed-ups, none tried yet: shard
  the WebKit job, set its workers explicitly, or add `--ipc=host` to the container options (a
  guess). The largest file is `e2e/a11y.spec.ts` (about 4 minutes). **Revisit when** the WebKit
  job flakes again or the user asks to speed it up; any CI configuration change needs the user's
  okay.

- **Livelier motion.** _Deferred 2026-11-03 (design pass spec)._ Motion is quick and subtle
  for now: menus, dialogs, toasts, the taskbar, and the theme switch use the two motion tokens.
  Numbers counting up and widgets sliding into place were left out to start simple; the tokens
  make them easy to add. **Revisit after** preview testers have used the app.
- **The page background can flash for a saved theme override.** _Deferred 2026-11-03 (design pass
  spec)._ System mode is CSS only and never flashes. A saved Light or Dark that differs from the
  system is applied by `app.js`, which sjvair.com's template loads as a deferred module, so the
  browser can paint the page background once in the other mode first. The app itself always
  renders in the right mode. Ruling it out needs sjvair.com's template to render the theme on the
  server (for example from a cookie), which needs a plan in that repo. **Revisit if** people
  notice the flash.
- **Map widgets redraw every frame of a resize animation.** _Deferred 2026-11-03
  (design pass, Task 20 review)._ The widget being resized animates its width and height for
  `--motion-duration-base` (200 ms), so its content reflows rather than being stretched. A
  widget that redraws on a `ResizeObserver` (uPlot charts, map-sdk's `MapView`) would redraw on
  every frame of it. Placeholders don't redraw, so nothing does today. **Charts are done**
  (step 4 spec 1, Task 11: the shared `TimeChart` waits for the frame's animations to finish
  before it redraws). **Revisit when** map widgets land: throttle their redraw the same way, or
  switch to scale with counter-scaled content. _Noted 2026-11-11 (step 5 spec 1): the Map waits
  for `ancestorAnimationsSettled` before it refits, but MapLibre's own `ResizeObserver` still
  re-renders on every frame of the 200 ms animation. Accepted for now. **Revisit if** jank shows
  on low-end devices. _Looked at in step 6 spec 1, 2026-11-23: the starter now holds a Map, but
  Lighthouse doesn't resize widgets, so the check doesn't show it. The starter's TBT is
  116–152 ms. Still open for the real Chromebook._
- **A selected widget taller than a phone's screen.** _Deferred 2026-11-03 (design pass, Task 20
  review)._ During a touch selection the widget's body is `touch-action: none`, so the page
  can't be scrolled by touching the widget, and Done (centered in the body) may be off-screen.
  A swipe outside the widget still scrolls, and a tap outside finishes, as Done does. Keeping
  Done sticky within the visible part wasn't cheap enough to add now. **Revisit if** phone
  testers get stuck with a tall selected widget, or when widgets get taller defaults.
- **The token-discipline check reads one line at a time.** _Deferred 2026-11-03 (design pass,
  Task 9)._ `src/lib/theme/token-discipline.test.ts` finds a hex color only when it shares a
  line with `class=` or `style=`, so it misses a `style` attribute split over several lines and
  hex constants in `.ts` files. Today none exist; the check stays simple. **Revisit if** a
  hardcoded color slips through review, or before the family restyle copies the check.
- **The theme store applies the theme through web code.** _Deferred 2026-11-03 (design pass,
  Task 4)._ `src/lib/store/theme.svelte.ts` imports `applyTheme` from
  `$lib/platform/web/theme` directly, outside the adapter boundary. Fine on the web; a Tauri
  build would want applying to live in `platform.display`. **Revisit when** the Tauri build
  starts, or if a second place needs theme state (then the store also moves to app context).
- **Design pass, part 1 polish.** _Deferred 2026-11-03 (design pass, task reviews)._ Small
  follow-ups, none affecting correctness or accessibility. **Revisit with** step 4, or when next
  touching each file:
  - The `secondary` button variant is still the old blue-gray fill; the spec's secondary look
    lives in `outline`. Pick one when step 4 needs secondary buttons.
  - "Sign in" is an outline button; the mockup showed a link.
  - All three logo images are in the DOM (two hidden by breakpoint or mode), so a browser may
    fetch the hidden ones.
  - The theme's color fade can cut its last frame (the class is removed on a timer).
  - `readTokens` and the manifest's `lightToken` stop at the first `}` (nested blocks would
    truncate); `scripts/make-icons.mjs` needs `../mobile`'s art and uses `sharp` without
    declaring it.
  - The dark token list is written twice (the system and override blocks), because CSS can't
    share one block between a media query and an attribute selector. A test fails if they
    differ.
  - `HelpMenu` casts the radio value `as ThemeChoice`; `parseThemeChoice` would be safer. No
    test checks that destroying the theme store stops listening.
  - The `@theme inline` `--shadow-card` refers to itself (on purpose, commented), which reads
    oddly.
  - `--grid-gap` is the literal `0.75rem`, not `var(--space-3)` (same value). The rewritten
    starter-drop E2E test checks less layout detail than before (the live-region text backs
    it).
  - `app_name_product` ("Dashboard" beside the logo) has no translator note.
  - The dev manifest middleware test reads the icons through a path relative to the working
    directory.
  - `syncThemeColorWhenStyled` adds a `load` listener even if the page has already loaded (it
    can't happen today: it runs from `bootstrap.ts`). The destructive tint check doesn't cover
    the page background (axe covers today's uses).
  - From the screenshot review: the full-width "Clear my data…" button on the list page,
    tall placeholder widgets on phones, and toasts covering "Add widget" on phones.
- **Phone check of the focus ring after touch drops.** _Deferred 2026-10-28 (step 2, spec 2a final
  review); narrowed 2026-11-03 (design pass, Task 20)._ The rest of the spec 2a robustness loose
  ends are done. This one can't be scripted: synthetic touch events don't change
  `:focus-visible`, so it needs a real phone. **Revisit in** the next hand check or the private
  preview.
- **Design pass, part 2 polish.** _Deferred 2026-11-03 (design pass, Tasks 11-20 reviews)._ Small
  follow-ups, none affecting correctness for people today. **Revisit when** next touching each
  file, or if one is reported:
  - The `SavedIndicator` tests cast a local conflict with `{} as never`.
  - The scan that finds `LiveRegion` uses in tests can pair a self-closing component with a later
    closing tag (pre-existing).
  - The Share dialog's carry-over test checks for absence right after `setOnline(true)` without a
    settle step, so a late request could slip past it. `linkUnavailable` is inferred from "no
    url" rather than from the result kind of `shareUrl`, and the download confirmation has no
    timeout. `share_downloaded` ("Your file is downloading.") also shows when a native save
    dialog is cancelled, since the download call doesn't say; revisit with the Tauri build's
    file-save adapter.
  - The Recently deleted list has no explicit focus target in its empty or load-failed states,
    and an empty `{#if loading}` branch holds only a comment. The "missing" delete result has no
    unit test at the `deletePermanently` level (a `documents.get` stub returning nothing would
    cover it).
  - `DashboardGrid` no longer wraps the probe callback in `untrack` (harmless), the read-only
    message there is a nested ternary, carried focus stays set if the page never switches
    (guarded, pre-existing), and no test covers a cancelled resize animating back under
    reduced motion (the zero-duration guard covers it).
- **Tidying child-care names in the place picker.** _Deferred 2026-11-04 (sjvair.com step 3
  spec 3, the user's call)._ The state's child-care list stores names and cities in capitals,
  some cut off (`BCSD/ROOSEVELT ELEMENTARY PRE-KINDERGAR`), and the location search returns
  them as published. A rule-based tidy (title case plus an acronym list) would get acronyms
  and names like McKinley wrong, which looks worse than the state's own capitals, and can't
  restore cut-off names. **Revisit if** parents or partners find the capitals confusing in
  the picker.
- **Accent-insensitive location search.** _Deferred 2026-11-04 (sjvair.com step 3 spec 3)._
  No school or child-care name in the data has an accent today, so `ninos` vs `Niños`
  doesn't come up. **Revisit when** an import brings in accented names (Postgres `unaccent`
  is the likely fix).
- **Guided walkthroughs for "How do I…" tasks.** _Deferred 2026-12-08 (welcome tour brainstorm,
  the user's choice of option B)._ "How do I…" in Help gives short written answers; only adding
  a widget has a guided walkthrough (the tour's chapter 2). **Why deferred:** a walkthrough per
  task breaks whenever its controls change and points at different places on phones; written
  steps are cheap to keep current. **Revisit if** people still ask about a task its written
  answer covers (that task can become a walkthrough on the tour's step engine).
- **The tour's "seen" flags aren't synced to an account.** _Deferred 2026-12-08 (welcome tour
  brainstorm; device flags approved by the user)._ They're kept per device, like the theme, so
  signing in on another browser offers the tour again there. **Why deferred:** preferences
  aren't synced at all yet ("Server-synced preferences" above); per-space flags would offer it
  again after every sign-in or sign-out. **Revisit with** server-synced preferences.
- **Test gap: the "How do I…" bold-names E2E is long and brittle.** _Deferred 2026-12-08 (welcome
  tour final review)._ `e2e/how-do-i.spec.ts` ("every bold name in every answer is on a page or
  menu it names") walks many pages and menus, depends on two `goBack` calls, and matches exact
  picker names. **Why deferred:** it's the only check that every bold name in an answer exists in
  the UI, which is worth its length; splitting it now would only move the same steps around.
  **Revisit if** it flakes in CI (split it per answer, or give the pages it visits direct URLs).
- **A tour of Analysis.** _Deferred 2026-12-08 (welcome tour brainstorm)._ The welcome tour covers
  the dashboard and the Data Portal. **Why deferred:** Analysis (Release 3) isn't built.
  **Revisit when** the Analysis view ships (add a chapter on the same step engine, and its
  questions to "How do I…").
- **An open Select's trigger carries `aria-activedescendant`, which axe flags.** _Deferred
  2026-12-15 (HPI spec 2 reviews)._ In `bits-ui` 2.19.2 the Select trigger (a button) sets
  `aria-activedescendant` to the highlighted option while its list is open, an attribute axe
  doesn't allow on a button. The Data Portal's Selects (the HPI "Shade tracts by" picker among
  them) work with the keyboard and screen readers name the options, so every axe check in
  `get-data` runs with the Selects closed. **Why deferred:** it's inside bits-ui, and upgrading it
  is held back ("Upgrading `bits-ui` past 2.19.2" above). **Revisit when** bits-ui changes this
  (check at the next upgrade), or if a screen-reader check finds an open Select confusing.

## Legacy Monitors-tab follow-ups

These came from the Monitors-tab work. That code is removed in Release 1's Foundations
step (a fresh start), so each item stays here only until the new design delivers what
it describes.

- **Chart and spreadsheet views**: _deferred 2026-09-15; superseded 2026-09-24_: now the
  Chart and Data table widgets (ROADMAP Release 1 step 4). Close when they ship.
- **HMS Smoke/Fire and Collocation Sites tabs**: _v1 roadmap; superseded 2026-09-24_ —
  the v1 tabs are removed in Release 1's Foundations step (a fresh start). HMS
  becomes the smoke & fire map preset (see "Widgets"); collocation becomes the
  low-cost-vs-reference starter analysis (#10). Close when those ship.

## Open decisions

Undecided items that don't block current work but must be answered before the listed
point.

- **Dataset license and attribution text.** _Decided 2026-10-22 to leave empty for now (user,
  sjvair.com metadata plan, #293)._ In `meta/datasets/`, every dataset has `license: ""`
  except NOAA HMS smoke/fire and NASA TEMPO ("Public domain"). The real license and
  attribution text for air-quality, weather, pesticide-use, pesticide-notices, forecasts,
  calheatscore, calenviroscreen, and emissions must come from the user and must not be
  guessed. Meanwhile the dashboard handles an empty `license` gracefully (shows the `source`
  alone, never a placeholder). **Decide before** dashboard go-live (and before exports,
  CSV downloads, or shared pages show attribution; the step 4 CSV carries none until then).
  **HPI (2026-12-15):** the Healthy Places Index's licence and attribution come from its publisher
  (#365's `datafiles/hpi/README.md`), not guessed; the HPI work shows them (Data Portal, widgets,
  Map legend, CSVs) through a general dataset-attribution field in meta, ready for the others
  once the user gives their text. The other datasets above still need the user.
- **Optional `sjvair` Python helper package** — own published package (PyPI) or a small
  file embedded in notebook bundles? Notebook bundles work without it. **Decide in** the
  Release 3 export-bundle spec.
- **Does email get its own rollout switch for alerts?** (2026-10-14) Text alerts open to
  everyone before Release 2; email is a new channel. The per-account channel list carries
  either answer. **Decide in** the Release 2 server alerting plan.
- **Legal confirmation of the account and privacy approach.** **The user arranges this**
  with whoever advises SJVAir (operated by the Central California Asthma Collaborative),
  before the email-only accounts plan is finalized. The questions (listed 2026-10-14; not
  legal advice):
  1. **Does COPPA apply at all?** It targets commercial operators, and the FTC has said
     nonprofits outside its jurisdiction are generally not covered. If CCAC is a
     nonprofit, is it exempt? (The 13+ policy stays as a safeguard either way.)
  2. **If COPPA applies, is the approach enough?** Accounts for ages 13 and up with a
     neutral age question; under-13s use the dashboard without an account, with their
     work kept in their own browser; teachers share by link. Since schools are a named
     audience, confirm the site isn't treated as directed to children in a way that
     requires parental consent anyway.
  3. **California student privacy law (SOPIPA).** It covers services designed and
     marketed for K-12 school purposes. Does it apply, given we promote the dashboard to
     schools, and what does it require? The design already has no ad tracking, no selling
     of data, no profiling, and complete deletion.
  4. **What the privacy policy must say** (California requires one): what stays in the
     browser and what syncs, scrubbed error reports, the text and email providers, the
     30-day trash and snapshots, and how account deletion works. _Added 2026-10-28 (sync
     design):_ **staff don't view the contents of private dashboards** (the admin shows
     metadata only), shared pages show only the optional display name, and other devices
     hide a deleted account's copies at once and remove them within 30 days.
  5. **Location and anonymous use.** "Use my location" sends a rounded position to the
     server to find the area, and anonymous error reports are sent. Confirm neither
     counts as collecting personal information from anonymous, possibly under-13, users.
  6. **Code ownership.** Confirm CCAC owns the code it licenses: automatic for employees'
     work, but contractors' and volunteers' contributions depend on their agreements.
- **Analysis view layout** (Collections drawer, list of analyses, results area). **Decide
  in** the Release 3 step 1 spec (Analysis engine).
- **User-defined analysis editor UI** (IDEA.md Q6: "What should user-defined analysis
  creation look like"). The data model (`AnalysisSpec`) is decided; the editor UX isn't.
  **Decide in** the Release 3 step 1 spec (Analysis engine).
- **Geographic crosswalk method**: monitor→region, tract (CES), ZIP (CalHeatScore),
  county/MTRS (PUR), and area weighting. **Decide in** the Release 3 step 1 spec (Analysis
  engine).
- **JupyterLite app: owner repo and deploy path** (docs review 2026-09-28). Options: a
  separate build in this repo, or a new repo, imported by sjvair.com like the dashboard,
  with a Django view setting COOP/COEP only on `/notebooks/`. **Constraint found
  2026-10-13:** production static files are on S3 (another origin), but JupyterLite is a
  whole static site with its own service worker and needs cross-origin isolation, so it
  must be served from sjvair.com's own origin. **Decide in** the Release 3 step 4 spec
  (JupyterLite app).

## Decided against (kept for the record, not planned)

Recorded so nobody re-proposes these without the context. Reopen only with a new reason.

- **Desktop-first / "web as a side effect of Tauri"**: _2026-09-23, Q1_. See the
  Tauri-build entry above.
- **Time scrubbing or time selection inside map widgets**: _2026-09-23, Q2_. Time is fixed
  per widget, and calendar and chart widgets handle narrowing the time range.
- **A long-lived monitor-map 3.x compat shim**: _2026-09-23, Q3_. No compat shim; with the
  `map-sdk` split (2026-09-24), consumers migrate one at a time (the mobile app stays on monitor-map 4.x
  until its own migration).
- **Rewriting monitor-map in place as the multi-map library**: _2026-09-24_. Replaced by
  splitting out `@sjvair/map-sdk` (library) with monitor-map rebuilt on it (experience).
  (monitor-map 4.0–4.2 did ship in October 2026, but as a UI and packaging major on the
  same one-map-per-page architecture; the rebuild on `map-sdk` will be monitor-map 5.0.)
- **Keeping the name "monitor-map" for the map library**: _2026-09-24_. The library is
  `map-sdk`; the monitor-map name stays with the monitor-map experience.
- **Free-form, overlapping dashboard windows**: _2026-09-23, Q4_. We chose a snapping grid.
- **A horizontally scrolling dashboard canvas**: _2026-09-23, Q4_. It grows vertically,
  and multiple dashboards handle crowding.
- **`gridstack.js` for the layout engine**: _2026-09-23, Q4_. It owns DOM positioning and
  fights Svelte; we own a small pure layout engine instead.
- **Snippet-based context-menu items** (the monitor-inventory-tracker approach):
  _2026-09-23, Q5_. Items are data so they can be merged, tested, and reused.
- **Staging copied data instead of query descriptors**: _2026-09-23, Q2_. Descriptors stay
  small, stay current, and keep fetched data out of saved documents.
- **Persisting tablet/phone layouts separately**: _2026-09-23, Q4_. Only the desktop
  layout is saved; smaller layouts are derived. Reconsidered 2026-10-28 (step 2 design) as a
  saved phone order, and kept ruled out: phones show the desktop reading order, and rearranging
  on a phone changes the desktop layout.
- **URL as source of truth for dashboards**: _2026-09-24_. The URL holds location; the
  document holds content.
- **JupyterLite inside dashboard pages / app-wide cross-origin isolation**: _2026-09-23,
  Q1/Q6_. JupyterLite is a separate static app.
- **User-set alert averaging windows**: _2026-09-24, alerting_. The server defines one
  window so every subscriber and the UI's explanation agree.
- **Repeat notifications while a level holds**, beyond the server's single daily 10 AM
  "still bad" reminder: _2026-09-24; amended 2026-10-13_ when the redesigned server's
  reminder was adopted. More frequent repeats would undo its throttling.
- **An interim single-map-widget build on monitor-map 3.x**: _2026-09-24, sequencing_. The
  Map widget waits for `map-sdk`.
- **Explicit Save as the primary save model**: _2026-09-24_. Autosave plus undo instead;
  "Save as copy…" and "Export…" remain.
- **Token auth for the Release 1 web build**: _2026-09-24_. It would put tokens in browser
  storage and force a second sign-in for people already signed in to sjvair.com. Cookie
  sessions instead; tokens remain for Tauri and standalone builds.
- **Hosting Release 1 on a separate origin** (e.g. `dashboard.sjvair.com`): _2026-09-24_.
  Chose same-origin hosting under a path for cookie auth; token auth stays supported for
  Tauri and future standalone builds.
- **Keeping or adapting the v1 app while building the new one**: _2026-09-24_. It was
  never deployed. Foundations removes it, and a fresh, cohesive codebase is built
  instead of retrofitting.
- **Single-letter route segments** (e.g. `/d/:id`) and **readable slugs in URLs**:
  _2026-09-25_. Routes use readable words; IDs stay opaque.
- **`/explore/` as the base path**: _2026-10-13_. Chosen 2026-09-25, then replaced by
  `/workspace/` because sjvair.com's `/tools/` section now holds "data explorers"
  (pesticides, then emissions). `/tools/dashboard/` and `/data/` were also considered and
  rejected (a repeated word and longer share links; the same confusion).
- **`/dashboard/` as the base path, and dashboard IDs directly under the base**
  (`/dashboard/:id`): _2026-09-25_. Chose a neutral app-level base (now `/workspace/`) plus plural collections
  (`/workspace/dashboards/:id`) so IDs never share a level with fixed words like
  `analysis` and `shared`, and the base names the whole app.
- **Offline-first for the web build** (a Release 1 app-shell service worker that opens the
  app offline, and a persistent IndexedDB/OPFS data cache): _2026-09-28_. Air-quality data is
  live, schools are online, and researchers export notebooks. Release 1 keeps local
  documents, sync, manifest-based installability, and an offline banner. A service worker
  comes with web push; true offline-first stays a Tauri concern.
- **Keeping the dashboard repo private** (a read-only deploy token for the import, or a
  CI-built artifact): _2026-09-28_. There was no reason to keep it private, so it was made
  public (done 2026-09-28), matching monitor-map and sdk-js.
- **Merging `planning` into `main` before planning is finished**: _2026-09-28_. It merges
  once planning completes, with approval.
- **Dropping to Tailwind v3 for older browsers**: _2026-09-28_. It would go against
  "nothing ripped out" at high cost for a shrinking set of devices. Revisit only if the
  preview shows many partner-school devices below the v4 floor.
- **A server-side `text_color` per level**: _2026-09-28_. It's computed with color2k's
  `readableColor` instead. Add an optional field only if a designer needs a non-black/white
  override.
- **Notifying on every level change, with a default "back to normal" message** (the
  2026-09-28 alert design): _2026-10-13_. Replaced by the server's escalation-only rules
  after its throttling audit (8–27 texts a day per monitor under the earlier behavior).
- **A per-person daily cap across all alert rules**: _2026-10-13_. The server's throttling
  spec (2026-10-06) considered a cross-monitor cap and chose per-subscription limits
  instead; we follow that.
- **Automatic text filtering or pre-publication review of shared pages**: _2026-10-13_.
  Too heavy for the expected volume, and it would delay teachers. Shared pages are
  labeled as user-made, reportable, and removable by staff instead.
- **A grace period for account deletion** (deactivate for 30 days, then delete):
  _2026-10-13_. It would change behavior the mobile app already has and keep personal data
  longer than asked; the backup download covers a change of mind for documents.
- **"Mark for analysis" on every widget** (IDEA.md's wording): _2026-09-28_. Notes and the
  Alerts feed hold no query, so they are `analyzable: false` and don't offer it.
- **Building Widget Creation (now the Data Portal) "based on what we currently have"** (IDEA.md's wording):
  _2026-09-28_. It is built fresh; the v1 tabs' options reappear as accordions, but no
  v1 code is carried over unless it is exactly what the new design needs.
- **Server `sqid`s as the saved reference for regions and locations** (with official codes
  only for built-in documents and fixtures): _2026-10-13_. Two reference styles in one
  format, and a production re-import would still break everyone's saved dashboards.
- **Stretching the server's `Alert` model to non-monitor targets** (an optional monitor plus
  region, zone, and notice targets): _2026-10-13_. It would change a model that was just
  redesigned and approved, and a pesticide notice is not an alert that opens and closes.
  A separate rule-event record covers every kind of rule instead.
- **A client-only identity check before syncing** (no server enforcement): _2026-10-13_. It
  leaves a window where the cookie changes between the check and the save; the server
  refuses mismatched saves instead.
- **Serving the dashboard's own `index.html` from the `/workspace/*` view**: _2026-10-13_. An
  assumption recorded on 2026-09-28; the user corrected it. The dashboard is embedded in
  a Django template view, as the monitor map is.
- **Extending sjvair.com's base template for the dashboard page**: _2026-10-13_. It would
  load Google Tag Manager and Analytics, Bulma's global styles, and inline scripts, and
  wrap the dashboard in the site header and footer. A dedicated bare template is used.
- **A build-manifest file read by the server, or the CSP in a `<meta>` tag**: _2026-10-13_.
  Unnecessary once the page is a Django template: the view holds the host list and sends
  the header, and the build id is stamped into the app's code.
- **Serving the dashboard's built files from sjvair.com's own origin through WhiteNoise**:
  _2026-10-13_. The user chose the map's existing S3 pipeline, with the cross-origin
  accommodations listed in `ARCHITECTURE.md` → "Template embedding". Worth reconsidering
  if those accommodations prove costly (workers, the service worker, or compression).
- **RTL layout support**: _2026-09-24, i18n_. None of the declared languages need it.
- **Dashboard-owned Collections**: _2026-09-23, Q6_. Collections are independent and link
  back to their source dashboards only as provenance.

## Dropped

- **monitor-map: a selected monitor may show no ring while its panel is open.** _Closed 2026-11-25 (the user), after `monitor-map-c5` traced it:_ not a bug. monitor-map's `selectedStyle: "enlarge"` draws the selected monitor 1.3× with no ring, as 4.3.0 does; only a monitor inside a cluster bubble shows no mark, also as in 4.3.0.

Dropped 2026-09-24 with the user's approval (docs review), each overtaken by later decisions:

- **Icon-only collapsed sidebar** (deferred 2026-09-16). The top nav bar replaces the
  sidebar.
- **Cross-type region selection persistence in the URL** (deferred 2026-09-17).
  Selections live in saved widget configs; the URL holds only location.
- **Whether HMS gets a spreadsheet view of raw records** (open since 2026-09-14). The Data
  table widget covers any dataset layer.
- **Preferences persist only the month; URL read once at mount** (deferred 2026-09-16).
  Replaced by autosaved documents and the new routing.
- **Migrating old `?range=` bookmark URLs** (deferred 2026-09-16). Not needed: the v1 app
  was never deployed, so there are no public v1 URLs (a redirect step was briefly planned
  and removed on 2026-09-24).

Dropped 2026-10-20 by the user ("we won't deal with production"):

- **Run `import_forecast_zones` on production** (noted 2026-10-20). The three `custom`
  forecast zones were imported and verified locally (`TODO.md` → the forecast-zones
  warning); production work is out of scope.

Dropped 2026-10-29 by the user (spec 2b review notes, closed as already covered or impossible):

- **Test for restoring a widget wider than the grid.** The document schema caps `w` at 12,
  the grid's width.
- **Taskbar tests for dashboard items absent from an item's menu, and no taskbar on
  read-only.** The taskbar menu test and the read-only tests already cover both.
- **Test that Back exits starter fullscreen after the `/workspace/` rewrite.** A unit test
  pins that the history state survives the rewrite, and the E2E covers Back.
- **Reduced-motion check inspects only the frame's animations; two-tab test's order relies
  on widget id.** Only the frame animates, and the id tie-break is the spec's rule.

Dropped 2026-11-05 by the user (monitor-map 5.0 spec):

- **monitor-map: cancelling one-off loads** (deferred 2026-10-21, monitor-map SDK 4.7 design).
  Closed because HMS smoke and fire and collocation sites move to map-sdk's load-once stores in
  5.0, which already handle a caller's cancel; they still load once.

Dropped 2026-11-06 by the user (step 4 spec 3 final review nits, harmless polish or process
notes):

- **`as never` casts around `regionDisplayName`** (`src/lib/places/directory.ts`,
  `src/lib/data/adapters/registry.ts` and their tests).
- **The "weeks start on Sunday" test lives in `date-presets.test.ts`** but exercises the shared
  range code.
- **The forecasts test fixtures' nested ternary and casts** (`src/lib/data/testing/fixtures.ts`).
- **The Data Portal's tests were written after the components** (test-first order skipped;
  the tests cover the behavior).
- **`e2e/get-data.spec.ts` parses CSV by splitting on commas** (fine for its fixtures, which
  have no quoted commas).

Dropped 2026-11-09 by the user (step 4 spec 5 brainstorm, "drop it, just do the two calendars"):

- **The hour × weekday heatmap widget** (planned 2026-09-23 in the first widget set, the widget
  form of starter analysis #2). Each cell averaged one weekday-hour over the range ("every
  Tuesday at 3 pm over 90 days"), which the user didn't find useful. Spec 5 builds only the two
  calendars; spec 6's starter drops the heatmap's slot. Starter analysis #2 (Release 3) is not
  affected. The mockup is kept in
  `docs/superpowers/mockups/2026-11-09-step-4-spec-5-heatmap-coloring.html`.

Dropped 2026-11-16 by the user (step 5 spec 5 design):

- **The Pesticides Explorer's Tweaks on the Map** (ramp, number of bins, basemap). The metadata
  decides ramps and bins, and the Map's Settings already holds the basemap.

Dropped 2026-11-17 by the user (step 5 spec 5b final review):

- **Splitting `MapWidget.svelte` again** (deferred 2026-11-17, step 5 spec 5b leftovers). It grew
  back to about 1,020 lines with the use wiring after Task 1's split; the user said that size is
  fine as it is (about 1,030 after the final review's fixes).

Dropped 2026-11-21 by the user (step 5 spec 7 brainstorm):

- **More than one pollutant on one Map** (deferred 2026-11-12, step 5 spec 2; lowered from 6 to 4 on
  2026-11-16). The user: "a person picks one pollutant (one or none, never two at once)". Why: the
  Data Portal's one What gives every widget type the same radios with None, so a Map holds one
  pollutant or none and `MAP_POLLUTANTS_MAX` and the several-pollutant handling were removed in
  spec 7a.

Dropped 2026-12-01 by the user (post-deploy checklist review):

- **Reporting JSR's npm mirror's stale `latest` tag** (noted 2026-11-05, recheck set 2026-11-25).
  jsr.io's `latest` for `@sjvair/sdk` is 5.0.0, but npm.jsr.io's `dist-tags.latest` for
  `@jsr/sjvair__sdk` still read `5.0.0-beta.17` on 2026-12-01 (5.0.0 is listed there). Only an
  unpinned `npm i @jsr/sjvair__sdk` gets the beta, whose code is identical to 5.0.0; ranges and exact
  pins, which every SJVAir project uses, are unaffected. The user: drop it.
