# Deferred work

**The single register of everything deliberately deferred or ruled out.** Nothing leaves this
file except by being done (move it to `TODO.md` → Done) or explicitly dropped by the user
(move it to "Dropped" with the date and reason). Specs, plans, and other docs link here
instead of keeping their own deferred lists.

Each entry records **why** it was deferred and **what should trigger revisiting it**.

---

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
- **sdk-js has no pull-request CI.** _Deferred 2026-11-15 (the user; noticed on sdk-js #63,
  session sdk-js-c0)._ Its only workflow, `.github/workflows/publish.yml`, runs on `v*` tags and
  `workflow_dispatch`, so PRs into `release/5.0.0` show no checks (#62 and #63 had none). Each
  session runs the tests, `deno fmt --check`, lint, check and `deno publish --dry-run` locally on
  the last commit before asking for a merge. The fix is a small PR workflow running the same
  steps. **Revisit after launch** (retargeted 2026-11-25 by the user from "before `@sjvair/sdk`
  5.0.0 final"), or sooner if a merge breaks something a local run would have caught.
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
- **Testing cross-origin static serving before the preview.** _Deferred 2026-10-26 (the
  user, Foundations spec 5a and the hosting track)._ Locally, the dashboard's static files are
  served from the page's own origin, as monitor-map's are; nothing stands in for S3. So
  relative chunk loading from S3, fonts and `version.json` under the bucket's cross-origin
  rule, and the CSP's `{static}` entry are first exercised in the beta preview on production
  (CSP report-only, errors to Sentry, beta testers only). This replaces `ARCHITECTURE.md`'s
  earlier plan of a second-origin E2E smoke run. **Revisit if** the preview shows a
  cross-origin problem, or before public go-live if the preview hasn't exercised it.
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
  - sdk-js: bare `b.api_token;` statements exist only to hold `@ts-expect-error`; and callers
    passing a value typed as `UpdateUserForm`/`ChangePasswordConfig` (with `api_token?:
string`) now get the union return type. The mobile app passes a string token, so it's
    unaffected; revisit if a loosely typed caller appears.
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
- **Tighten sjvair.com CORS.** _Noted 2026-09-24._ `CORS_ORIGIN_ALLOW_ALL` plus
  `CORS_ALLOW_CREDENTIALS` is normally risky; it's largely contained by Django's default
  `SameSite=Lax` session cookie. The dashboard doesn't need it, since it's served from the
  same origin. **Revisit when** server security settings are next touched, or when
  non-browser/standalone clients are reviewed. Needs an approved sjvair.com plan.
  **Related:** the CSRF fix for session-authenticated API writes is decided for
  Release 1 (in django-resticus; see `ARCHITECTURE.md` → "CSRF protection"). CORS
  tightening can ride along with it.
- **Document writes get Django's CSRF check by accident, token clients included.** _Noted
  2026-11-20 (sjvair.com #344, finding 5 of [#341](https://github.com/SJVAir/sjvair.com/issues/341),
  session `sjvair-com-a7`; checked by the coordinator)._ resticus #25 (the session CSRF fix) is
  still open upstream, but the document endpoints are protected anyway: `NoStoreMixin.dispatch`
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
- **CI and dependency loose ends.** _Deferred 2026-10-20 (Foundations spec 1 review)._ None
  affects what ships: Playwright runs with no retries in CI. (Resolved in the design pass: the
  inert `--duration-*` `@theme` aliases became `--transition-duration-*`, so `duration-fast` and
  `duration-base` work. Resolved in spec 7a Task 1: three timing-based browser tests that flaked
  in CI (keyboard resize animation, keyboard stepping of strip cursors, resize-animation redraw)
  now wait on state instead of time. Resolved in spec 5a: the inlang plugin is a named exception in
  the license check; sharp's install script is allowed, see the Task 7 commit, because it is
  dev-only through `@sveltejs/enhanced-img` and needs the script to fetch its binary.)
  Two more CI flakes were seen and left: "nothing animates across the phone breakpoint"
  (`arranging.browser.test.ts`, run 42939425655: a stray animation found) and "on the routed page,
  fullscreen then Escape goes back" (`shared-page.browser.test.ts`, run 42434218844: expected 50 to
  be 51). Neither has recurred in the runs since, and a fix without a reproduction would be a
  guess. **Revisit when** either fails in CI again (then make it wait on state, as the three fixed
  in 7a Task 1 do), or when Playwright retries are considered. One E2E flake was seen locally
  (step 5 spec 7a, 2026-11-22): `backup.spec` "restoring twice keeps everything as it is" failed
  once under machine load and passed 4 of 4 alone; same revisit.
- **sdk-js: no runtime validation of responses.** _Deferred 2026-10-19 (Alerts fix)._ SDK
  calls return API data without checking it against their Zod schemas, which is how the
  stale `airAlertSchema` went unnoticed when the server dropped `id`/`latest`. Adding
  validation would change behavior for every call. **Revisit when** the dashboard's data
  layer (Foundations) decides where responses are validated. Needs an sdk-js plan and a
  release (explicit approval).
- **sdk-js: subscription levels are incomplete.** _Noted 2026-10-19._
  `monitorSubscriptionSchema.level` only allows `unhealthy_sensitive` and above, but the
  server also accepts `good` and `moderate` (treated as Moderate). **Revisit with** the
  Release 2 alert-rule SDK work. Needs an sdk-js plan and a release.
- **sdk-js: CSRF header can follow a cross-origin redirect.** _Deferred 2026-10-21._ The
  SDK's origin check applies to the initial URL. If a same-origin write got a 307/308
  redirect to another origin, the request would carry `X-CSRFToken` along (browsers strip
  only `Authorization`). Contained today: the custom header forces a CORS preflight, so it
  only reaches a target that explicitly allows it, and the API's writes don't redirect.
  **Revisit when** the API starts redirecting writes or the dashboard is deployed
  cross-origin; the fix then is `redirect: "error"` on requests that carry the CSRF header.
- **`@sjvair/sdk` is pinned to a 4.8.0 pre-release (now 4.8.0-beta.6).** _Deferred 2026-10-22
  (Foundations spec 2, PR #7 follow-up)._ The data layer needs `getDatasetCatalog`,
  `getRegionsByCode`, and `getMonitorEntries` with `processor`, `Date` bounds, and `exact`, which
  are only in that pre-release; it is pinned exactly because a caret range skips pre-releases.
  The pin now follows the 5.0.0 betas (the next stable release was renamed from 4.8.0 on
  2026-11-04). **Revisit when** sdk-js 5.0.0 is released (after sjvair.com `develop` reaches
  production and the user approves the release): switch to `^5.0.0`.
- **Drop `exact: true` when sdk-js makes exact bounds the default.** _Deferred 2026-10-25
  (decided by the user)._ The user wants the next major sdk-js version to send entry bounds
  unchanged by default, with an opt-in flag for rounding to whole Pacific days; it's recorded
  in sdk-js's `DEFERRED.md`. That major version is now 5.0.0; the change is planned as its own
  5.0.0 spec (likely `5.0.0-beta.2`), ideally before step 4 builds more on `getMonitorEntries`'
  current widening (sdk-js-6a's handoff, 2026-11-04). **Shipped in `5.0.0-beta.2`**
  (2026-11-04, sdk-js #44): `exact` is removed, not checked, so a leftover one is ignored.
  **Revisit when** the dashboard pins beta.2: remove `exact: true` from the air-quality adapter's
  `getMonitorEntries` call and the `{ exact }` option in `air-quality.test.ts`.
- **sdk-js doc-lint errors.** _Noted 2026-11-04 (sdk-js-6a's handoff)._ `deno doc --lint`
  reports 17 errors that predate the SDK quick batch; `deno publish --dry-run` passes, so
  publishing isn't blocked. **Revisit when** an SDK session has spare time or before 5.0.0
  final, if the user wants doc-lint clean.
- **sjvair.com: `ensure_csrf_cookie` on the map page.** _Deferred 2026-10-21 (monitor-map
  SDK 4.7 design)._ The subscribe button's `X-CSRFToken` relies on the `csrftoken` cookie
  that Django sets at login (1-year cookie vs. a 2-week session), so the page doesn't set it
  itself. **Revisit if** the resticus rollout's end-to-end subscribe check finds the cookie
  missing, or sjvair.com changes its CSRF/session settings. Needs a sjvair.com plan.
  **Checked 2026-10-22:** the signed-in check on local sjvair.com found the cookie present,
  so it stays deferred.
- **resticus: credential lookups on safe methods.** **In draft PR [#26](https://github.com/dmpayton/django-resticus/pull/26) (2026-10-22), stacked on #25; leaves this register when it merges.** _Deferred 2026-10-22 (resticus CSRF
  fix review)._ For a session-signed-in request that also sends an `Authorization` header,
  the fix tries the other authenticators before the CSRF check, even on GETs, where the
  check does nothing: an extra token query, or a password hash and `user_login_failed`
  signal for Basic. Rare from browsers. **Revisit if** the resticus developer asks, or such
  requests show up in practice; the fix is to skip the lookup for safe methods.
- **resticus: a non-UTF-8 token header gives 500.** **In draft PR [#26](https://github.com/dmpayton/django-resticus/pull/26) (2026-10-22), stacked on #25; leaves this register when it merges.** _Deferred 2026-10-22 (resticus CSRF fix
  review)._ `TokenAuth.lookup_user` raises `UnicodeDecodeError` on a non-UTF-8 key. This was
  already true without a session; with a session it used to be ignored (200). Not a
  security issue (a cross-site page can't set the header). **Revisit with** the next
  resticus change; fix by raising `AuthenticationFailed` there.
- **sjvair.com: a malformed id on `hms/smoke/<id>/` and `hms/fire/<id>/` isn't a 404.** _Found
  2026-11-05 (Data Portal layers); narrowed 2026-11-06._ Monitors are fixed: sjvair.com #314 (merged)
  answers one JSON 404 `"Resource not found"` for bad and unknown monitor ids on every route,
  writes with an access key included. Smoke and Fire detail go through resticus's `get_object`,
  which doesn't treat an unparseable id as not found: production answers 400 with the unfilled
  template `"'%(value)s' is not a valid short-form UUID."`, and DEBUG crashes to a 500. Fixed in
  resticus draft PR [#27](https://github.com/dmpayton/django-resticus/pull/27), which also fixes
  the DEBUG crash on lazy messages and the `ValidationError` 400 body. It merges with #25 and #26
  at go-live. The local stack runs it from the fork's `go-live` branch. **Revisit when** #27 is
  merged and sjvair.com's image is rebuilt: add sjvair.com tests for Smoke and Fire bad ids
  (404 `Resource not found`), then remove this entry.
- **resticus: CSRF skip trusts any non-session authenticator.** **In draft PR [#26](https://github.com/dmpayton/django-resticus/pull/26) (2026-10-22), stacked on #25; leaves this register when it merges.** _Deferred 2026-10-22
  (resticus CSRF fix review)._ A custom authenticator that reads a cookie (e.g. a JWT in a
  cookie) and doesn't subclass `SessionAuth` would let cookie-only requests skip the CSRF
  check. sjvair.com uses only `TokenAuth`. **Revisit if** the resticus developer wants it
  documented, or anyone adds a cookie-based authenticator; a docstring/README note is enough.
- **resticus: PATCH test goes around `ApiClient`.** **In draft PR [#26](https://github.com/dmpayton/django-resticus/pull/26) (2026-10-22), stacked on #25; leaves this register when it merges.** _Deferred 2026-10-22 (resticus CSRF fix
  review)._ `ApiClient` has no `patch` wrapper, so `tests/test_csrf.py` calls Django's
  `Client.patch` directly. Cosmetic. **Revisit if** the resticus developer asks.

- **Mobile's `/api/1.0` Vite dev proxy.** _Deferred 2026-11-09 (mobile on monitor-map 5.0,
  a library-switch-only change)._ Mobile's `vite.config.ts` forwards `/api/1.0` to
  `localhost:8000`, but SDK 5 calls `/api/2.0` on the origin set by `VITE_DEV_URL`, so the proxy
  is no longer used. Left alone to keep that work to the library switch. **Revisit when**
  mobile's dev setup is next touched, or after go-live.
- **Mobile: README's missing-MapTiler-key note and `user.ts`'s import-order comment.**
  _Deferred 2026-11-09 (mobile #114, final review, minor)._ `README.md` still says that without
  `VITE_MAPTILER_KEY` the map falls back to a default style with a console warning, which was
  monitor-map 4.x. With 5.0 the app passes `""` and map-sdk sends an empty `key=`, so the
  basemap most likely fails to load without that warning. Separately, `src/lib/users/account/user.ts`
  syncs the map login when it loads and relies on being imported only after `initPreferences()`;
  a comment is the only guard, and it could point to `ARCHITECTURE.md`'s bootstrap-ordering note.
  **Revisit when** mobile's README or bootstrap code is next touched.
- **sjvair.com closest-monitor latency (and the full monitor list).** _Held by the user until
  2026-11-10 (brief of 2026-10-12, `closest-endpoint.prompt.txt` in the workspace root); started
  2026-11-10 in `sjvair-com-92` from the refreshed `prompt-server-closest-monitor.txt`._
  `monitors/<entry_type>/closest/` (mobile's "My air" reading) took 0.5–6.5 s in production on
  2026-10-08. Found locally (verified by the coordinator): Postgres JIT compiled about 410 ms of
  the query's 460 ms, because `get_active()`'s `LatestEntry` join and `DISTINCT` make the planner
  overestimate rows (cost 2.0M against `jit_above_cost` 100k), and `with_latest_entry()` loaded
  every candidate monitor before taking three. **Fix approved by the user 2026-11-10** (closest
  queryset only: `EXISTS`, slice before attaching entries; about 15–18 ms locally, same output;
  no migration), merged into `develop` 2026-11-10 as #326, with follow-ups #327 (the full list: N+1 fixed, cached as encoded bytes) and #328 (`current/`: `EXISTS` active check). **Still deferred:** production before/after
  timing, which waits for the `develop` deploy (step in the deploy entry below).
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
- **Production deploy of sjvair.com `develop` → `main` (the "everything ready" deploy).**
  _Deferred 2026-11-04 (the user): `develop` is not deployed until the data dashboard is
  done._ It carries #292, #293, #295, #296, #297, #298, #299, #300 and #301 (and whatever else
  lands on `develop` for Release 1). A production deploy, so it needs the user's explicit yes.
  Checklist for that day:
  - **Released together** (the user, 2026-11-04: the updated mobile app and sjvair.com `develop` are released the same day, with map-sdk on the latest sdk-js, monitor-map rebuilt on map-sdk, and mobile on that monitor-map, all done before `develop` is released; mobile auto-updates, most likely overnight, the day a release is published): map-sdk on the latest @sjvair/sdk 5.0 beta, monitor-map 5.0
    rebuilt on map-sdk, and a mobile release on monitor-map 5.0 must all be ready first. SDK 5.0
    has no fallbacks for older servers, so the new mobile build needs the deployed server; on the
    day, **deploy `develop` first, then publish the mobile release** (the user, 2026-11-04).
    **monitor-map 5.0 reaches `main` only on that day** (the user, 2026-11-05): 5.0 work goes
    into monitor-map's `release/5.0.0` through PRs, and mobile tries it through npm betas
    published from that branch. Since sjvair.com builds monitor-map `main` unpinned on each
    deploy, merge `release/5.0.0` into `main` (the user's yes) right before deploying `develop`,
    not earlier.
    map-sdk must already be on npm by then: monitor-map 5.0 depends on it, and sjvair.com's
    deploy runs `npm i` on monitor-map `main`.
    **Mobile on launch day** (from `mobile-68`, 2026-11-25): re-pin `release/5.0.0` from
    `@sjvair/monitor-map` `5.0.0-beta.7` (#122, merged) to `5.0.0` final in a PR, rerun the gates and a
    dev-build emulator check (✅ done early: #123, c1d4ba8, 2026-11-25; no CHANGELOG bullet, the user's
    call); `CLAUDE.md`'s "recheck on an iOS device" chart line stays until a device check.
    **Mobile v5.0.0 is already released** (the user's call, 2026-11-25, ahead of the deploy: mobile #125
    2809ca2, release `v5.0.0`, run 45747211420 to TestFlight and the Play beta track). Until sjvair.com
    `develop` is deployed, its map can't load against production: deploy promptly. The user released early because Apple and
    Google review the builds before they reach the beta channels; the deploy is planned before then.
    **monitor-map `main` is already 5.0.0** (#146 merged by the user 2026-11-25, 6e62d8c), so from now
    on any sjvair.com production deploy, including unrelated ones (other people's merges into
    sjvair.com `main`, e.g. open #261), builds monitor-map 5.0, which can't run against the old
    production API: the public map breaks until `develop` is deployed. Until then: no sjvair.com
    production deploy except the `develop` one, or revert #146 on monitor-map `main` first.
    **Everything leaves beta before launch** (the user, 2026-11-25): map-sdk is released as
    `1.0.0`, and monitor-map, the SDK and mobile as their finals, in the release order above. Map-sdk
    1.0 readiness is not a go-live blocker beyond that release.
    The server also drops `monitors/meta/`'s legacy `levels` dict (the user, 2026-11-04, in the
    hardcoded-value cleanup, spec 5), so every consumer must read `scale` first: monitor-map
    (tooltips, legend, clusters, charts, subscription manager), mobile
    (`MonitorSubscription.svelte`, `Subscriptions.svelte`, `Alerts.svelte`, `alert-level.ts`;
    subscription levels need a not-found path, since not every level key exists in every
    pollutant's scale), map-sdk's legacy fallback (`src/lib/data/metadata.ts`, which won't
    type-check once the SDK drops `levels`, so it must go when map-sdk pins that beta), and sdk-js (schema, the `levels` getter,
    `asIter.levels`, fixtures, plus `SJVAirEntryLevel`, `sjvairEntryLevelMetaSchema` and
    `EntriesMeta.asIter`, the user's call 2026-11-04). monitor-map (13 files, including the
    monitor tooltips, cluster renderer, icon manager and detail panel) and mobile (`Alerts.svelte`,
    `Subscriptions.svelte`, `alert-level.ts`) import `SJVAirEntryLevel` or use `asIter`, so both
    change when they move to that SDK beta; map-sdk and the dashboard don't use them. The dashboard reads `scale`; its e2e
    fixtures still contain `levels`. **Mobile done** (mobile #114 into its `release/5.0.0`,
    2026-11-09): it reads `scale`, and a subscription level missing from the PM2.5 scale shows
    "—" instead of disappearing; `MonitorSubscription.svelte` was removed.
  - **Mobile 5.0.0 on the day, after `develop` is deployed** (the user, 2026-11-09). Each step
    needs the user's own yes; none is done earlier. Mobile's 5.0 work waits on its
    `release/5.0.0` branch (`main` stays on 4.x for hotfixes):
    1. Switch mobile to the final `@sjvair/monitor-map` `5.0.0` and `@sjvair/sdk` `5.0.0`
       (pinned exactly; PR into `release/5.0.0`).
    2. Rerun `TZ=America/Los_Angeles npx vitest run` and the Android emulator map check (the
       map renders, a panel opens, subscribing from the map works).
    3. Date the `## [5.0.0]` CHANGELOG entry.
    4. Merge `release/5.0.0` → `main`.
    5. Create the GitHub Release `v5.0.0` targeting `main`'s full SHA. It ships to TestFlight and
       the Play beta track.
    6. The user tests on iOS.
  - **Before:** resticus #25 merged upstream (#297's cookie-authenticated writes need it; #26 and
    #27, the bad-id 404s and the 400 body, merge with it at go-live, as agreed with the code owner,
    the user, 2026-11-06); the
    credentialed-CORS review below; the Heroku config vars from #295 (`VITE_SENTRY_DSN`,
    `WORKSPACE_CSP_REPORT_URI`; ✅ set, the user said 2026-11-25, with `VITE_MAPTILER_KEY`, `VITE_NREL_KEY`, `WORKSPACE_CSP_ENFORCE=0`); the forecast zones: ✅ not needed (2026-11-28, the post-deploy
    dry run: all 3 `custom` zones were already on production, from geometry in production since
    July, and the 24-hour `forecast_zone_for:` cache had turned over since the deploy; the user
    skipped the apply, see `POST_DEPLOY.md` step 4).
  - **MapTiler key** (step 5 spec 1, 2026-11-11): confirm `VITE_MAPTILER_KEY` reaches
    sjvair.com's Heroku build of the dashboard, and that the key's domain restriction covers
    `/workspace/`. Without it, every Map widget says the map is unavailable.
  - **Dashboard CSP check, before:** on go-live day, swap the final `main` build into the local
    stack's `/workspace/` (it must include 5f0e564's `data-widget-body` mark, or the walk stops at
    once), then from data-dashboard, outside :40–:50, run
    `WORKSPACE_E2E_IDENTIFIER=… WORKSPACE_E2E_PASSWORD=… npm run test:csp-stack` (Chromium and
    Firefox) and `npm run test:csp-stack:webkit` (WebKit, in the Playwright podman image with
    `--network host`). Every run so far found no violation
    (`docs/reference/csp-check-2026-11-23.md`).
  - **Migrations at deploy:** `hms/0003_smoke_date_index` (sjvair.com #314), a plain `AddIndex` on
    `hms_smoke.date`; runs with `migrate`, quick on a small table; undo with `migrate hms 0002`.
    Nothing to run by hand.
  - **Alert current (sjvair.com #319):** nothing to run. After the deploy,
    `monitors/<id>/alerts/current/` answers `pending` until the first 10-minute alert run (up to
    10 minutes), then real values. The Current conditions tile works against production only
    once this is deployed: SDK 5.0.0-beta.7 expects the new fields.
  - **Scale averaging periods, daily peaks and open days (sjvair.com #320, #321, #323, merged into `develop` 2026-11-09;
    steps from sjvair-com-64), in order:**
    1. **Deploy** away from :40–:50 and with no `SummaryBackfillJob` running. The release phase runs
       `summaries/0007_summary_peaks`, which sets `lock_timeout` to 10 s, so a blocked migration fails the release fast; rerun
       it at a quiet time.
    2. _Not done yet: a read-only production check on 2026-11-26 (with the user's yes, cache bypassed) still found Fresno – Garland's O3 hourly at 2026-09-24 17:00 PT = -999.0._
       _**Deferred 2026-11-28 (the user):** the post-deploy `airnow-scan` found 1,823 −999 hours in 32 AirNow monitors,
       2022-01-26 → 2026-10-21. The `airnow-fix` step as written would re-import every valley AirNow monitor and rebuild
       the 32 monitors and all their regions over the whole ~5 years, far more load than the sparse damage needs. Not
       applied. A sjvair.com session reworks it to fix only the affected days and the periods above them, with the CIMIS
       fix's load rules (`prompt-sjvaircom-airnow-999-targeted.txt`). **Why deferred:** that session reuses the
       `restamp_cimis` load fix's `rebuild_summaries` measurements and pattern; the hours have been there since 2022, so
       a day's wait costs nothing. **Revisit when** the `restamp_cimis` load-fix PR (session `sjvair-com-cb`) is merged:
       start the AirNow session then. The summaries repair (POST_DEPLOY steps 7–9) waits for this fix and the CIMIS one._
       **AirNow -999 hours already stored** (found 2026-11-09): the importer has skipped AirNow's -999 missing-value code
       since sjvair.com a7507e9d (2026-10-22, already on `main`), but earlier hours stay. Public data from www.sjvair.com
       showed an O3 hourly summary of -999 (count 1, `is_complete` true) for Fresno – Garland at 2026-09-24 17:00 PT (spec 5
       session, one read-only pull, with the user's yes). Run `backfill_airnow` (scoped) over the -999 range, then rebuild
       those monitors' summaries. The daily peaks also skip hourly values ≤ -900 and print a skip count (the user,
       2026-11-09: both the order and the skip).
       2b. **Rebuild region summaries over the same -999 range,** after the AirNow monitor rebuild and before any region fill:
       `rebuild_summaries <start> <end> --monitor=<id> --regions-only` per affected AirNow monitor (it rebuilds exactly that
       monitor's regions; there's no region-type flag). Region hourly rows are weighted means, so a -999 monitor hour usually
       lands above -900 and the skip doesn't catch it (sjvair-com-64's final review, 2026-11-09). Count the regions first (the
       sum of `monitor.regions` over those monitors; the query comes with the PR).
    3. `rebuild_summaries --monitor=<id> --monitors-only` per AQLite monitor (its O3 hourly `is_complete` fix), on code that has sjvair.com #344 (see "Review #341 fixes" below).
    4. `fill_daily_peaks`, scoped, `--dry-run` first and then for real: monitor types `airnow`, `aqlite`, `vozbox`,
       `purpleair`, `airgradient`, `aqview` and `bam1022`, then each region type (`mean_24h` makes PM types part of it).
    5. Run the backfill **before announcing** the dashboard: settled daily responses are cached for 24 hours.
       **Pass monitor ids as `--monitor=<id>`** in every command here and in the CIMIS steps: a sqid can start with `-`,
       which argparse reads as a flag (suspected cause of a flaky `restamp_cimis` test, 2026-11-09). 6. **After the deploy, in sdk-js:** remove `ignore: isRemote` from the open-day integration steps in
       `lib/monitors/mod_test.ts` and `lib/regions/mod_test.ts` (sdk-js #59), so `TEST_REMOTE` runs check production.
       Exact commands come with the merged PR. **Why deferred:** nothing touches production until `develop` deploys.
       **Revisit:** at the deploy.
  - **Pesticide Map API (sjvair.com #335 and #336, merged into `develop` 2026-11-16, session
    `sjvair-com-5a`):** nothing to run. No migration, backfill or config. The new cache keys
    start empty, the notices version creates itself on first read, and section detail starts
    cold once (its cache key version changed). `@sjvair/sdk` `5.0.0-beta.12` and `5.0.0-beta.13`
    need them deployed.
  - **Pesticide explorer links (sjvair.com
    [#339](https://github.com/SJVAir/sjvair.com/pull/339), merged into `develop` 2026-11-17,
    5e669a70, session `sjvair-com-b6`):** nothing to run. No migration, command or cache clear.
    It adds meta `links`/`link_params`, opt-in filters on `sections/<id>/`, and the reworded
    `shades_valley` note. `pesticides/meta/` is public with `max-age=86400`, so browsers may keep
    the old meta (without the links) for up to a day after the deploy. `@sjvair/sdk`
    `5.0.0-beta.14` needs it deployed.
  - **Period daily statistic and nightly current-period rows (sjvair.com
    [#342](https://github.com/SJVAir/sjvair.com/pull/342), merged into `develop` 2026-11-18, fd3f0080,
    session `sjvair-com-93`; exact commands in its "Production at deploy"), in order:**
    1. **Deploy** with the other summaries migrations: the release phase runs `summaries.0008`
       and `0009` together (each with a 10 s `lock_timeout`, metadata-only columns), away from
       :40–:50 and with no `SummaryBackfillJob` running. Rollback: `migrate summaries 0007`.
    2. **After the Daily peaks steps above** (the AirNow -999 monitor and region rebuilds, the
       AQLite rebuilds and the scoped `fill_daily_peaks`), run the scoped
       `fill_period_statistics` for the same monitor types and region types, `--dry-run` first.
       Later rebuilds, repairs and catch-up rollups fill the field themselves, because every
       coarse write goes through it.
    3. **Wait one night:** current-period rows appear on their own at 02:15 / 02:20 Pacific
       (local deploy-night cost: 35 s for monitors and 62 s for regions on a laptop; production
       will be slower). Announce after that night, and after the backfill, because settled
       responses are cached for 24 hours.
       `@sjvair/sdk` `5.0.0-beta.15` and the dashboard's step 5 spec 6a need this deployed.
  - **Review #341 fixes, PR A (sjvair.com [#344](https://github.com/SJVAir/sjvair.com/pull/344),
    session `sjvair-com-a7`; merged into `develop` 2026-11-20, 4c1e3e53):**
    1. **Deploy:** the release phase runs `documents/0002` (state only; `sqlmigrate` is a no-op).
    2. **The AQLite rebuilds in the Daily peaks steps (step 3 above) must run on code that has
       #344**, or AQLite daily-and-longer `is_complete` is written wrong again (finding 1).
    3. Nothing else: no new commands. A scoped `--async` rebuild now refreshes `max_8h` only for
       its own monitors or regions (findings 7 and 10).
  - **Review #341 fixes, PR B (sjvair.com [#345](https://github.com/SJVAir/sjvair.com/pull/345),
    findings 9, 11, 12; merged into `develop` 2026-11-20, c80c1220):** nothing to run. No migration,
    command or config.
  - **Review #341 fixes, PR C (sjvair.com [#346](https://github.com/SJVAir/sjvair.com/pull/346),
    finding 15, tests only; merged 2026-11-20, e8d94a4d) and PR D ([#347](https://github.com/SJVAir/sjvair.com/pull/347),
    finding 14, document snapshot ids become sqid strings; merged 2026-11-20, 09bfd5be):** nothing to
    run. No migration (the sqid is derived from the pk), command or config. PR D changes the
    snapshot API shape, so the dashboard build deployed with it must have its string snapshot ids
    (data-dashboard #63).
  - **Slow-CI fix, bulk `type`, location groups (sjvair.com #348–#350, merged 2026-11-21; #351,
    merged 2026-11-22, 1af05307):** nothing to run (no migration, command or cache step). **After the deploy,
    check #351's valley-wide `pesticides/locations/` (no area) is cached** (the dashboard no longer
    asks for it since 2026-11-25, `where-empty`; check only if another client uses it): its cached value is
    about 1–1.5 MB, and whether the hosted memcached keeps it (1 MB item limit, bmemcached
    compression) is unverified. A refused set only logs "Could not cache", and every request
    becomes a ~0.8 s miss. A second GET should show `X-Cache-Status: HIT` (session `sjvair-com-6f`).
  - **Deploy window:** between about 17:15 and 01:00 Pacific (#301 moved the rollups from
    01:00 UTC to 01:00 Pacific; deploying 01:00–17:00 Pacific skips a day). Otherwise run
    `daily_monitor_summaries(day=<yesterday>)` and `daily_region_summaries(day=<yesterday>)`
    once after.
  - **Summary catch-up, promptly after:** settled periods are cached 24 hours, so an empty
    answer fetched before the catch-up sticks. Until the deploy, production keeps the old UTC
    schedule, which rolls up each month, quarter and season one period late, so recompute the
    missing list from the deploy date: as of 2026-11-04 it was October 2026 monthly, Q3 2026
    quarterly, and maybe the Jun–Aug 2026 season; every later period the old schedule misses
    adds to it. Use the rollup tasks with a scope, one monitor and one region first, then the
    wider run only after a blast-radius check and a yes (exact commands in sjvair.com #301's
    "Deploy notes"; never unscoped bulk commands).
  - **CIMIS re-stamp, then weather summaries (sjvair.com #313), after the deploy, in order.**
    #313 stamps CIMIS readings at the start of their hour in fixed PST (UTC−8); readings stored
    before the deploy keep the old end-of-hour stamps until re-stamped (no double rows in
    between). Each step is scoped to one station; the user's yes before the first.
    1. Per CIMIS station (all 23, largest first; avoid :40–:50 past the hour, when the live
       import runs at :45): `heroku run -a <app> -- python manage.py restamp_cimis --monitor
<id> --dry-run`, then the same without `--dry-run`. It runs from the station's first
       stored date through today, aborts that station without writing if CIMIS returns no
       labels for a stored date, and a re-run is safe (also after a collision with the live
       import).
    2. Once all 23 are re-stamped, per station: `heroku run -a <app> -- python manage.py
rebuild_summaries <first CIMIS date> <today> --monitor=<id> --monitors-only`.
  - **Summaries repair (sjvair.com #305):** findings 2 and 3 of the 2026-11-03 rollup report.
    Production has backfill rows stamped an hour early (some correctly stamped months,
    quarters, seasons and years also hold one extra row), seasons starting May 1 from the old
    schedule, and hourly region rows skipped since about September. #305 fixes the code and
    adds `repair_summaries` (always scoped, `--dry-run` first) and the daily
    `check_summary_integrity`. Nothing runs on production before that day. In order:
    1. **Before the deploy, read-only checks:**
       - the summaries worker logs: when `hourly_region_summaries` starts against its :50
         schedule, and when the hour's last `summarize_monitor_hour` finishes. This confirms
         finding 3's cause;
       - `heroku ps`: whether `huey_summaries_worker` is scaled, and `HUEY_SUMMARIES_WORKERS`;
       - Sentry: errors from `summarize_region_hour`;
       - Redis: memory and eviction policy;
       - `backfill_summaries status`: no job running. Don't start a backfill on production
         before the deploy; it's what wrote the hour-early rows.
    2. **Deploy**, inside #301's window above.
    3. **Explain the large queries on production** (`heroku run python manage.py shell`, plain
       `.explain()` only). Check the weekly monitor-hours query and the region-hours query in
       `repair.missing_region_hours`, and `check_summary_integrity`'s 400-day `DISTINCT`. Local
       tables were too small to prove their plans; each should use the `(resolution,
timestamp)` index or the unique index's leading columns, not a full scan.
    4. **Size it:**
       - `check_summary_integrity.call_local()` gives the network-wide misaligned count and
         yesterday's skipped region hours, and logs its run time;
       - then `repair_summaries <first summary date> <deploy date> --monitor=<pk> --region
<pk> --region-hours --dry-run` for one monitor and one county (Fresno, `r6phe`). The
         first summary date is the earliest non-hourly row, or the old backfill's `--from`.
       - The dry run prints the spans it widens to, what it will delete and re-roll, and the
         rows it leaves in place. Record those counts.
    5. **Repair that one scope** (same command without `--dry-run`). **Check after** with the
       report's requests:
       - `monitors/<id>/summaries/pm25/monthly/2025/` returns Jan–Dec 2025, each at 00:00;
       - `yearly/` and the seasonal rows start at Pacific midnight, and no row starts May 1;
       - Fresno's `hourly/2026/11/2/` has 24 rows and `daily/2026/10/` has 31.
       - A second run should report 0 misaligned.
    6. **Wider, with a yes:** after a blast-radius check (the dry-run totals), run it per
       monitor type (`--monitor-type purpleair`, …) and per region type (`--region-type
county`, then the other types the dashboard reads), each with `--dry-run` first.
       - The repair re-rolls every finished period in its range, so it also does #301's
         catch-up for that scope. Still confirm October monthly, Q3 quarterly and Jun–Aug 2026.
       - Run it promptly after the deploy, before the dashboard's monthly and region widgets
         go live: settled periods are cached 24 hours in browsers. While one resolution of
         one kind is being repaired, its misaligned rows are briefly absent.
    7. **The next day:** `check_summary_integrity` logs no error, and there are no "started …
       after its :50 run" warnings.

    Known leftovers: an hour where every monitor's health score is 0 correctly gets no region
    row, and `--region-hours` keeps listing it (fixed by sjvair.com #357, merged and deployed
    2026-12-01: those hours move to a new `region hour skipped:` line). Retired regions need `--region=<pk>`, since
    `--region-type` covers current regions only. Misaligned rows of unfinished periods (such
    as the current year's) are deleted and come back at the scheduled rollup.

    **Real region-hour gaps (out of #357's scope; sjvair-com-72, read-only, 2026-12-01).**
    Production tract weeks show 6 real gaps a week in July 2025 and 366–671 a week in mid-2026.
    The fill writes them, but nothing stops new ones. Late readings alone can't cause them:
    only the :45 parent writes hourly monitor rows, and it never re-runs an hour. The likely
    causes:
    1. Before #305, a region job started late summarized the next hour, so the hour was never
       written for any region. #305 fixes this for starts less than 60 minutes late.
    2. Membership changed after the hour was written: an AirGradient position set later (the
       nightly 23:03 UTC update, or never), or a tract boundary or import added afterwards.
       This fits whole weeks on 1–2-monitor tracts.
    3. A small race: region children (priority 90) can be dequeued while monitor children
       (100) still run on other workers.
    4. `rebuild_summaries --monitors-only` run without the `--regions-only` follow-up.

    `check_summary_integrity` flags only hours where every region is missing, so single-region
    gaps go unflagged. Why deferred: #357 is only the dry-run noise fix. Revisit after the
    region `--region-hours` applies, with a read-only production check of the 2026-07-05 Merced
    tracts: does the gap end at a 23:00 UTC boundary, or at the Region or Boundary created date?

    **Region hours missing one entry type (the user's call, 2026-12-01).** `--region-hours`
    counts a region hour as missing only when it has no row of any type. An hour that has some
    entry types but is missing another is out of scope. Why: the user kept the any-row rule
    in #357. Revisit if a widget shows a region hour present for one pollutant and absent for
    another while the monitors reported both.

    **How the list grows until the deploy:**
    - Skipped region hours: about every hour the old code's region job starts late.
    - #301's late months, quarters and seasons: each period the old schedule misses.
    - Misaligned seasons: two more from the old schedule (Aug–Oct written on Nov 30, Nov–Jan
      on Feb 28).
    - Hour-early rows don't grow, unless someone runs a backfill.

  - **Client updates for the SDK call changes (sdk-js #40):** monitor-map (pins `^4.7.0`; the release is 5.0.0, so it
    can't pick it up by accident) calls `getHMSSmoke({ signal })`/`getHMSFire({ signal })`; they become
    `getHMSSmoke(undefined, { signal })`/`getHMSFire(undefined, { signal })` when it moves to
    SDK 5.0, which it and mobile (`^4.6.0`) must do before `develop` goes live. TypeScript flags the old call; plain JS would
    silently drop the signal. `getRegionDetails(id, options)` also became
    `getRegionDetails(id, query, options)` (no external callers found). SDK 5.0 also makes entry bounds exact by default (sdk-js-8c's spec, 2026-11-04, likely `5.0.0-beta.2`): monitor-map's `getMonitorEntries`/`getMonitorEntriesCSVUrl` calls need no code change (only a today–today request in the first 5 minutes after Pacific midnight gets a near-empty window; it could pass `wholeDays: true` for that), and mobile has no calls, so both just need the 5.0 bump.
  - **Spec 5 and the picker changes (#306, #307, #308, from sjvair-com-c9 2026-11-04):** no migrations
    or data commands, and no server cache to clear. Forecast `aqi_category` is computed on read, so
    stored "Out of Range" rows serve as "Hazardous" with no backfill. The forecast import task
    changed (the deploy restarts workers anyway). `/guidelines/` pages need the new compiled CSS
    (the normal `invoke build` covers it). `levels` is gone from `monitors/meta/`, so this deploy
    goes out the same day as the map-sdk, monitor-map and mobile releases (the plan above).
  - **After:** the dashboard is live behind `beta_tools` at `/workspace/`; @sjvair/sdk 5.0.0
    final (renamed from 4.8.0, 2026-11-04; betas only until then) can be cut (with the user's yes) once #293 and #302 are in production. _Changed 2026-11-25 (the user, "We are launching"): the 5.0.0 final is cut first in the launch order, before the deploy (`release/5.0.0` → `main` by PR, then the `v5.0.0` tag)._ Originally: once #293 and #302 are in production (from sdk-js #39, `getRegionsMeta` reads #302's `location_types`; SDK and server go live together, no compatibility shim, the user's call 2026-11-04). The npm.jsr.io mirror's stale `latest` tag: dropped 2026-12-01 (see "Dropped").
  - **Closest-monitor timing, after the deploy:** sample `monitors/pm25/closest/` (Fresno,
    Bakersfield, Stockton) and `monitors/` from production with curl, spaced out, and compare
    with the 2026-10-08 numbers (0.5–6.5 s; about 3 s for the list) and the local before/after
    from the closest-monitor work (the user's yes needed for the production requests). Also
    check whether production Postgres has JIT on (locally JIT was ~410 ms of the closest query's
    ~460 ms, 2026-11-10) and whether `monitors/` and `current/` responses are cache hits with a `Content-Length` (`X-Cache-Status`; #327), and that the refresh worker's per-minute `current/` runs no longer take about 0.4–0.6 s each (#328).

  **Revisit when** the data dashboard (Release 1) is done, or the user decides to deploy
  sooner. Related: the summaries follow-up (standard-time period starts, missing region
  summaries, misaligned seasons, under "Analysis & data") is sjvair.com #305 (merged into
  `develop` 2026-11-04, so this deploy carries it); its repair steps are above.

- **Credentialed CORS from any origin in front of private documents.** _Deferred 2026-10-28
  (Sync spec 1)._ sjvair.com already sets `CORS_ORIGIN_ALLOW_ALL` with
  `CORS_ALLOW_CREDENTIALS`, so private documents now sit behind credentialed CORS from any
  origin. `SameSite=Lax` cookies block cross-site reads, but same-site origins (other
  `*.sjvair.com` hosts) could read them. Not changed in spec 1: it is site-wide config other
  clients may rely on. **Revisit before** the sjvair.com `develop` to `main` deploy that
  carries the documents API (part of "everything ready").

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

- **The dashboard needs sjvair.com #351 deployed first.** _Noted 2026-11-22 (step 5 spec 7c)._
  The dashboard pins `@sjvair/sdk` `5.0.0-beta.17`, whose `RegionsMeta` throws when
  `regions/meta/` has no `location_groups` (added by sjvair.com #351, `develop` 1af05307). The
  location resolver now reads each location type's source from the regions meta, so on a server
  without #351 school places would stop resolving across the whole app: the place picker, Current
  conditions, "Can we go outside?" and the Map. Why noted, not handled: nothing is live, and SDK
  5.0 has no fallbacks for older servers by design. **Revisit at** the production deploy: deploy
  sjvair.com `develop` (with #351) before, or with, the dashboard build that carries spec 7c.

- **Region meta counts are cached for 1 hour with no invalidation.** _Deferred 2026-11-03
  (step 3 spec 1)._ `regions/meta/` `count` can lag an import by up to an hour. **Revisit if**
  an import flow needs the new counts immediately (then invalidate the key from the import
  commands).

- **sjvair.com `CLAUDE.md`: a doubled "the" in "Bulk monitor type".** _Found 2026-11-21 (session
  `sjvair-com-07`, after #350 merged)._ Lines 424–425 read "the / the catalog's `monitor_types`", and line
  425 runs past the wrapping width. A one-word docs fix. **Why deferred:** too small for its own PR (no
  hotfix urgency). **Revisit with** the next sjvair.com PR that touches `CLAUDE.md`.
- **sjvair.com: flaky `restamp_cimis` test (found 2026-11-09).** `camp/apps/monitors/cimis/test_restamp.py::test_command_restamps_and_prints_counts`
  failed once in a full run (sjvair-com-64) and passed alone and on a rerun. Suspected cause, not yet confirmed: the test
  calls `call_command('restamp_cimis', '--monitor', monitor.pk, ...)`, and a sqid starting with `-` reads as a flag. A fix
  would be `--monitor=<id>` in the test and the docs (the deploy steps already say so). **Why deferred:** outside the
  scale-averaging work and intermittent. **Revisit:** when `restamp_cimis` is next touched, or if it fails in CI.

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
- **sjvair.com CI runs take 8–15 minutes instead of 3–4.** _Deferred 2026-11-17 (the user, in
  sjvair.com [#339](https://github.com/SJVAir/sjvair.com/pull/339)'s session `sjvair-com-b6`)._
  A temporary `--durations` run blamed two tests from #334 in `camp/api/v2/summaries/tests.py`
  (`BulkRegionTypeScopeScaleTests`): `test_more_than_1000_regions_by_type_open_days` (383 s) and
  `test_more_than_1000_regions_by_type` (323 s). Locally both take under a second (requests
  0.13 s and 0.28 s). The suspected but unconfirmed cause: on CI, tables bloated by rolled-back
  inserts from earlier tests in the same xdist worker inflate the planner's estimates, so
  Postgres JIT runs on each query. The likely fix is turning JIT off for the test database,
  after confirming with one CI run. **Why deferred:** the cause is unconfirmed, confirming it
  takes CI experiments, and the user kept it out of #339. **Revisit when** a CI run blocks a
  merge, or the next sjvair.com session has time for its own branch.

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
- **sdk-js `parseBody` matches `Content-Type` exactly.** _Deferred 2026-10-28 (Sync spec 1)._
  A JSON error with `; charset=...` (from a proxy) gets a fallback refusal code instead of the
  server's. Pre-existing and SDK-wide. **Revisit if** any server or proxy in front of the API
  adds a charset.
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

- **Map views and shapes across the antimeridian.** _Deferred 2026-11-08 (map-sdk in-view
  shapes fix, `docs/superpowers/specs/2026-11-08-in-view-shapes-design.md`)._ map-sdk's
  in-view test (the feature list, the view summary, and the focus and hover tooltip anchors)
  treats lng/lat as flat, so bounds or shapes that cross 180° are measured wrong. Points had
  the same limit before the fix. Every SJVAir map shows the San Joaquin Valley, far from the
  date line. **Revisit when** a host map can pan across the date line (a world or Pacific
  view): split bounds and shapes at 180° before testing.

- **Polygons with fewer than 3 points in the in-view test.** _Deferred 2026-11-08 (map-sdk
  [#18](https://github.com/SJVAir/map-sdk/pull/18) review)._ map-sdk never counts a polygon ring
  with fewer than 3 points as in view, even with a vertex on screen. Valid GeoJSON rings have at
  least 4 positions, so no SJVAir data hits it. **Revisit when** a source is found sending
  degenerate polygons.

- **`MapContext` stand-ins and the two new members.** _Deferred 2026-11-08 (map-sdk
  [#18](https://github.com/SJVAir/map-sdk/pull/18) review)._ `MapContext` gains required
  `focusedAnchor` and `anchorFor(item)`. Only code that writes its own `MapContext` (a test
  double) must add them; no host does. Making them optional would make every caller handle
  their absence. **Revisit when** a host or a test outside map-sdk implements `MapContext`.

- **A faster in-view test for shapes.** _Deferred 2026-11-08 (map-sdk
  [#18](https://github.com/SJVAir/map-sdk/pull/18) review)._ map-sdk's `inView` could skip the
  exact test when a shape's label point or whole bbox is inside the view. The bbox pre-check
  already rejects most shapes, and no slowdown has been measured. **Revisit when** moving the map
  with many detailed shapes (all counties, a big plume day) is measurably slow.
  _Measured 2026-11-16 (map-sdk `0.1.0-beta.17`, session `map-sdk-d9`):_ 2500 sections in view
  cost 0.70 ms median (1.60 ms max) per move for `features()` plus the in-view test (Chromium,
  1200×800 map), well under a frame, so this stays deferred.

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
- **Region display names: ZIPs and tracts show bare codes ("93702"), and a city, urban area and
  CDP can share a name ("Arvin").** _Deferred 2026-11-05 (step 4 spec 2, the user)._ The server
  names these regions bare, so the picker, chips and titles show "93702"; the user wants "ZIP
  93702" built from metadata, not hardcoded. **Revisit when** sjvair.com adds a display name or
  a per-type name template to `regions/meta/`.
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
  cuts readings to whole numbers ("map-sdk milestone 2 review leftovers"), and the server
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

- **monitor-map 5.0: final-review minors from #131 and #132 (2026-11-09, monitor-map-18).**
  (1) No test checks that subscribing sends the current token after a user switch. **Why:** the panel's
  `{#key getApiToken()}` remounts the control, and that remount is tested. **Revisit:** if the subscribe path changes or
  mobile reports a wrong-account subscription. (4) Ruling: two cookie-only users
  (no `api_token`) switching in place don't remount the subscription control. **Revisit:** if mobile ever signs in
  without a token.
- **Smoke and collocation tap cards unchecked on a phone.** _Found 2026-11-25 (mobile #120/#121
  emulator QA, `mobile-d5`)._ With `tooltipOnTouch: false` on monitors and EV stations only, smoke,
  fire and collocation sites should keep their tap cards; fire was checked on the Android emulator,
  smoke and collocation weren't: the local stack had no smoke areas, and it has no collocation sites
  (0 `Calibrator` rows; they come from sjvair.com's `auto_assign_calibrators` command or the admin).
  They share fire's tap-card code path. **Why deferred:** no local data. **Revisit at** the user's
  iOS test if smoke is on the map that day, or when the local stack gets collocation sites.
- **monitor-map: a WebKit timeout in `legend-stacking`.** _Found 2026-11-25 (#146's CI,
  `monitor-map-ec`)._ The new `webkit` CI job failed once on "paints the narrow options panel above
  the legend" (a timeout); #145 passed WebKit on the same code, so it looks like a timing flake. Not
  rerun (the user's call: the release CI had passed). **Why deferred:** one failure, same code passed.
  **Revisit if** it fails again in WebKit CI; check the spec parks the pointer and waits for the toolbar's
  frame.
- **iOS Safari: tap detection in `@sjvair/map-sdk` `0.1.0-beta.24` is unchecked on a real iPhone.**
  _Found 2026-11-25 (map-sdk #41, `map-sdk-20`)._ The tap flag reads the press, because iOS 18.2+
  reports a tap's click as a mouse click (WebKit bug 282988), and a mouse move within 4 px and 1 s
  of a tap counts as part of it (iOS's stray mouse events). Tested only in Chromium's touch
  emulation, the Android emulator and the iOS simulator (the user's iOS test of mobile 5.0 on
  `5.0.0-beta.6`, 2026-11-25, iPhone 17 Pro simulator, iOS 26.5; the simulator turns clicks into
  touches, so it only partly covers a real finger). **Why deferred:** no real iPhone is available
  (the user, 2026-11-25). **Revisit at** the private preview if a tester has an iPhone, or on any
  iPhone report after launch: tapping a monitor or an EV station leaves no hover card, a tap
  elsewhere closes the station popup, and a desktop-style click isn't mistaken for a tap. Also unverified: Safari's `pointerType` for `element.click()` and VoiceOver activation (map-sdk treats `""` as never a tap).
- **map-sdk: "MapTiler Cloud API key is not set" console warning (found 2026-11-09).** Every map open logs it, because
  map-sdk deliberately puts the key on each request (`maptilerKeyTransform` in `src/lib/view/create-gl-map.ts`) rather
  than on `@maptiler/sdk`'s global `config.apiKey`, so two maps with different keys don't clash. Maps work. **Why
  deferred:** console noise only, and the design is intended. **Revisit:** if a map-sdk feature starts relying on the
  global config, or after launch (before map-sdk 1.1), to silence the warning. _(Retargeted 2026-11-25, the user: map-sdk ships as `1.0.0` at launch, and this isn't a go-live blocker.)_

- **map-sdk: Tab order to a click-pinned card.** _Deferred 2026-11-11 (map-sdk part 1, pinned
  card, final review; [map-sdk #23](https://github.com/SJVAir/map-sdk/pull/23))._ After a mouse
  click pins the card, Tab reaches the zoom controls and the List button before the card. Nothing
  announces how to reach it. From the feature list, Tab reaches it next. Why: non-modal and AA as
  it is. **Revisit on** an accessibility pass of the map or a screen-reader report.
- **map-sdk: the pinned card covers what's under it.** _Deferred 2026-11-11 (map-sdk part 1,
  final review)._ The card (z-index 3, taking the pointer) can sit over list rows and controls and
  takes wheel zoom over itself. Closing it with focus inside can leave `tabindex="-1"` on the map
  root. Why: that's what a pinned card does, and both are harmless. Part 5's toolbar (`0.1.0-beta.13`)
  sits above the card (its dropdowns and narrow panel), so the card no longer covers it. **Revisit**
  on an accessibility pass of the map, or if users report the card in the way.
- **map-sdk: a fire group pinned below zoom 10 stays pinned past it.** _Deferred 2026-11-11
  (map-sdk part 1, final review)._ HMS fire draws groups below zoom 10 and hotspots from it. A
  group's card pinned before zooming in stays after its layer stops drawing, until the next click
  elsewhere or Esc. **Revisit when** the HMS fire preset is next changed.
- **map-sdk: `MapContext`'s new members break hand-written fakes.** _Deferred 2026-11-11
  (map-sdk parts 1–2, final reviews)._ `pinned`, `unpin`, `setCardEnabled`, `togglePick`,
  `getPickWith`, `notice` and `clearNotice` are required members. A host test that builds a fake
  `MapContext` by hand gets a type error. Why: expected in a beta. **Revisit if** a host reports
  it, or before 1.0 (make internal members optional or move them off the public interface).
- **map-sdk: no warning for `pickWith: "modifier"` without the card.** _Deferred 2026-11-11
  (map-sdk part 2, final review; [map-sdk #25](https://github.com/SJVAir/map-sdk/pull/25))._ With
  the card off, a plain click in modifier mode only fires `featureclick`, so nothing visible
  happens. The README says to use them together. **Revisit if** a host gets caught by it (a dev-only
  `console.warn` on the first such click).
- **map-sdk: Shift-click does nothing on `pickWith: "click"` maps.** _Deferred 2026-11-11 (map-sdk
  part 2)._ MapLibre's box zoom takes every Shift press and suppresses the click. map-sdk turns a
  Shift release in place into a pick for `"modifier"` plugins only, so other maps (monitor-map)
  behave as before, and their documented "Shift-click adds" in `"multiple"` mode has never worked
  there. Cmd/Ctrl-click and a touch tap still add. **Revisit if** a host wants Shift-click in the
  default mode (extend the box-zoom pick to `"click"` plugins).
- **map-sdk: no schools store (`createSchoolsStore`).** _Deferred 2026-11-12 (the user, map-sdk
  part 4)._ The spec's section 4 called for a store in `./stores` on `getPesticideLocations`, with a
  region mode and a follow-the-view mode. Why: the dashboard loads its own data and passes plain
  `DataSource`s, and no other host (monitor-map 5.0, mobile) draws schools. The schools preset
  documents the feature properties a host supplies. **Revisit if** monitor-map, mobile, or another
  host wants schools without its own data layer. Checked against `@sjvair/map-sdk`
  `0.1.0-beta.22` in spec 7c; still true: 7c builds the schools data on the dashboard side
  (`src/lib/widgets/map/data/`), so this item stays for other hosts.
- **map-sdk: a focus point under a school, edge cases.** _Deferred 2026-11-12 (map-sdk part 4,
  reviews)._ The focus row is left out only while the school's badge is drawn at exactly the focus
  point's coordinates: a camera on a world copy (longitude past ±180), focus coordinates that lost
  digits (a URL, `toFixed`), or a basemap/theme switch (until the map settles) bring the row back.
  The view summary may still count the place twice right after a bubble splits, until the next
  move. Why: the dashboard takes the focus point from the school feature itself, at SJV zooms.
  Checked against `@sjvair/map-sdk` `0.1.0-beta.22` in spec 7c; still true: the dashboard's
  focus school takes the site's own coordinates (equal on three local sites), and a visual check
  showed one badge with the ring. **Revisit if** the place shows twice in practice.
- **map-sdk: schools' count bubbles, small gaps.** _Deferred 2026-11-12 (map-sdk part 4, final
  review)._ A type a newer server adds is drawn (no filter) and counted in a bubble's number but has
  no line in the bubble's tooltip; and `drawnAt` keeps every focus point it was asked about until
  teardown, re-checking each when the map settles. Why: three known types today, one focus point
  per tile. Also, a points plugin's `drawnAt` doesn't guard against a point layer missing from the
  style (unreachable today: teardown runs before every style change). **Revisit when** the server
  adds a location type, or a host moves the focus point often. Checked against `@sjvair/map-sdk`
  `0.1.0-beta.22` in spec 7c; still true.
- **map-sdk: the focus area's wash at the poles and the date line.** _Deferred 2026-11-11 (map-sdk
  part 3; seen in the globe screenshots)._ The wash's world polygon stops at ±85°, so on the globe
  the polar caps stay unwashed, and a faint seam shows along the antimeridian when zoomed far out.
  Why: neither is visible at the SJV zooms the dashboard uses. **Revisit if** a host shows a focus
  area zoomed out to the whole globe.
- **map-sdk: focus-area geometry checks are shallow.** _Deferred 2026-11-11 (map-sdk part 3, final
  review)._ `focusAreaPlugin` checks the geometry type and a Point's coordinates, not each polygon
  position: bad positions fail in MapLibre's worker, not with a clear error. Its winding test
  assumes closed rings (GeoJSON requires them), so an unclosed ring could leave the area washed
  too. Overlapping or nested MultiPolygon parts punch overlapping holes, which may draw oddly.
  Why: sjvair.com's GeoJSON is valid and its region parts don't overlap. **Revisit if** a host
  passes hand-made or third-party shapes.
- **map-sdk: the focus point's list row has no "place" cue.** _Deferred 2026-11-11 (map-sdk part 3,
  final review)._ Its row and accessible name are the label alone ("Lincoln Elementary"), among the
  monitors, so a screen-reader user can't tell it isn't a monitor. Why: the user chose the label
  alone (no reading, no "No level"). **Revisit on** an accessibility pass of the map, or with part 5
  if the list gets per-layer groups.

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
    - Fixed 50 ms waits before negative assertions in the notice card tests.
    - The day-refresh browser test ("a final past day isn't asked for again") is timing-sensitive
      under machine load (passes alone).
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

- **Summary period starts in standard time are stamped an hour early on production.**
  _Deferred 2026-11-04 (summary cache and place lookup; finding 2 of sjvair.com
  `docs/superpowers/reports/2026-11-03-summary-rollups.md`)._ Not fixed by the Pacific
  schedule change. **Cause found** (2026-11-04): the backfill job stepped its UTC-reloaded
  cursor by 24-hour days, so standard-time days, months, seasons and years landed at 23:00 the
  day before. Fixed in sjvair.com #305 (merged into `develop` 2026-11-04). Production's rows are repaired by
  `repair_summaries` at the deploy (steps in the deploy entry above). **Revisit when** #305 is
  deployed and the repair has run; local winter rows from a backfill may show the same stamps
  until then.
- **Region summaries are mostly missing on production.** _Deferred 2026-11-04 (summary cache
  and place lookup; finding 3 of the same report)._ **Cause found** (2026-11-04): the hourly
  region job took its hour from when it ran. Queued behind the monitor tasks, a start after the
  top of the hour summarized an hour with no monitor rows yet and wrote nothing. Fixed in #305.
  The production worker logs that would confirm it, and the refill, are in the deploy entry.
  **Revisit when** #305 is deployed and the region hours are refilled, before region-summary
  widgets ship.
- **Misaligned seasonal rows already in production.** _Deferred 2026-11-04 (summary cache and
  place lookup)._ The old UTC schedule wrote seasonal windows starting in May (for example
  `2026-05-01`); the Pacific fix only affects new runs. `repair_summaries` (#305) deletes them
  and rebuilds the real seasons at the deploy. **Revisit when** that repair has run.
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
  preset code; rasters need the raster plugin (below). **Revisit when** a widget or analysis
  needs one on a map.
- **map-sdk: monitor readings round in the list but are cut off in the tooltip.** _Deferred
  2026-11-08 (map-sdk parity defaults, [#15](https://github.com/SJVAir/map-sdk/pull/15); the
  user chose to fix fire only)._ The monitor tooltip cuts its reading to a whole number, as
  sjvair.com's map does, while the feature list and its accessible names round to the
  metadata's precision. Near a level boundary they disagree: a PM2.5 reading of 9.06 shows "9"
  in the box but "9.1 µg/m³, Good" in the list, and Moderate starts at 9.1. Fire values now use
  the same cut-off in the box, list and accessible names (`pointsPlugin`'s `truncateValues`);
  monitors were out of that work's scope. **Revisit when** monitor values or list formatting
  are next touched, or a user reports a number that disagrees with its level: turn on
  `truncateValues` for monitors (rows would then read "9.0").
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
- **Wind layer license.** _Found 2026-11-03 (map-sdk milestone 1 spec)._ `@maptiler/weather`
  is proprietary ("All rights reserved", only for use with an active MapTiler account), so
  map-sdk can't depend on it under the license policy. monitor-map 4.x uses it today. Options:
  monitor-map keeps wind as its own plugin outside map-sdk, or wind moves to an open data
  source. **Decided 2026-11-04 (the user, milestone 2 spec):** monitor-map keeps its own wind
  layer on `@maptiler/weather`; map-sdk only lets a host plugin add a custom layer in its
  draw-order slot. See "Wind from open data" below.
- **Wind from open data.** _Deferred 2026-11-04 (map-sdk milestone 2 spec, the user's call:
  "option 1 for now")._ A map-sdk wind plugin on open data, e.g. NOAA GFS winds (public
  domain) processed by the server into textures and drawn with an open-source wind layer
  (`webgl-wind`, ISC), would let every map, the dashboard included, show wind and drop the
  proprietary `@maptiler/weather`. It needs new server work and would look different, so it
  isn't on the go-live path. **Revisit if** the dashboard wants wind on a map, or to drop
  `@maptiler/weather`.
- **Server EV charger integration, then a map-sdk EV layer.** _Deferred 2026-11-04 (map-sdk
  milestone 2 spec, the user)._ EV chargers come straight from NREL (with a public key and a
  hardcoded ZIP list of the 8 valley counties plus Calaveras, Tuolumne, Mariposa, Mono and
  Inyo) and stay in monitor-map, since map-sdk layers read SJVAir server data. If the server
  integrates chargers (or at least serves the ZIP list, which would need ZIP regions for the
  5 mountain counties), map-sdk gets an EV layer through `@sjvair/sdk`. Needs a sjvair.com
  plan first. **Revisit when** the server integrates EV chargers, or a dashboard widget wants
  them.
- **map-sdk raster plugin.** _Deferred 2026-11-03 (map-sdk milestone 1 spec)._ The plugin
  interface and legends allow rasters, but nothing is built. **Revisit with** TEMPO on a map,
  or wind if it moves to an open raster source.
- **Mapping user GeoJSON or CSV files.** _Deferred 2026-11-03 (map-sdk milestone 1 spec, the
  user's call: "prepare for it")._ map-sdk's data sources accept plain GeoJSON and a
  host-supplied scale, so only the importer and a "pick a column and colors" step are missing.
  **Revisit when** users ask to put their own data on a map.
- **Arrow keys jumping to the nearest map feature.** _Deferred 2026-11-03 (map-sdk milestone 1
  spec)._ Keyboard and screen-reader users reach features through map-sdk's feature list (one
  tab stop, features in view). Spatial arrow-key navigation is tricky to get right and the
  list covers the need. **Revisit if** keyboard users find the list too indirect.
- **"hms-fire icon could not be loaded" warning in map-sdk's e2e tests.** _Found 2026-11-03
  (map-sdk milestone 1 build)._ The demo's browser tests log this MapLibre warning; fires still
  draw with their level icons, and the cause hasn't been traced (most likely the map asks for
  the icon before the plugin has added it). **Revisit when** someone next works on the fire
  plugin, or sooner if fire icons go missing on a map. Milestone 2 (map-sdk #4) couldn't
  reproduce it in the Chromium e2e, a probe spec, or the browser tests; the suspect is
  `pointsPlugin` adding icon images in `image.onload` after its layers.
- **map-sdk milestone 2 review leftovers.** _Deferred 2026-11-04 (map-sdk #4 reviews)._ Small
  gaps the reviews found that don't affect today's maps:
  - A collocation site whose collocated monitor isn't in the store shows no name for it (its
    id is available).
  - On a map 640px or narrower, data credits arriving after the user collapsed the credits
    re-open them, because the control is replaced. Data credits are blank today.
  - After `dispose()` mid-load, a load-once store (HMS, collocation) stays `loading`, as the
    monitors store does.
  - No e2e covers fire's zoom-10 switch or the Live map's click easing (client tests cover the
    layer zoom ranges).
  - Readings are cut to whole numbers on every map. A ppm-scale entry type such as CO would read
    "4" in Moderate's color.

  **Revisit when** the Map widget or monitor-map 5.0 hits one of these, after launch (before map-sdk 1.1), or
  if the dashboard shows a ppm-scale entry type. _(Retargeted 2026-11-25, the user: map-sdk ships as `1.0.0` at launch, and this isn't a go-live blocker.)_

- **map-sdk List button options leftovers.** _Deferred 2026-11-05 (map-sdk #5 review)._ Edge
  cases of the new `featureList` position and reveal that monitor-map's top-right setup and
  ordinary map sizes don't hit:
  - On a map under about 175px tall with the engine's controls, a top-right List button can sit
    past the map's bottom edge (the list shrinks, the button doesn't).
  - On a wide map, full credits plus several data credits can wrap along the whole bottom edge,
    under a bottom-left button or a left-hand panel's bottom (only the button's own corner and
    the far corner on its side are measured).
  - On a short map, a bottom-corner panel can grow under the selection bar.
  - Tab order stays engine controls → credits → List button; getting the button before the
    credits means mounting it inside the engine's control container, which is rebuilt when
    `active` toggles.
  - The panel's offsets are the custom properties `--mapsdk-list-near`/`-far`; a host setting
    those names would move it.

  **Revisit when** the Map widget allows very short maps or bottom-corner lists, data credits
  become non-blank, or after launch (before map-sdk 1.1). _(Retargeted 2026-11-25, the user: map-sdk ships as `1.0.0` at launch, and this isn't a go-live blocker.)_

- **map-sdk: plugin effects added from inside a host `$effect` can stop.** _Deferred 2026-11-05
  (the user; map-sdk #7)._ **✅ Fixed 2026-11-07 ([map-sdk
  #13](https://github.com/SJVAir/map-sdk/pull/13), merged b1ca49b):** plugin setup runs in a
  microtask, and `ready` waits for it; proven with `c-reset3.mjs` (Ozone 0 monitor layers on
  beta.2, 18 = PM2.5 with the fix). On npm in `0.1.0-beta.3` (`next`, 2026-11-08).
  monitor-map's workaround (#126) was reverted in monitor-map #128 (on beta.3, merged 2026-11-07). monitor-map found that a plugin's `ctx.effect` can stop re-running for
  good when the host adds the plugin from inside its own `$effect`. The cause: map-sdk's
  `plugin-host` creates the effect's `$effect.root` under whatever effect is active, and Svelte
  detaches that root when the host's effect re-runs. It reproduces in monitor-map (Svelte 5.57.0
  and 5.57.3) but not in map-sdk's client tests, across several models of that pattern, so no
  fix can be proven yet. monitor-map no longer triggers it (its add/remove runs outside the
  effect, monitor-map #126). **In progress (the user, 2026-11-07):** monitor-map keeps its
  workaround (#126) for now, but the map-sdk fix comes next. **Cause found 2026-11-07** (map-sdk
  session, reproduced with `c-reset3.mjs`, Ozone 0 layers vs 15 without the clusters toggle):
  a Svelte bug. When an effect re-runs, Svelte cuts loose the `$effect.root`s created inside it
  but keeps their sibling links, so walking one root also walks the later ones and leaves them
  never scheduled again. It needs 2+ roots under one effect, which the monitors plugin's
  `ctx.effect`s provide. **Fix approved (the user, 2026-11-07):** map-sdk sets plugins up in a
  microtask, outside the caller's code (spec and plan
  `docs/superpowers/{specs,plans}/2026-11-07-plugin-setup-outside-effects*` in map-sdk). A
  host-owned effect was tried and fails the same way.
- **map-sdk: report the Svelte root-detach bug upstream.** _Deferred 2026-11-07 (the user)._ A
  Svelte playground repro of the bug above: two `$effect.root`s created in one `$effect`, that
  effect re-runs, one update dirties both, then an update to the second alone never runs it. The
  20-line client-test version exists (untracked, in
  `map-sdk/.superpowers/c2-repro/svelte-repro/`, gitignored, with a `README.md`), plus
  the versions (5.57.0, 5.57.3) and the lines involved
  (`destroy_effect_children` keeps `next`; `Batch#traverse` climbs past the root). Why deferred:
  filing on Svelte's GitHub is public and needs the user's yes. Revisit: when the user says to
  file it, or when a Svelte release fixes it. map-sdk's microtask setup stays either way.
- **map-sdk: a middle, icons-only toolbar layout.** _Deferred 2026-11-11 (map-sdk's options
  toolbar spec, `docs/superpowers/specs/2026-11-11-options-toolbar-and-widget-needs-design.md` →
  "Deferrals"; recorded here 2026-11-12)._ The shared toolbar has two layouts, wide (joined
  dropdown buttons) and narrow (one options button and a panel), chosen by the map's width. A
  third layout between them, showing only the group icons, is left out. Why: two layouts are
  simpler to get right. Part 5's screenshots (2026-11-13) showed all five groups fitting on an
  ~800px map, just over 48rem, with no wrapping. **Revisit when** a tile width shows the wide
  layout cramped or wrapping badly (long host labels, or more groups).
- **map-sdk: toolbar edge cases left for later.** _Deferred 2026-11-13 (map-sdk part 5 reviews,
  [map-sdk #29](https://github.com/SJVAir/map-sdk/pull/29))._ A dropdown's height cap and side
  are measured only when it opens (a resize while open leaves them stale); a tile with less than
  about 12px below a trigger shows an empty dropdown; changing a group's `cluster` remounts it and
  loses focus; pieces mounted while the narrow panel is open aren't made inert; a Reset can write
  pollutant `"none"` when a host has no pollutants and no None row. Why: each is rare and
  harmless. **Revisit if** a host hits one, or on an accessibility pass of the map.
- **map-sdk: `basemap.resolve` and ids without a version.** _Deferred 2026-11-13 (map-sdk part 5
  checkpoint review)._ A saved id is matched to its basemap by the id without `-v<n>`; an id with no
  version at all goes to the default basemap rather than its own. MapTiler's ids all carry a
  version today. **Revisit if** MapTiler adds unversioned style ids.
- **map-sdk: no faint tint inside the focus area.** _Deferred 2026-11-11 (the same spec →
  "Deferrals"; recorded here 2026-11-12)._ sjvair.com's pesticides explorer tints the inside of
  its focus shape; map-sdk's focus area (part 3, `0.1.0-beta.11`) draws only the line, casing and
  the fade outside. Why: a tint would sit over the data, and the line and fade suffice. **Revisit
  if** the user wants the explorers' exact look.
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
- **map-sdk's demo page doesn't show the newer opt-in features.** _Deferred 2026-11-15 (the user,
  in map-sdk `0.1.0-beta.15`'s session `map-sdk-42`, [#32](https://github.com/SJVAir/map-sdk/pull/32))._
  Missing from the demo: regions with no figure drawn as outlines, plus the legend's "No data"
  row; `monitorsPlugin`'s `detail` and `figureLabel`, including the cluster line; the chevron on
  checkbox rows with children; and the narrow toolbar's search slot. Also missing since `0.1.0-beta.16`
  ([#33](https://github.com/SJVAir/map-sdk/pull/33)): "No data" in the list row, accessible name,
  tooltip and ViewSummary for no-figure outlines, the unfilled list swatch, and the Legend's
  no-figure swatch on `--swatch-outline-*`. The trigger below fired with beta.16 and wasn't raised
  then (the prompt didn't carry it); the user set the new trigger on 2026-11-15. Why: the user wants the demo
  updated, but not in that PR. The demo isn't shipped, so the package is unaffected. `0.1.0-beta.22` (map-sdk #39) shows its own new options in the demo, and the older ones listed stay missing. **Revisit when** the user asks, or after launch (before map-sdk 1.1). _(Retargeted 2026-11-25, the user: map-sdk ships as `1.0.0` at launch, and this isn't a go-live blocker.)_
- **map-sdk: one frame of tint at a tile edge when the lens recentres.** _Deferred 2026-11-17 (the
  user, map-sdk `0.1.0-beta.21`, session `map-sdk-f0`)._ From beta.21 the lens hides its townships
  once the sections' source has loaded, so it no longer flashes them clear. But MapLibre swaps a
  GeoJSON source's tiles one at a time. When the view spans several tiles that finish in different
  frames, the sections in an early tile can draw one frame before the townships under them hide,
  and the townships show through as a tint, never clear. Seen in 1 of 3 small-grid runs and 0 of 30
  recentres on a dashboard-like grid. **Why deferred:** rare, one frame, and only a tint. Fixing it
  needs per-tile hiding or double-buffered section sources. **Revisit when** someone notices a tint
  at a tile edge on recentre.

## Widgets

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
- **`@sjvair/sdk`'s pesticide map functions don't take CDPR codes.** _Deferred 2026-11-16 (the
  user, sdk-js session `sdk-js-99`, for `5.0.0-beta.12`/`13`)._ `getActivePesticideNotices`,
  `getPesticideSections` and `getPesticideTownships` expose only the sqid filters (`chemical_id`,
  `product_id`, `commodity_id`) and `aerial_ground`, not the server's CDPR-code `chemical`,
  `product`, `commodity` or SprayDays-wording `method`. Why: nothing calls them (the dashboard uses
  `pesticides/place/`'s sqids). Adding them later isn't a breaking change. **Revisit when** an app
  needs to filter by CDPR codes (for example, porting the Pesticides explorer onto the SDK).
- **`@sjvair/sdk` doesn't wrap `pesticides/notices/archive/`.** _Deferred 2026-11-16 (the
  user, sdk-js session `sdk-js-99`, for `5.0.0-beta.12`)._ Nothing calls it: the Map shows a
  past day's notices through `notices/active/?date=`. The archive takes the same parameters, plus
  year and month. **Revisit when** an app needs past notices by year or month (a notices history
  view or a past-notice list), not by day.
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
    (T6b-c). It flaked in a default-zone run and passed when run alone (twice). **Revisit if** it
    fails again in CI.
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
- **Mobile app on the new alert-rule endpoints.** _Deferred 2026-09-28._ Release 2 keeps
  mobile working through the legacy subscription endpoints, but dashboard-only rules
  (regions, forecasts, pesticide notices) don't appear in the app. **Revisit when**
  Release 2 ships, or when mobile users ask to see or manage those rules. Needs an
  approved mobile plan.
- **Remove the legacy subscription endpoints.** _Deferred 2026-09-28._ They remain a
  compatibility layer over alert rules, with usage logged by app version. **Revisit when**
  mobile **and** any sjvair.com pages use the new rule endpoints, **and** legacy usage
  has been near zero for a set period (e.g. 4–8 weeks), or a mobile minimum-version
  prompt guarantees nobody needs them. Removing them doesn't affect anyone's alerts.
- **Mobile app push for alerts (`mobile`).** _Deferred 2026-09-24._ No FCM/APNs setup
  exists in `mobile` or the server. **Revisit when** `mobile` plans push
  notifications; needs its own approved plan.

## Mobile app (`../mobile`)

- **Retire the old air-quality `levels` format in `monitors/meta/`.** _Deferred 2026-11-03
  (sjvair.com step 3 spec 1, the user's call)._ Spec 1 keeps each entry type's existing
  `levels` dict (uppercase keys, `name`, `range` with "next minus 0.1"), adding only `tier`,
  and serves the shared-shape `scale` alongside it for the dashboard. Why: installed mobile
  apps read the old dict through sdk-js for alert levels and subscriptions
  (`MonitorSubscription.svelte`, `Subscriptions.svelte`, `alert-level.ts`) and can't be
  forced to update; monitor-map reads it too. Both formats come from the same `LevelSet`,
  with a test that they agree. **Revisit when** a mobile release reads `scale` and the
  monitor-map rebuild on map-sdk ships: mark `levels` deprecated, then remove it once older
  app versions have aged out. **Resolved by sjvair.com spec 5,
  [#306](https://github.com/SJVAir/sjvair.com/pull/306) (open into `develop`, 2026-11-04):** the user
  decided to remove `levels` outright rather than deprecate it, since mobile, map-sdk and
  monitor-map all update to `scale` before `develop` is released the same day. `LevelSet.as_dict`
  is gone too; the SDK side is TODO "Release 1, step 3" → "Removing `levels` from the SDK".
- **Mobile migration to `map-sdk` and the rebuilt monitor-map (5.0).** _Deferred
  2026-09-28; updated 2026-10-13; **now on the go-live path** (the user, 2026-11-04: the updated mobile app and sjvair.com `develop` are released the same day, with map-sdk on the latest sdk-js, monitor-map rebuilt on map-sdk, and mobile on that monitor-map, all done before `develop` is released; mobile auto-updates, most likely overnight, the day a release is published)._ It no longer waits: it
  must be done before sjvair.com `develop` is deployed (see the deploy entry). The mobile app
  is on monitor-map `^4.2.0` and keeps working on 4.x. It depends on
  `@sjvair/monitor-map/core` (`monitorsManager` as an app-wide store,
  `provideMonitorMapRouter`) and `/routes` (`monitorMapRoutes`), which the rebuild must
  keep. **Revisit when** the monitor-map 5.0 rebuild is far enough along to migrate onto. Bundle the
  other mobile follow-ups into the same effort where timing allows: the new alert-rule
  endpoints, and the hardcoded PM2.5 scale unless it has already shipped with the
  breakpoint fix. Needs a mobile plan and an app release (explicit approval; publishing
  a GitHub Release there ships to TestFlight and the Play beta track).
- **Mobile: move `@sjvair/sdk` to `^4.7.0` when taking monitor-map 4.3.0.** _Noted
  2026-10-21 (monitor-map SDK 4.7 design)._ Mobile depends on the SDK directly (`^4.6.0`)
  and calls `setOrigin` on its copy. monitor-map 4.3.0 needs `^4.7.0`. Without the bump,
  npm can nest a second SDK under monitor-map whose requests ignore mobile's origin.
  **Revisit when** mobile next updates its monitor-map dependency. Needs a mobile plan and
  an app release (explicit approval). **Update 2026-11-05:** monitor-map 5.0 makes
  `@sjvair/sdk` a peer dependency (`^5.0.0-beta.3`), so mobile's own copy is the only one;
  the mobile migration onto 5.0 takes the SDK 5.0 beta instead of `^4.7.0`.
- **Mobile app's hardcoded PM2.5 scale.** _Noted 2026-09-28; widened 2026-10-13._ Three
  files hardcode the pre-2024 scale: `src/components/PMGauge.svelte`
  (12.1/35.5/55.5/150.5/250.5), `src/lib/colors.ts` (`pmValueColors`,
  `ozoneValueColors`), and `src/components/AirQualityGuidelines.svelte`. Only its Alerts
  and Subscriptions screens read levels from metadata. The sjvair.com breakpoint fix
  doesn't reach these. **Revisit when** the server fix (sjvair.com #288, in `develop`
  since 2026-10-20) is on its way to production (ideally they read metadata levels), or
  with the mobile migration, whichever comes first. Needs a mobile plan and an app release
  (explicit approval).

- **Mobile dev proxy still points at API v1.** _Noted 2026-10-19 (Alerts fix)._
  `vite.config.ts` proxies only `/api/1.0` to `localhost:8000`, but the app calls
  `/api/2.0` through the SDK at the full origin from `VITE_DEV_URL`, so the proxy is never
  used. Harmless leftover. **Revisit with** the next mobile build-tooling change, or the
  mobile migration. Needs a mobile plan.
- **Monitors without a county show a bare "County".** _Noted 2026-10-20 (Alerts QA)._ The
  Alerts and Subscriptions screens render `{monitor.county} County`, so a monitor with no
  county reads "County". Pre-existing, not caused by the Alerts fix. **Revisit with** the
  next change to those screens. Needs a mobile plan and an app release.
- **Mobile tab bar doesn't highlight Monitor Map while a monitor is open.** _Noted
  2026-11-15 (mobile #117 emulator QA)._ `src/app/layout/TabBar.svelte` marks the tab
  active with `isActive("/monitor-map/")`, an exact match, so on
  `/monitor-map/monitor/:id` neither tab is highlighted. Pre-existing in mobile's own
  code, not caused by the monitor-map `5.0.0-beta.2` re-pin, and kept out of that
  chore. **Revisit with** the next change to mobile's tab bar or routing, or before
  mobile 5.0.0's go-live release if the user wants it fixed then. Needs a mobile plan and
  an app release.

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

- **Translations and language switching.** _Deferred 2026-09-24; re-checked 2026-10-13._ The
  server now has empty locale catalogs (es, tl, hmn; 395 untranslated entries each) and
  sends SMS in the user's language, but no actual translations exist and there's no
  timeline; the app ships English-only but translation-ready (see
  `ARCHITECTURE.md` → "Internationalization"). Deferred together: Spanish, Filipino (tl),
  and Hmong (hmn) message files; a language picker (saving to `User.language` when
  signed in); translated content for sjvair.com's catalogs (metadata labels/guidance, alert
  text; the mechanism already sends SMS in `User.language`); per-language metadata
  caching; a formatting fallback
  for `hmn` (thin CLDR/`Intl` data); i18n in monitor-map and mobile (`map-sdk` is translation-ready via its `messages`
  provider but ships English defaults). Health guidance
  and alert text need human translation or review, not machine-only. **Includes the monitor
  meta's new strings** (the user, 2026-11-12, sjvair.com #332 follow-up): the two
  `monitor_groups` labels and the 8 pollutant descriptions are `gettext_lazy`, so
  `makemessages` picks them up, but they aren't translated now: the catalogs have no
  translations yet, and translating only these would mix languages in the meta. **Revisit when**
  translators or funding for translation are available (the es/hmn/tl translation work).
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
- **"The live region is polite and announces" flakes under full-suite load.** _Noted 2026-11-05
  (step 4 spec 2 final checks)._ `src/lib/components/dashboard/dashboard.browser.test.ts`
  checks the region is still empty two animation frames after a repeated `announce`, assuming
  both frames land inside `ANNOUNCE_GAP_MS` (100 ms). Under a loaded full `npm run test` run
  they sometimes don't, so the text is already back; it failed in 2 of 4 local full runs and
  passes alone (3/3). Neither the test nor the announcer changed in spec 2; the suite just grew.
  **Revisit when** it flakes in CI, or when touching the announcer: assert against the gap with
  fake timers instead of frames.
- **Two more browser tests flake under full-suite load.** _Noted 2026-11-08 (step 4 spec 3b)._
  Each failed once in six back-to-back local `npm run test` runs and passed in the rest; neither
  file changed in spec 3b:
  - `src/lib/components/dashboard/arranging.browser.test.ts`, "a keyboard resize animates the
    frame's size, not under reduced motion": the 200 ms width animation can finish before the
    poll first sees it (0 animations, not 1).
  - `src/lib/components/a11y/live-region.browser.test.ts`, "a toast shown just before its dialog
    closes is read once, from the page": the page region was still empty when checked.

  **Revisit when** either flakes in CI, or when touching that test: check the animation is
  started with a paused or longer-running animation, and wait on the announcement rather than a
  fixed moment.

- **Some browser tests flake under full-suite load.** _Noted 2026-11-11 (step 5 spec 1)._ In
  full local `npm run test` runs on a busy machine (other sessions' checks plus the local
  stack's heavy :40 window), one or two of these failed per run and each passed alone:
  `src/lib/widgets/chart/chart-size.browser.test.ts` ("with two strips the main plot keeps half
  the plot area"), `src/lib/components/dashboard/PlaceBar.browser.test.ts` ("the starter shows
  Showing Fresno County · Change place") and `src/lib/components/dashboard/arranging.browser.test.ts`
  ("a keyboard resize animates the frame's size, not under reduced motion"). They're timing
  checks (sizes after layout, an animation), not wrong behaviour. **Revisit when** one fails in
  CI, or when touching the test: wait on the settled state (a poll on the final size, or the
  animation's end) instead of a fixed moment.
- **An arranging test flakes in CI under full-suite load.** _Noted 2026-11-22 (step 5 spec 7c,
  Task 1)._ On `step-5-spec-7c-flake`, whose `ci.yml` ran `npm test` three times per run,
  `src/lib/components/dashboard/arranging.browser.test.ts`, "autoscroll asks for animation frames
  only while the pointer is in the edge zone" failed in one pass ("expected 0 to be greater than
  0": no frame was asked for in its 150 ms in the edge zone), in run 45099112411. Not fixed in spec
  7c: a timing check, likely starved by the load. **Revisit when** it fails in CI again, or when
  touching that test: wait on the autoscroll's first frame rather than counting frames in a fixed
  150 ms. _The same file's "a pointer resize animates the frame's size as it snaps" failed in CI
  again on 2026-11-24 (step 6 spec 2) and was fixed: it counts size animations as they start
  (`Element.prototype.animate`), not while they run._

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
  **Revisit when** it fails again: keep a trace on failure for the Firefox job and look at what
  holds the Data Portal open.
- **"A resize animation redraws once, after it ends" flaked in CI.** _Noted 2026-11-12 (step 5
  spec 2, PR #56)._ `src/lib/charts/time-chart.browser.test.ts` failed once with "expected 640 to
  be less than 640" (the frame's width read before the 640 → 400 px animation's first frame had
  moved it) and passed on rerun. Neither the test nor the chart changed in spec 2. The user
  decided 2026-11-12 to leave it here rather than fix it before merging #56. The fix: pause the
  animation at its midpoint (`animation.pause()`, set `currentTime`) instead of a fixed 120 ms
  wait, check the frame shrank and the canvas didn't redraw, then let it finish. **Revisit
  when** it fails again, or with the next change to the charts (a small PR into `main`, as #55).
- **"Keyboard stepping moves the strips' cursors with the main one" flaked in CI.** _Noted
  2026-11-14 (step 5 spec 3, PR #57)._ `src/lib/charts/time-chart.browser.test.ts` failed once in
  #57's first CI run (run 43532224724, Chromium) with "expected 0 to be greater than 0" ("Matcher
  did not succeed in time"), passed 22/22 run alone locally, and passed on rerun. The branch
  changed nothing under `src/lib/charts`. A full local `npm run test` under load on 2026-11-13 also
  failed once in this file, probably the same test (not confirmed). It's a timing check like the
  resize one above: the poll gave up before the strips' cursors had moved. **Revisit when** it
  fails again, or with the next change to the charts: wait on the cursors' settled position
  rather than a fixed poll window.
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
- **Restyle monitor-map, mobile, and map-sdk's defaults to the family palette.** _Deferred
  2026-11-03 (design pass spec)._ The design pass's palette is meant for every SJVAir app, but
  restyling the others now would change live apps before the dashboard has proven the look.
  Token names stay shadcn's (plus `--link`, `--highlight*`, `--card-border`, `--shadow-card`,
  `--shadow-lifted`, `--radius-control`, `--chart-1…5`, `--overlay`), so each app can copy the
  token blocks.
  `map-sdk`'s legends and tooltips should use the same names and inherit the dashboard's theme
  (the token list goes to the map-sdk session after the design pass's first PR).
  **Revisit when** the dashboard launches. Each repo needs its own approved plan.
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
- **monitor-map: `setRequestDefaults`.** _Ruled out 2026-10-21 (monitor-map SDK 4.7
  design)._ monitor-map passes request options per call and never sets the SDK's page-global
  defaults, because it runs inside host apps that own those settings. **Reopen if** a host
  needs monitor-map to set a header the host can't set itself.
- **monitor-map: border EV ZIPs not added (Galt 95632, Isleton 95641, Discovery Bay 94505).**
  _Ruled out 2026-11-07 (monitor-map 5.0; the user left it to the coordinator)._ The EV
  chargers' ZIP list (`src/lib/ev-stations/zip-codes.ts`) is the user's scraped per-county list
  for the 13 counties, minus ZIPs with no land in them (the 5.0 check against the Census ZCTA
  file, which dropped Livermore 94550, Hollister 95023 and the typo 09534). These three have some
  land in San Joaquin (30.6%, 3.4%, 0.1%) but were never on the list, and adding them would need
  an inclusion rule nobody has set; the ZIP filter would also bring in chargers that sit mostly
  in the towns, outside the valley. **Reopen if** users ask for chargers just over the county
  line, or a rule for border ZIPs is set (e.g. a minimum land share).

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
