# Welcome tour and "How do I…" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** A two-chapter welcome tour (plus a viewer version and a Data Portal look), offered by
a non-modal card, and a searchable "How do I…" list in Help; "Clear my data" renamed "Clear
browser data".

**Architecture:** A pure step engine (`src/lib/tour/engine.ts`) runs four flows described as
data. A small always-loaded host (`TourHost.svelte`, `launch.svelte.ts`, `signals.ts`,
`flags.ts`) decides when to offer and lazy-loads the runner, which pins each stop to a real
control (`data-tour` hooks) with a non-modal bits-ui Popover. Tour and help text are Markdown
messages rendered through the Notes block renderer, with button names passed in as escaped
parameters. "Seen" state is a new synchronous device-level adapter, `platform.tour`.

**Tech Stack:** Svelte 5 runes, bits-ui Popover/Dialog/Collapsible (shadcn-svelte), Tailwind v4
tokens, Paraglide, `marked` via `toNoteBlocks`, Vitest (unit + browser), Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-12-08-welcome-tour-design.md` (approved by the user
2026-12-08). Read it first; this plan argues from it.

## Global Constraints

- WCAG 2.2 AA; full keyboard path; skip, dismiss, reopen; `prefers-reduced-motion`; never colour
  alone. Stops are non-modal dialogs (`role="dialog"`, no `aria-modal`; W3C APG Dialog pattern).
- Every string through Paraglide; no concatenated sentences; nothing English stored. Button names
  inside tour/help text are message **parameters** filled from the button's own message.
- No raw HTML, no `{@html}`: Markdown goes through `toNoteBlocks` + `NoteBlocks.svelte`.
- Never `localStorage` outside `src/lib/platform/web/`; the tour's state is `platform.tour`.
- Theme tokens only (`src/lib/theme/token-discipline.test.ts`); Tailwind v4; Svelte 5 runes.
- Initial bundle: only `signals.ts`, `flags.ts`, `launch.svelte.ts`, `TourHost.svelte` and the
  Help items join it; everything else is a lazy chunk. Soft budget 250 KB compressed (217 KB at
  #80); report the number, don't stop under it.
- No analytics, no telemetry of tour use; `platform.tour` holds only the flags and counts below.
- Phone breakpoint: the grid stacks below `md` (about 768 px). Stops become bottom sheets there.
- Offer card: shown after paint, `position: fixed`; stops after **3** visits shown unanswered
  (a visit = a page load on which it was shown).
- Tests: per task run only the touched test files + `npm run check` + `npm run lint`; full
  suites once in the last task. Vitest suites one after another, never in parallel. Times in
  tests match `( PT)?`. Subagents never `git stash`; stage by path.
- Commits: no Claude/AI attribution and no `Co-Authored-By`/`Claude-Session` lines, in commits
  or the PR. Pushes to `welcome-tour` are fine; merges need the user's explicit yes.
- Prettier doesn't rewrap Markdown prose: wrap at 100 by hand, then `prettier --write`/`--check`.

## Review Focus

1. **The tour's target is missing or hidden** (no widgets, place bar closed, a widget
   minimized, the Map's frame still loading): the stop is skipped or retargeted, never pinned
   to nothing. Pinned by Task 4's `skips a stop whose target is gone` and Task 6's
   `retargets Change place to the dashboard menu when the bar is closed`.
2. **The person leaves mid-tour** (Back button, Cancel in the Data Portal, closing the Add widget
   menu, a reload): the tour pauses with Resume/End tour, or ends quietly on reload; never a
   stuck popover. Pinned by Task 4's `pauses on an unexpected route` and Task 9's E2E
   `Cancel in the Data Portal pauses the tour`.
3. **Existing tests and real visitors meet the card unexpectedly** (E2E clicks covered, axe on
   a page with the card): every existing E2E runs with the offers answered by default (Task 1's
   fixture); the card never shows while a dialog, fullscreen widget or toast is up. Pinned by
   Task 7's `waits while a toast is showing` and `waits while fullscreen`.
4. **A translation names a button differently from the button**: every bold name is a parameter
   from the button's message. Pinned by Task 3's `every tour and help message names buttons only
   through parameters` (no literal `**…**` around a known button label).
5. **Phone layout**: stops on a 390×844 viewport keep the target visible above the sheet and
   don't cover the focused control (WCAG 2.4.11). Pinned by Task 9's phone E2E
   `stop sheet leaves its target visible`.

---

## File map

Create:

- `src/lib/tour/flags.ts`: pure offer rules over `TourFlags`.
- `src/lib/tour/signals.ts`: a tiny event bus (`emitTour`, `onTour`) for app events the tour
  waits on.
- `src/lib/tour/launch.svelte.ts`: tour state shared by the shell (`tourState`, `startTour`,
  `loadRunner`).
- `src/lib/tour/TourHost.svelte`: mounted in `App.svelte`; decides offers; lazy-loads the card
  and runner.
- `src/lib/tour/targets.ts`: `TargetId` names and `targetSelector()`.
- `src/lib/tour/engine.ts`: the pure step engine.
- `src/lib/tour/flows.ts`: the four flows as data.
- `src/lib/tour/TourRunner.svelte`, `TourStop.svelte`, `OfferCard.svelte`: the lazy UI.
- `src/lib/help/markdown-params.ts`: `escapeMarkdownText`, `withNames`.
- `src/lib/help/howto.ts`: the 14 questions as data.
- `src/lib/help/HowToDialog.svelte`: the lazy "How do I…" dialog.
- `e2e/tour.spec.ts`, `e2e/how-do-i.spec.ts`.

Modify: `src/lib/platform/types.ts`, `memory.ts`, `capability-contract.ts`,
`web/storage.ts`, new `web/tour.ts`; `messages/en.json`; `src/lib/notes/messages.ts`;
`HelpMenu.svelte`; `App.svelte`; the components carrying `data-tour` hooks (Task 5);
`src/routes/GetData.svelte`, `src/lib/actions/dashboard.ts` (`addWidget`),
`src/routes/SharedPage.svelte` (signals); `lazy.svelte.ts`/`LazyDialogs.svelte` (the How do I
dialog); `e2e/fixtures.ts`; tests naming "Clear my data"; `ARCHITECTURE.md`; `DEFERRED.md`.

---

### Task 1: `platform.tour`, the device-level flags

**Files:**

- Modify: `src/lib/platform/types.ts` (new types, `Platform.tour`), `src/lib/platform/memory.ts`,
  `src/lib/platform/capability-contract.ts`, `src/lib/platform/web/storage.ts:363`
- Create: `src/lib/platform/web/tour.ts`, `src/lib/platform/web/tour.test.ts`
- Modify: `e2e/fixtures.ts`
- Test: `src/lib/platform/memory.test.ts` and `web/storage.browser.test.ts` (both run the
  contract)

**Interfaces:**

- Produces (in `types.ts`):

```ts
export type OfferState = { answered: boolean; shown: number }; // shown: visits, 0–3
export type TourFlags = {
	dashboardOffer: OfferState; // the dashboard card (owner and viewer share it)
	portalOffer: OfferState; // the Data Portal card
	copyOffer: OfferState; // "add a widget to your copy", after Make a copy
	chapter2Done: boolean;
};
export const FRESH_TOUR_FLAGS: TourFlags; // all { answered: false, shown: 0 }, chapter2Done false
/** The tour's per-device flags (not per space, not synced; cleared by `reset.clearAll`). */
export interface TourFlagStorage {
	read(): TourFlags;
	write(flags: TourFlags): void;
}
```

- `Platform.tour: TourFlagStorage`. Web: key `sjvair-workspace:tour` (under `KEY_PREFIX`, so
  `clearAll` already removes it), JSON, validated with a zod schema; anything invalid or
  unreadable reads as `FRESH_TOUR_FLAGS`; blocked storage writes are dropped silently.
- Memory: `MemoryPlatformOptions.tour?: TourFlags`, **default all answered** (tests don't meet
  offers unless they pass `FRESH_TOUR_FLAGS`); `reset.clearAll()` sets it to
  `FRESH_TOUR_FLAGS`.
- `e2e/fixtures.ts`: an option fixture `tourOffers: boolean` (default `false`). When `false`,
  an init script writes answered flags to `sjvair-workspace:tour` **only if the key is absent**
  on every context it covers (`context` and `newWatchedContext`).

- [ ] **Step 1: Contract tests** in `capability-contract.ts`:
      `tour flags round-trip` (write a mixed value, read equal) and
      `clearAll resets tour flags` (write, `await p.reset.clearAll()`, read equals
      `FRESH_TOUR_FLAGS`). Unit test `web/tour.test.ts`: `reads garbage as fresh`
      (`"{"`, `'{"dashboardOffer":1}'`, null storage) and `shown is clamped to 0–3`.
- [ ] **Step 2: Run** `npx vitest run src/lib/platform/memory.test.ts src/lib/platform/web/tour.test.ts`
      — FAIL (`tour` undefined).
- [ ] **Step 3: Implement** the types, `createWebTour(storage: Storage | null): TourFlagStorage`
      in `web/tour.ts`, the memory twin, and wire both platforms.
- [ ] **Step 4: Run** the two files above, then
      `npx vitest run --project browser src/lib/platform/web/storage.browser.test.ts` — PASS.
- [ ] **Step 5: E2E fixture.** Add `tourOffers`; run `npx playwright test e2e/starter.spec.ts
--project=chromium` — PASS (nothing visible changes yet).
- [ ] **Step 6:** `npm run check && npm run lint`, then commit
      `Tour: per-device tour flags in the platform adapter`.

### Task 2: "Clear my data" becomes "Clear browser data"

**Files:** `messages/en.json` (`clear_data_button`, `clear_title`; read `clear_body` and adjust
only if it says "my data"); tests that find it by name:
`src/lib/components/dialogs/privacy-dialog.browser.test.ts`,
`src/lib/components/dialogs/clear-data.browser.test.ts`, `e2e/a11y.spec.ts`,
`e2e/backup.spec.ts`, `e2e/safety.spec.ts`, `e2e/csp-walk.ts` (grep `-i "clear my data"`
across `src` and `e2e` again first); code comments in `starter.ts`, `lazy.svelte.ts`,
`app.svelte.ts`, `App.svelte`; `ARCHITECTURE.md` mentions (wording only, decisions unchanged).

- [ ] **Step 1:** Update the tests to the new names (`"Clear browser data…"`, dialog title
      `"Clear browser data?"`); run the two browser test files — FAIL.
- [ ] **Step 2:** Change the two messages (keys unchanged), comments and `ARCHITECTURE.md`.
- [ ] **Step 3:** Run the two browser files and `npx playwright test e2e/safety.spec.ts
e2e/backup.spec.ts e2e/a11y.spec.ts --project=chromium` — PASS.
- [ ] **Step 4:** check + lint; commit `Rename "Clear my data" to "Clear browser data" (the user)`.

### Task 3: Button names as parameters; the welcome Note's new line

**Files:**

- Create: `src/lib/help/markdown-params.ts`, `src/lib/help/markdown-params.test.ts`,
  `src/lib/help/messages.test.ts`
- Modify: `messages/en.json` (`starter_note_welcome`, plus `tour_take`, `howto_open`,
  `tour_add_widget_howto` used by the Note and Help), `src/lib/notes/messages.ts`
- Test: `src/lib/notes/options.test.ts`, `src/lib/widgets/notes/NoteWidget.browser.test.ts`,
  `src/lib/starter/starter.test.ts`

**Interfaces:**

- Produces:

```ts
/** Escapes Markdown-significant characters so a label renders as plain text: \ ` * _ [ ] < & ~ #. */
export function escapeMarkdownText(text: string): string;
/** Calls a message with each name escaped (the names are other messages' output). */
export function withNames<P extends Record<string, string>>(
	message: (params: P) => string,
	names: { [K in keyof P]: () => string }
): string;
```

- `NOTE_MESSAGES.starter_note_welcome` becomes
  `() => withNames(m.starter_note_welcome, { change: m.place_bar_change, changeMenu: m.dashboard_change_place, help: m.help_menu, tour: m.tour_take })`.
- New `starter_note_welcome` (exact copy): `**Welcome to the SJVAir Dashboard.** These widgets
show air quality for one place. Use **{change}** above, or **{changeMenu}** in the dashboard's
⋯ menu, to pick your school, city or ZIP Code. You can move, resize or add widgets, and your
first change saves the dashboard as your own. This is a Note: edit it or delete it any time.
New here? Open **{help}** (the ? at the top) and choose **{tour}**.`
- `tour_take`: `Take the tour`; `tour_add_widget_howto`: `How do I add a widget?`;
  `howto_open`: `How do I…`.

- [ ] **Step 1: Tests.** `markdown-params.test.ts`: `escapes emphasis and links`
      (`escapeMarkdownText("a*b_[c]")` renders via `toNoteBlocks` as the single text run
      `a*b_[c]`); `withNames fills escaped names`. `messages.test.ts`:
      `every tour and help message names buttons only through parameters`: for every key starting
      `tour_`, `howto_` or equal to `starter_note_welcome`, no `**X**` where X equals the English
      of any message used as a button label in Tasks 3–8 (`place_bar_change`,
      `dashboard_change_place`, `help_menu`, `tour_take`, `add_widget`, `undo`,
      `widget_edit_data`, `widget_move`, `widget_size`, `widget_rename`, `widget_download_csv`,
      `get_data_download_csv`, `get_data_save`, `get_data_places_change`, `shared_make_copy`,
      `share_action`, `restore_version_action`, `dashboard_notifications_menu`,
      `dashboard_new_from_starter`, `dashboard_duplicate_for_another_place`, `account_sign_in`,
      `widget_chart_title`). Update the Note tests to expect the new rendered text (the bold
      run `Change place` still matches the bar's button).
- [ ] **Step 2: Run** the new and updated files — FAIL.
- [ ] **Step 3: Implement**; the starter's LCP element is the same Note, painted the same way.
- [ ] **Step 4: Run** them — PASS. Check the phone fit by running
      `src/lib/components/dashboard/phone-note.browser.test.ts` — PASS (if the starter Note's
      phone rows change, update the expectation and say so in the commit).
- [ ] **Step 5:** check + lint; remove the `DEFERRED.md` entry "The welcome Note's bold 'Change
      place' must match the bar's button" (done: names are parameters); commit
      `Notes: button names in the welcome Note come from the buttons' messages`, saying in the
      message that the match with the bar's button is now structural, so the DEFERRED entry is
      done.

### Task 4: The step engine and the flows

**Files:**

- Create: `src/lib/tour/events.ts` (the `TourEvent` type only, so `signals.ts` in Task 5 can
  import it without the engine), `src/lib/tour/targets.ts`, `src/lib/tour/engine.ts`,
  `src/lib/tour/flows.ts`, `src/lib/tour/engine.test.ts`, `src/lib/tour/flows.test.ts`
- Modify: `messages/en.json` (every `tour_` message in the copy table below)

**Interfaces:**

```ts
// targets.ts
export type TargetId =
	| "dashboard-picker" | "place-bar-change" | "dashboard-menu" | "widget-menu" | "undo" | "help"
	| "add-widget" | "add-widget-menu" | "portal-heading" | "portal-when" | "portal-where"
	| "portal-what" | "portal-preview" | "portal-add" | "portal-save" | "portal-download"
	| "shared-heading" | "make-copy" | "added-widget";
export function targetSelector(id: TargetId, env?: { addedWidgetId?: string }): string;
// `[data-tour="<id>"]`; "added-widget" → `[data-tour-widget="<env.addedWidgetId>"]`

// events.ts (re-exported by engine.ts)
export type TourEvent =
	| { kind: "route"; route: RouteKind }
	| { kind: "add-menu-open" } | { kind: "add-menu-closed" }
	| { kind: "widget-added"; via: "portal" | "direct"; widgetId: string }
	| { kind: "copy-made" };
export type RouteKind = "dashboard" | "shared" | "portal" | "other";

// engine.ts
export type FlowId = "chapter1" | "chapter2" | "portal" | "viewer";
export type TourEnv = {
	route: RouteKind;
	starter: boolean; // the built-in starter is showing
	portalAction: "add" | "save"; // which button the Data Portal's bar shows
	portalDownload: boolean;
	portalHasWhen: boolean;
	addedWidgetId?: string; // from the last widget-added event (the runner keeps it)
	exists(target: TargetId): boolean; // in the DOM and not inside an inert/hidden ancestor
};
export type Stop = {
	id: string;
	target: TargetId;
	title: string;
	body: string; // Markdown (names already escaped via withNames)
	waits: boolean; // no Next button; advances on its event
	buttons: "nav" | "chapter2-offer" | "direct-added" | "done";
	step: number; total: number; // counted over stops shown
};
export type TourStatus = "running" | "paused" | "ended";
export interface Tour {
	readonly flow: FlowId;
	status(): TourStatus;
	stop(env: TourEnv): Stop | null; // null when ended
	next(env: TourEnv): void;
	back(env: TourEnv): void;
	handle(event: TourEvent, env: TourEnv): void;
	resume(env: TourEnv): void; // to the first stop that fits env.route
	end(): void;
}
export function createTour(flow: FlowId, flows?: Record<FlowId, StepDef[]>): Tour;

// flows.ts
export type StepDef = {
	id: string;
	route: RouteKind;
	target: TargetId | ((env: TourEnv) => TargetId | null); // null = skip
	title: () => string;
	body: (env: TourEnv) => string;
	waitsFor?: TourEvent["kind"]; // the event that advances it
	buttons?: Stop["buttons"];
};
export const FLOWS: Record<FlowId, StepDef[]>;
```

Engine rules (the algorithm the types don't fix):

- A stop whose target resolves to `null` or `!env.exists(target)` is skipped (forward on `next`,
  backward on `back`); `step`/`total` count only stops that would show now.
- `handle`: the current stop's `waitsFor` event advances. A `route` event to the route of a
  later stop in the flow is expected (chapter 2: dashboard → portal → dashboard). Any other
  `route` change, and `add-menu-closed` while waiting on `add-menu-open`'s next stop, sets
  `paused`. `widget-added` with `via: "direct"` at the pick-a-type stop jumps to the
  `direct-added` stop. A `widget-added` with `via: "portal"` from any portal stop jumps to the
  `added-widget` stop (the person may skip ahead or add to another dashboard).
- `resume` picks the first not-yet-passed stop whose `route` equals `env.route`; if none, ends.
- Ending chapter 1 at the Help stop with "Not now", or any `end()`, sets `ended`.

Flows (stop ids; targets; copy keys; full English in the copy table):

- `chapter1` (route `dashboard`): `c1-dashboard` → `dashboard-picker`; `c1-place` →
  `place-bar-change` if it exists, else `dashboard-menu` (body `tour_place_menu_body`), else
  skip; `c1-widget-menu` → first `widget-menu`; `c1-undo` → `undo` (body `tour_undo_body` or
  `tour_undo_body_starter`); `c1-help` → `help`, buttons `chapter2-offer`.
- `chapter2`: `c2-add` (dashboard, `add-widget`, waits `add-menu-open`; body
  `tour_add_body`/`tour_add_body_starter`); `c2-pick` (dashboard, `add-widget-menu`, waits
  `route` to portal, or `widget-added` direct); `c2-direct` (dashboard, `added-widget`, buttons
  `direct-added`; reached only by the direct jump); `c2-portal` (portal, `portal-heading`);
  `c2-when` (portal, `portal-when`, skipped unless `portalHasWhen`); `c2-where`
  (`portal-where`); `c2-what` (`portal-what`); `c2-preview` (`portal-preview`); `c2-add-to`
  (portal, `portal-add`, waits `widget-added`; body with/without download); `c2-new-widget`
  (dashboard, `added-widget`, buttons `done`).
- `portal`: `c2-portal`, `c2-when`, `c2-where`, `c2-what`, `c2-preview`, then `p-finish`
  (target `portal-add` or `portal-save` by `portalAction`; body
  `tour_portal_finish_body[_download]` or `tour_portal_save_body[_download]`; buttons `done`).
- `viewer` (route `shared`): `v-shared` → `shared-heading`; `v-widget-menu` → first
  `widget-menu` (body `tour_viewer_menu_body`); `v-copy` → `make-copy`; `v-help` → `help`
  (buttons `done`).

- [ ] **Step 1: Tests** (`engine.test.ts`, with a fake `TourEnv` and small fake flows):
      `counts only shown stops`, `skips a stop whose target is gone`,
      `back skips missing targets too`, `a waiting stop advances only on its event`,
      `pauses on an unexpected route`, `chapter 2 crossing to the portal is expected`,
      `a direct add jumps to the direct-added stop`,
      `a portal add from any portal stop jumps to the new widget`,
      `resume returns to the first unpassed stop on this route`, `end ends`.
      `flows.test.ts` (real `FLOWS`): `chapter 1 on the starter has 5 stops`,
      `chapter 1 retargets Change place to the dashboard menu when the bar is closed`,
      `chapter 1 skips Change place with no bar and no menu entry`,
      `the portal flow ends on Save when opened on a widget`,
      `the download sentence appears only when the bar shows Download CSV`,
      `When is skipped for types without a range`.
- [ ] **Step 2: Run** `npx vitest run src/lib/tour` — FAIL.
- [ ] **Step 3: Implement** the engine, flows and messages.
- [ ] **Step 4: Run** — PASS. check + lint; commit `Tour: step engine and flows`.

**Copy (exact English; `{x}` are `withNames` parameters from the named message):**

| Key                                 | English                                                                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tour_step_count`                   | Step {n} of {total}                                                                                                                                                                           |
| `tour_back` / `tour_next`           | Back / Next                                                                                                                                                                                   |
| `tour_done` / `tour_end`            | Done / End tour                                                                                                                                                                               |
| `tour_paused`                       | You've left the tour's path.                                                                                                                                                                  |
| `tour_resume`                       | Resume                                                                                                                                                                                        |
| `tour_ended`                        | Tour ended. You can take it again from Help. (announced, plain text)                                                                                                                         |
| `tour_dashboard_title`              | Your dashboard                                                                                                                                                                                |
| `tour_dashboard_body`               | This is your dashboard. Each box is a widget showing data for one place. Try anything: **{undo}** takes back any change.                                                                      |
| `tour_place_title`                  | Change place                                                                                                                                                                                  |
| `tour_place_body`                   | Press **{change}** to pick your school, city or ZIP Code. Every widget showing this place follows.                                                                                           |
| `tour_place_menu_body`              | **{changeMenu}** is in this menu. Pick your school, city or ZIP Code, and every widget showing this place follows.                                                                           |
| `tour_widget_menu_title`            | A widget's menu                                                                                                                                                                               |
| `tour_widget_menu_body`             | Every widget has this menu. Open the widget fullscreen, change its data with **{edit}**, download its data, or arrange it with **{move}** and **{size}**. With a mouse, drag a widget's title to move it and its corner to resize it. |
| `tour_undo_title`                   | Undo and saving                                                                                                                                                                               |
| `tour_undo_body`                    | Changed something you didn't mean to? Press **{undo}**. Everything saves by itself, so there's no Save button.                                                                                |
| `tour_undo_body_starter`            | Changed something you didn't mean to? Press **{undo}**. Everything saves by itself. Your first change saves this dashboard as your own copy, and the original stays as it was.               |
| `tour_help_title`                   | Help is here                                                                                                                                                                                  |
| `tour_help_body`                    | Take this tour again, or find answers to "How do I…" questions, under **{help}**.                                                                                                             |
| `tour_chapter2_offer`               | Want to add a widget of your own? The tour can walk you through it.                                                                                                                           |
| `tour_show_me` / `tour_not_now`     | Show me / Not now                                                                                                                                                                             |
| `tour_add_title`                    | Add a widget                                                                                                                                                                                  |
| `tour_add_body`                     | Press **{add}**.                                                                                                                                                                              |
| `tour_add_body_starter`             | Adding a widget saves this dashboard as your own copy, and you can undo it. Press **{add}**.                                                                                                 |
| `tour_pick_title`                   | Pick a type                                                                                                                                                                                   |
| `tour_pick_body`                    | Choose a data widget, like **{chart}**.                                                                                                                                                       |
| `tour_direct_title`                 | Added                                                                                                                                                                                         |
| `tour_direct_body`                  | This widget is added straight away. To change its data later, use its ⋯ menu.                                                                                                                 |
| `tour_try_again`                    | Try again                                                                                                                                                                                     |
| `tour_portal_title`                 | The Data Portal                                                                                                                                                                               |
| `tour_portal_body`                  | This is the Data Portal, where a widget's data is chosen. It's already filled in, and the preview shows what you'll get.                                                                      |
| `tour_when_title` / `_body`         | When / Choose the dates to show.                                                                                                                                                              |
| `tour_where_title` / `_body`        | Where / Press **{change}** to choose places. Some widgets can show several places, to compare them.                                                                                          |
| `tour_what_title` / `_body`         | What / Pick what data to show. Greyed-out choices say why they can't be picked.                                                                                                               |
| `tour_preview_title` / `_body`      | Preview / This is what your widget will look like. It updates as you change your choices.                                                                                                     |
| `tour_add_to_title`                 | Add it                                                                                                                                                                                        |
| `tour_add_to_body`                  | Happy with it? Press **{add}**.                                                                                                                                                               |
| `tour_add_to_body_download`         | Happy with it? Press **{add}**. Or use **{download}** to get the data without adding a widget.                                                                                                |
| `tour_portal_finish_body`           | When you're ready, press **{add}**.                                                                                                                                                           |
| `tour_portal_finish_body_download`  | When you're ready, press **{add}**, or use **{download}** to get the data without adding a widget.                                                                                            |
| `tour_portal_save_body`             | When you're ready, press **{save}** to change the widget.                                                                                                                                     |
| `tour_portal_save_body_download`    | When you're ready, press **{save}** to change the widget, or use **{download}** to get its data.                                                                                              |
| `tour_new_widget_title`             | Your new widget                                                                                                                                                                               |
| `tour_new_widget_body`              | Here it is. **{undo}** removes it, and its ⋯ menu changes it later.                                                                                                                           |
| `tour_shared_title`                 | A shared dashboard                                                                                                                                                                            |
| `tour_shared_body`                  | Someone shared this dashboard with you. It updates when they change it.                                                                                                                       |
| `tour_viewer_menu_body`             | Each widget's menu can open it fullscreen or download its data.                                                                                                                               |
| `tour_copy_title`                   | Make a copy                                                                                                                                                                                   |
| `tour_copy_body`                    | To keep changes or add widgets, press **{copy}**. The original stays as it is.                                                                                                               |

Parameters: `undo` = `m.undo`; `change` = `m.place_bar_change`; `changeMenu` =
`m.dashboard_change_place`; `edit` = `m.widget_edit_data`; `move` = `m.widget_move`; `size` =
`m.widget_size`; `help` = `m.help_menu`; `add` (dashboard) = `m.add_widget`; `chart` =
`m.widget_chart_title`; `change` (Where) = `m.get_data_places_change`; `add` (portal) = the
TargetMenu's current label (`m.get_data_add_to({ name })` as rendered); `download` =
`m.get_data_download_csv`; `save` = `m.get_data_save`; `copy` = `m.shared_make_copy`. Check
`tour_viewer_menu_body` against what a viewer's widget menu really offers
(`src/lib/actions/widget.ts`, `readOnly`) and correct the sentence, not the menu.

### Task 5: `data-tour` hooks and app signals

**Files:**

- Create: `src/lib/tour/signals.ts`, `src/lib/tour/signals.test.ts`,
  `src/lib/tour/hooks.browser.test.ts`
- Modify (add `data-tour="<TargetId>"`): `DashboardPicker.svelte` (trigger),
  `PlaceBar.svelte` (Change place button), `DashboardMenuButton.svelte`, `WidgetFrame.svelte`
  (⋯ trigger, about line 758), `UndoRedo.svelte` (wrapper around both buttons; target `undo`),
  `HelpMenu.svelte` (trigger), `AddWidgetButton.svelte` (trigger and `Content`:
  `add-widget-menu`), `GetData.svelte` (`#get-data-heading`), `GetDataView.svelte` (the When,
  Where and What `h2` groups: put the hook on each section's wrapper), `WhereControl.svelte`
  (the Change button: `portal-where`), `Preview.svelte` root, `ActionBar.svelte` (Download
  CSV, Save), `TargetMenu.svelte` (the main Add to button), `SharedPage.svelte` (`h1`,
  Make a copy)
- Modify (signals): `src/routes/GetData.svelte` `add()` after `addFromDraft` succeeds →
  `emitTour({ kind: "widget-added", via: "portal" })`; `src/lib/actions/dashboard.ts`
  `addWidget` (direct add) → `via: "direct"`; `SharedPage.svelte` `makeCopy` after `saveCopy`
  → `{ kind: "copy-made" }`.

**Interfaces:**

```ts
export function emitTour(event: TourEvent): void; // no-op when nobody listens
export function onTour(listener: (event: TourEvent) => void): () => void;
```

(`TourEvent` comes from `events.ts`, Task 4; `signals.ts` never imports the engine.) Also add
`data-tour-widget={widget.id}` on `WidgetFrame.svelte`'s root, so the new widget stays a target
after its 2 s `data-added` highlight ends. The `widget-added` events carry the new `widgetId`.

- [ ] **Step 1: Tests.** `signals.test.ts`: `delivers to listeners and unsubscribes`.
      `hooks.browser.test.ts`: render the existing harnesses (dashboard grid harness on the
      starter, `get-data-view` harness in add and edit modes, `SharedHarness`) and assert each
      `targetSelector(id)` the flows use matches exactly one element where its step runs
      (`widget-menu` matches one per widget; take the first). Add to the existing GetData add
      test: `emits widget-added after a successful add`; to the dashboard actions test:
      `direct add emits widget-added direct`.
- [ ] **Step 2: Run** them — FAIL. **Step 3:** add hooks and signals. **Step 4:** PASS.
- [ ] **Step 5:** check + lint; commit `Tour: target hooks and app signals`.

### Task 6: The runner and the stop popover

**Files:**

- Create: `src/lib/tour/TourRunner.svelte`, `src/lib/tour/TourStop.svelte`,
  `src/lib/tour/tour-stop.browser.test.ts`, `src/lib/tour/tour-runner.browser.test.ts`
- Modify: `messages/en.json` if Task 4 missed any chrome string

**Interfaces:**

- Consumes: `createTour`, `FLOWS`, `targetSelector`, `onTour`, `platform.tour`,
  `toNoteBlocks` + `NoteBlocks.svelte`.
- `TourRunner` props: `{ flow: FlowId; onend: () => void }`. It builds `TourEnv` from the router
  (`isActive`) and the DOM; feeds `onTour` events, route changes and the Add widget menu's open
  state (`data-state="open"` on the `add-widget` trigger, watched with a `MutationObserver`)
  into `tour.handle`; on `c2-*` reaching the portal stops it sets
  `portalOffer.answered = true`; on reaching `c2-new-widget` or `c2-direct` it sets
  `chapter2Done = true`.
- `TourStop` props: `{ stop: Stop; anchor: HTMLElement; status: TourStatus; onnext; onback;
onend; onresume; onshowme; onnotnow; ontryagain }`.

Behaviour (spec → "Accessibility", "Phones"):

- bits-ui `Popover.Root open` with `Popover.Content` `customAnchor={anchor}`,
  `trapFocus={false}`, `interactOutsideBehavior="ignore"`, `role="dialog"`,
  `aria-labelledby` = the stop's heading id; no `aria-modal`. Below `md`, render the same content
  as a fixed bottom sheet (no anchor arrow) and `scrollIntoView({ block: "center" })` the
  target first, with `behavior: "auto"` under reduced motion and `"smooth"` otherwise.
- The target gets `data-tour-active` while its stop shows; a global style in the component
  draws `outline: 3px solid var(--color-ring); outline-offset: 3px` on it (tokens only). No
  overlay.
- Focus: an explaining stop focuses its heading (`tabindex="-1"`). A waiting stop focuses the
  target, sets `aria-describedby` on it to the stop body's id while the stop lasts (restored
  after), and calls `announce(<title + body as plain text>)` once. Escape anywhere (keydown on
  `document`, ignored when an open menu/dialog other than the stop handles it first, i.e.
  `event.defaultPrevented`) ends the tour; focus goes to the current target if it's still
  there, else to where focus was when the tour started.
- The tour waits (renders nothing) while a bits-ui dialog the person opened is open
  (`[role="dialog"][data-state="open"]` other than the stop) and resumes after.
- Paused: the stop shows `tour_paused` with Resume and End tour, pinned to the Help trigger.
- Reload ends the tour (its state is only in memory).

- [ ] **Step 1: Tests** (`tour-stop.browser.test.ts`): `is a non-modal dialog labelled by its
heading`, `shows Step N of M as text`, `Next and Back move between stops`,
      `Escape ends the tour and returns focus to the target`,
      `a waiting stop focuses its target and describes it`, `rings the target with the focus
token`, `no motion under reduced motion` (emulate `prefers-reduced-motion: reduce`, assert
      `scrollIntoView` called with `behavior: "auto"`), `phone width renders a bottom sheet`.
      (`tour-runner.browser.test.ts`, memory platform with a real `DocumentSession` on the
      starter harness): `chapter 1 runs five stops on the starter`,
      `retargets Change place to the dashboard menu when the bar is closed`,
      `waits while the place picker is open`, `End tour from a waiting stop`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4:** PASS (wait for the popover's
      animation before measuring or checking `aria-expanded`).
- [ ] **Step 5:** axe the stop in light and dark (`expectNoViolations`-style check in the
      browser test). check + lint; commit `Tour: runner and stop popover`.

### Task 7: The host, the offer cards and the launcher

**Files:**

- Create: `src/lib/tour/flags.ts`, `src/lib/tour/flags.test.ts`, `src/lib/tour/launch.svelte.ts`,
  `src/lib/tour/TourHost.svelte`, `src/lib/tour/OfferCard.svelte`,
  `src/lib/tour/tour-host.browser.test.ts`
- Modify: `src/App.svelte` (mount `<TourHost />` after `<LiveRegion />`), `messages/en.json`

**Interfaces:**

```ts
// flags.ts
export type OfferKind = "dashboardOffer" | "portalOffer" | "copyOffer";
export const MAX_OFFER_VISITS = 3;
export function shouldOffer(flags: TourFlags, kind: OfferKind): boolean; // !answered && shown < 3
export function markShown(flags: TourFlags, kind: OfferKind): TourFlags; // shown+1; at 3 → answered
export function markAnswered(flags: TourFlags, kind: OfferKind): TourFlags;
// launch.svelte.ts
export const tourState: { running: FlowId | null; offer: OfferKind | null };
export function startTour(flow: FlowId): void; // goes home first for chapter1/chapter2 off a dashboard route (Help)
export function endTour(): void;
export function loadRunner(): Promise<typeof import("./TourRunner.svelte")>;
```

Host rules:

- On a page load, the host waits for the route's content to paint (two
  `requestAnimationFrame`s after `onMount`, then `requestIdleCallback` with a 2000 ms timeout,
  falling back to `setTimeout(…, 1)` on Safari), then checks once per route change:
  `dashboard`/`shared` routes → `dashboardOffer` (viewer body on `shared`); portal routes →
  `portalOffer`; after a `copy-made` signal → `copyOffer` on the copy's dashboard, unless
  `chapter2Done`.
- It doesn't show while: a tour runs, a widget is fullscreen (`fullscreenOpen()`), any dialog is
  open, or a toast is showing (`[data-sonner-toast]` present); it re-checks when that ends.
- `markShown` is called once per page load per kind (a module-level `Set<OfferKind>`), the first
  time that card actually appears.
- Card buttons: Start → `markAnswered`, start the flow (`chapter1`, `viewer`, `portal`, or
  `chapter2` for `copyOffer`); No thanks / ✕ → `markAnswered`. Finishing or ending chapter 1 or
  the viewer flow also `markAnswered("dashboardOffer")`.
- `OfferCard`: `<section role="region" aria-labelledby=…>`, fixed bottom-right from `md`, a
  full-width bottom sheet below; doesn't take focus; `announce(heading + body)` once on
  appearing; DOM-placed after `<main>`, so it follows the page in tab order.

Card copy (exact): `tour_offer_heading` "New here?"; `tour_offer_body` "Take a 2-minute tour of
the dashboard and how to add your own widget."; `tour_offer_viewer_body` "Take a 1-minute tour
of this shared dashboard."; `tour_offer_portal_heading` "New to the Data Portal?";
`tour_offer_portal_body` "Take a quick look at how to choose data for a widget.";
`tour_offer_copy_heading` "This copy is yours"; `tour_offer_copy_body` "Want to add a widget to
it? The tour can show you how."; `tour_offer_start` "Start tour"; `tour_offer_look` "Take a
look"; `tour_offer_no` "No thanks"; `tour_offer_close` "Close".

- [ ] **Step 1: Tests.** `flags.test.ts`: `offers until answered`, `stops after 3 shown
visits`, `answering stops it`. `tour-host.browser.test.ts` (memory platform with
      `tour: FRESH_TOUR_FLAGS`): `offers on the starter after paint`, `counts a visit once per
page load`, `No thanks answers it`, `waits while a toast is showing`, `waits while
fullscreen`, `offers the viewer card on a share link`, `offers the portal card on /data`,
      `offers chapter 2 after Make a copy`, `doesn't offer copyOffer after chapter 2 is done`,
      `the card doesn't take focus`.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** `npm run build && npm run check:budget`; note the initial bundle number in the
      commit message. check + lint; commit `Tour: offer cards and host`.

### Task 8: Help menu items and the "How do I…" dialog

**Files:**

- Create: `src/lib/help/howto.ts`, `src/lib/help/HowToDialog.svelte`,
  `src/lib/help/howto.test.ts`, `src/lib/help/how-to-dialog.browser.test.ts`
- Modify: `HelpMenu.svelte`, `src/lib/components/dialogs/lazy.svelte.ts` (`requested.howTo`,
  `openHowTo()`, loader), `LazyDialogs.svelte` (`"howTo"`), `help-menu.browser.test.ts`,
  `messages/en.json`

**Interfaces:**

```ts
// howto.ts
export type HowToGroup = "data" | "dashboard" | "keep";
export type HowTo = {
	id: string;
	group: HowToGroup;
	question: () => string;
	answer: () => string; // Markdown numbered list, names via withNames
	showMe?: FlowId; // "chapter2" for adding a widget
};
export const HOW_TOS: HowTo[]; // the 14, in the spec's order
export function matchHowTos(query: string): HowTo[]; // case- and accent-insensitive over question + answer text
```

- Help menu, above the theme group: **{tour_take}** (`startTour("chapter1")`, or `"viewer"` on a
  share link), **{tour_add_widget_howto}** (`startTour("chapter2")`; hidden on a share link),
  **{howto_open}** (`openHowTo()`), then a separator.
- Dialog: shadcn `Dialog` (full-height sheet below `md`), title `howto_title` "How do I…"; a
  search input labelled `howto_search` "Search questions"; groups with headings
  `howto_group_data` "Finding data", `howto_group_dashboard` "Changing my dashboard",
  `howto_group_keep` "Sharing and keeping"; each question a bits-ui `Collapsible` (APG
  Disclosure) whose panel renders the answer through `NoteBlocks`; empty search result
  `howto_no_match` "No questions match "{query}"." announced politely. "Add a widget" has a
  **{tour_show_me}** button that closes the dialog and starts chapter 2.

Answers (exact English; every bold name is a parameter from the named message; **while
building, open each control the answer names and fix the copy if the UI differs**):

1. `howto_place` "See air quality for my school, city or ZIP Code": "1. Press **{change}** in the
   bar above the widgets, or choose **{changeMenu}** in the dashboard's ⋯ menu.\n2. Search for
   your school, city or ZIP Code, or use your location.\n3. Every widget showing the dashboard's
   place switches to it."
2. `howto_compare` "Compare two or more places": "1. In a chart's or table's ⋯ menu, choose
   **{edit}**.\n2. Under Where, press **{change}** and pick more than one place.\n3. Press
   **{save}**."
3. `howto_dates` "Look at a different date range, or a specific day": "1. In the widget's ⋯ menu,
   choose **{edit}**.\n2. Under When, pick a range like the last 30 days, or a specific day,
   week, month or year.\n3. Press **{save}**."
4. `howto_csv` "Get the data as a spreadsheet": "1. In a widget's ⋯ menu, choose
   **{widgetDownload}**.\n2. Or open the Data Portal, choose your data and press
   **{portalDownload}**: no widget needed.\n\nThe file opens in any spreadsheet app."
5. `howto_add` "Add a widget": "1. Press **{add}** below your widgets.\n2. Choose a type. Data
   widgets open the Data Portal.\n3. Choose When, Where and What, then press **{addTo}**." (`addTo`
   = `m.get_data_add_to({ name: "…" })`)
6. `howto_change_widget` "Change what a widget shows": "1. In the widget's ⋯ menu, choose
   **{edit}**.\n2. Change When, Where or What. The preview updates as you go.\n3. Press
   **{save}**. **{undo}** takes it back."
7. `howto_arrange` "Move, resize or rename widgets": "1. With a mouse, drag a widget's title to
   move it, and its corner to resize it.\n2. With a keyboard or on a phone, use **{move}** and
   **{size}** in the widget's ⋯ menu.\n3. To rename it, choose **{rename}** in the same menu."
8. `howto_undo` "Undo a mistake, or get back a widget I deleted": "1. Press **{undo}** at the top
   of the page. It takes back any change, deleting a widget included.\n2. A deleted dashboard
   stays in **{deleted}** in the dashboard menu for 30 days." (`deleted` = `m.deleted_heading`)
9. `howto_duplicate_place` "Make a copy of my dashboard for another place": "1. Open the
   dashboard's ⋯ menu.\n2. Choose **{duplicate}** and pick a place.\n3. The copy opens with its
   widgets showing that place."
10. `howto_starter` "Get the original starter dashboard back": "1. Open the dashboard menu (the
    dashboard's name at the top).\n2. Choose **{fromStarter}**. A fresh starter opens, and your
    own dashboards stay as they are."
11. `howto_share` "Share my dashboard with others": "1. Open the dashboard's ⋯ menu.\n2. Choose
    **{share}**.\n3. Copy the link and send it. People who open it see your dashboard and can
    make their own copy."
12. `howto_alerts` "Get alerts when air quality is bad": "1. Sign in with **{signIn}** at the top
    right.\n2. In the dashboard's ⋯ menu, choose **{notifications}**.\n3. Choose what you want to
    hear about."
13. `howto_devices` "Keep my dashboards on another device": "1. Press **{signIn}** at the top
    right and sign in with your SJVAir account.\n2. Your dashboards are saved to your account and
    open wherever you sign in."
14. `howto_restore` "Restore an earlier version": "1. Open the dashboard's ⋯ menu.\n2. Choose
    **{restore}**.\n3. Pick a version to restore. The version you had stays in the list."

Where a phone puts a control elsewhere (e.g. the top bar's second row), add the phone note to
that answer as its own sentence in the same message.

- [ ] **Step 1: Tests.** `howto.test.ts`: `has the 14 in order`, `search matches question and
answer text`, `search ignores case and accents`, `every answer renders through toNoteBlocks
as one numbered list` (allowing a trailing paragraph). `how-to-dialog.browser.test.ts`:
      `opens from Help`, `filters as you type and announces no match`, `a question discloses its
answer` (`aria-expanded`), `Show me starts chapter 2`, axe light and dark, `phone width is a
full-height sheet`. `help-menu.browser.test.ts`: the three items, `Take the tour` starts the
      viewer flow on a share link, `How do I add a widget?` hidden on a share link.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** check + lint; commit `Help: Take the tour and "How do I…"`.

### Task 9: End to end, docs, budget

**Files:**

- Create: `e2e/tour.spec.ts`, `e2e/how-do-i.spec.ts` (both `test.use({ tourOffers: true })`)
- Modify: `ARCHITECTURE.md` (new section "Welcome tour and "How do I…"" after "Starter
  dashboard": the decisions from the spec, as built), `DEFERRED.md` (only if something was
  deferred while building), `CLAUDE.md` Key Libraries untouched (no new dependency)

- [ ] **Step 1: E2E** (`tour.spec.ts`), each on Chromium, Firefox and WebKit (skip the Map-only
      bits on Firefox as `starter.spec.ts` does):
  - `offers the tour after the starter paints, and No thanks keeps it away after reload`
  - `stops offering after 3 ignored visits`
  - `chapter 1 then chapter 2 on the starter`: Start → Next ×4 → Show me → press Add widget →
    choose Chart → Next through the portal stops → press Add to → the new widget stop → Done;
    the copy toast showed; Undo removes the widget.
  - `picking Map in chapter 2 ends on the direct-added stop`
  - `Cancel in the Data Portal pauses the tour, and Resume returns to it`
  - `the viewer tour on a share link, then the copy offer after Make a copy`
  - `the Data Portal card on /data ends on Add to; opened on a widget it ends on Save`
  - `Help → Take the tour from the dashboards list goes home and starts`
  - `Clear browser data brings the card back`
  - Phone (390×844): `stop sheet leaves its target visible` (the target's bounding box is above
    the sheet's top and inside the viewport) and chapter 1 on the stacked starter.
  - axe (`expectNoViolations`) on a stop and on the card, light and dark, desktop and phone.
    `how-do-i.spec.ts`: open from Help, search "spreadsheet" → only the CSV question, open it,
    the named buttons exist on the page they name (open the menus and find each label).
- [ ] **Step 2:** Run `npx playwright test e2e/tour.spec.ts e2e/how-do-i.spec.ts` (Chromium) —
      PASS; push and dispatch CI `e2e-full` on the pushed head early.
- [ ] **Step 3: Full suites in CI, not locally** (the user's speed rule, 2026-11-24/25): push,
      and dispatch CI's `e2e-full` on an intermediate head early (CI's Firefox has no WebGL);
      no local TZ=America/New_York run is needed when CI runs. Locally run only `npm run check`,
      `npm run lint`, `npm run build && npm run check:build && npm run check:budget`. Run the
      full local suites (one after another) only as a fallback if CI can't. Report the initial
      bundle number.
- [ ] **Step 4: LCP:** run `npm run perf:lighthouse` (pinned, through npx; never a dependency),
      as `docs/reference/lighthouse-2026-11-23.md` describes, on the starter; never commit raw
      results from a stack run (they carry the MapTiler key); LCP must not be worse than its "Map fetched up front" numbers
      (the card shows after paint). Record the result in the PR.
- [ ] **Step 5: Docs.** Write the `ARCHITECTURE.md` section; check `DEFERRED.md` (the three
      tour entries exist; the "bold Change place" entry is gone; "The startup chain keeps LCP…"
      gets a _Looked at 2026-12-…_ note with the new numbers). Prettier on both. Commit
      `Docs: the welcome tour as built`.
- [ ] **Step 6:** Push; open the PR into `main` (no AI attribution). Don't merge: merging is a
      production deploy and needs the user's yes.
