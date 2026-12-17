# TODO / Current Status

Last updated: 2026-12-16

## Start here

**Now (2026-12-16):** the dashboard is live at sjvair.com `/workspace/` (since 2026-11-25), at
**v1.1.0**. The Healthy Places Index (HPI) is being built on the branch `feature/hpi`
(design `docs/superpowers/specs/2026-12-15-hpi-design.md`), which merges into `main` once, at the
end, with the user's yes.

- **HPI spec 2 is done** (2026-12-15): the Data Portal's HPI section and HPI on the Map (tract
  shading, the least-healthy outline, the tract card, the toolbar), on `@sjvair/sdk` `5.2.0` and
  `@sjvair/map-sdk` `1.2.0`.
- **HPI spec 3 is done** (2026-12-15): the Neighborhood profile widget (`hpi-profile`): Show as in
  the Data Portal, a school's or point's 2020 tract, the policy areas and their indicators, the CSV
  with HPI's attribution, "Open as Neighborhood profile" on the Map's tract card, and a shared
  point swapped for its tract; on `@sjvair/sdk` `5.3.0`.
- **HPI spec 4 is done** (2026-12-16): the Ranked tracts widget (`hpi-ranked`): an area's census
  tracts (or every Valley tract) ranked by up to 8 HPI fields, sortable, with the least-healthy flag
  and the "Least healthy 25% only" switch; `within_mode` `contained` for a county or tract,
  `overlaps` (with the edge note) for other areas; fields chosen and ordered in the Data Portal;
  tract names opening their profile; the profile's area note opening Ranked tracts; the CSV with
  HPI's attribution and the notes that apply, following the options the tile shows.
- **After spec 4, from the user's review on the dev server** (2026-12-16; spec 4's final review
  was done before these, and each was reviewed on its own):
  - A single field's percentile reads "Better than {percent} of California census tracts"; the
    overall score keeps "Healthier conditions than …" (HPI meta's new `texts.field_percentile`,
    sjvair.com #375; the branch is on `@sjvair/sdk` `5.5.0` and `@sjvair/map-sdk` `1.3.0`).
  - The Map's HPI follows Where (spec 2 amendment, approved): an area's tracts by the Ranked tracts
    rule, the region the other layers use for a school or point, and nothing with no Where.
  - Empty states say "…in the Data Portal" ("Edit data" was renamed "Open in Data Portal" on
    2026-11-19), and "…under What"/"…under Where" in the Data Portal's preview.
  - The type's options button sits on its own row under Show as, so Show as and the preview don't
    move when the type changes.
  - Every flaky test in `DEFERRED.md` fixed or explained (see Done); the no-flakes rule is in
    `CLAUDE.md`.
- **Next on the branch:** the PR into `main`. The merge needs the user's yes, and waits for
  sjvair.com's HPI server changes to be deployed to production (the HPI widgets need its endpoints
  and `field_percentile`). After the merge, check every pushed commit landed (`git cherry`).

- **v1.1.0** (2026-12-09, PR #82, tag only) added the welcome tour, a Data Portal tour, a viewer tour on
  live share links, Help → "How do I…", Add widget → Map through the Data Portal, and "Clear browser
  data".
- **Still open (the user):** hand checks of the tour with a screen reader (NVDA with Firefox, VoiceOver
  with Safari) and on a real phone.
- **Next:** `DEFERRED.md` → "Due a decision" lists what's overdue.

**Working here:**

- `main` is what sjvair.com deploys. Feature work goes on a branch and merges through a PR with the
  user's yes. Docs-only changes go straight to `main` (the user, 2026-11-24).
- One session at a time in this repo. Coordination across the SJVAir projects runs from its own repo:
  find the coordinator with `ListAgents`, and ask the user if none is running.
- Specs and plans live in the repo the work is in, even when the dashboard asked for it.
- The local sjvair.com stack runs only during work hours, so local data has gaps. Rule that out before
  calling a gap, spike or odd row a bug.
- When something doesn't feel right, ask the user.

### History: building Release 1 (to 2026-11-25)

A record of how it was built. The branches, session names and prompt files it mentions are gone, and
its rules about sessions and branches are over.

**`where-empty` (2026-11-25, branch from `main` bf60f91; spec
`docs/superpowers/specs/2026-11-25-where-empty-design.md`):** an empty Where means nothing from
Where, the raw-resolution reason names the place, Forecast → the calendars, the nav's "Data
Portal" as a ghost button, the Map legend starting folded, a fullscreen Map zooming without Ctrl
(`@sjvair/map-sdk` `0.1.0-beta.26`), the user's new starter layout, and the Forecast strip fitting
its 3×4 minimum. PR into `main` (the merge needs the user's yes).

**Now (2026-11-24):** step 5, the Map widget, is complete and **✅ merged into `main`**
(PR [#68](https://github.com/SJVAir/data-dashboard/pull/68), 325e44e, 2026-11-23, the user's yes;
specs #53, #56–#66 and the WebKit E2E fix #67; history in the step 5 row below). Pinned:
`@sjvair/sdk` `5.0.0-beta.17` and `@sjvair/map-sdk` `0.1.0-beta.22`; bundle 215.4 KB. **Step 6
runs on `step-6`** (created from `main` at 325e44e): spec PRs merge into `step-6`, which merges
into `main` once at the end, through a PR. **While step 6 runs, this file's current version is
on `origin/step-6`**, not `main`. **Step 6 spec 1**, the Map in the starter dashboard
and the Lighthouse low-end check (the user, 2026-11-23), is **✅ merged into `step-6`** (PR
[#69](https://github.com/SJVAir/data-dashboard/pull/69), 166f2cb, 2026-11-23, the user's yes;
bundle 215.8 KB). The starter has its Map row; a Map's code loads when its frame nears the screen
(Lighthouse TBT 115–152 ms; LCP still over 2.5 s, now after launch); the numbers are in
`docs/reference/lighthouse-2026-11-23.md`. The real Chromebook check is still open (the user's).
**Launch decisions (the user, 2026-11-23):** Release 1 launches with **phone-only accounts**
(email-only accounts follow shortly after launch); the startup-chain LCP fix and the
screen-reader check also follow shortly after launch; the **CSP check stays before launch**,
since production enforces the CSP before go-live. **Step 6 spec 2**, the pre-go-live CSP check
plus spec 1's parked behaviour items, is **✅ merged into `step-6`** (PR [#70](https://github.com/SJVAir/data-dashboard/pull/70), 73e78c4, 2026-11-24, the
user's yes; bundle 216.6 KB). No CSP violation on Chromium, Firefox or WebKit, under the contract
CSP and against the local stack's enforced header (`docs/reference/csp-check-2026-11-23.md`); the
walk runs in the E2E suite and as `npm run test:csp-stack`, rerun on go-live day. The user's calls:
`@sjvair/sdk` `5.0.0-beta.17` stays as is for launch (lazy SDK schemas after launch), and the
starter's first edit shows at once. **Step 6 spec 3**, the ⋯ in the top bar and a calmer Data
Portal (the user, 2026-11-24): spec and plan written and approved 2026-11-24; ✅ merged
into `step-6` 2026-11-24 (#72, 7e103e9; on `@sjvair/map-sdk` `0.1.0-beta.23`, bundle 216.8 KB);
the CSP walk against the local stack passed on 7e103e9 on all three engines (2026-11-24). Then
**✅ `step-6` merged into `main` through #71** 2026-11-24 (d70e6a7, the user's yes).

| Track                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Session starts in                                | Repos it edits                        | Its status lives in                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------ |
| **Design pass** — ✅ done, on `main` 2026-11-04 (#33, #34)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `data-dashboard`                                 | this repo                             | "Work breakdown" → "Release 1: design pass"                                          |
| **Step 3, second batch** (metadata) — specs 1–4, the summaries fix and SDK entry bounds merged (SDK 5.0.0-beta.2); cleanup (spec 5) and the picker's server changes merged (#306–#308); SDK `5.0.0-beta.3` published (#45, #46) (2026-11-04)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `../sjvair.com`                                  | `sjvair.com`, `../sdk-js`             | "Work breakdown" → "Release 1, step 3" below                                         |
| **Step 5, part 1: `map-sdk`** — ✅ milestone 1 merged 2026-11-04 (map-sdk #1); on SDK 5.0.0-beta.2 (#2); milestone 2 spec and plan merged (#3); ✅ milestone 2 (monitor-map parity) merged 2026-11-04 (#4), on SDK 5.0.0-beta.3; not yet published. ✅ List button options merged 2026-11-05 (#5); ✅ `0.1.0-beta.1` on npm 2026-11-05 (manual first publish; trusted publisher next); parity fixes merged (#7, 2026-11-05); ✅ frameless Legend + list detail merged 2026-11-06 (#8, 7676f00); release workflow fixed (#10, #11, #12: CI in Playwright's image; repo made public for npm provenance); ✅ `0.1.0-beta.2` on npm 2026-11-07 (`next` tag; first release through the workflow, signed provenance); ✅ the plugin-effect fix (c2, a Svelte root-detach bug; setup moves to a microtask, hosts use `await tick()`) merged 2026-11-07 (#13) and ✅ `0.1.0-beta.3` on npm 2026-11-08 (`next`, through the workflow); monitor-map's verdicts as map-sdk defaults (tooltip date format, cluster area line, fire reading box, no smoke hover tooltip) ✅ merged 2026-11-08 ([map-sdk #15](https://github.com/SJVAir/map-sdk/pull/15), 3f90427) and ✅ `0.1.0-beta.4` on npm 2026-11-08 (`next`, through the workflow; #16). ✅ the in-view fix for screen-covering shapes (found by monitor-map-72, 2026-11-08; spec `docs/superpowers/specs/2026-11-08-in-view-shapes-design.md`) merged 2026-11-08 ([map-sdk #18](https://github.com/SJVAir/map-sdk/pull/18), 242e90f, with the version bump) and ✅ `0.1.0-beta.5` on npm 2026-11-08 (`next`, through the workflow). Shapes that overlap the view are listed and counted; focusing one with its label point off-screen keeps the camera, and its tooltips and list-pick `featureclick` use a point in view. New optional API only. ✅ Category readings show their level label once (smoke read "light Light"; found by monitor-map-72; the user chose label only) merged 2026-11-08 ([map-sdk #19](https://github.com/SJVAir/map-sdk/pull/19), ecc6edf, with the version bump) and ✅ `0.1.0-beta.6` on npm 2026-11-08 (`next`, through the workflow; new message key `mapsdk_list_row_level`); ✅ `0.1.0-beta.7` on npm `next` (restyle on `style.load`, `telemetry: false`, panels sized by the map). **Spec 2 needs (items 3–7) spec approved 2026-11-11** (map-sdk `docs/superpowers/specs/2026-11-11-options-toolbar-and-widget-needs-design.md`: five PRs in order: pinned card, card buttons + modifier-select + refuse-a-pick, focus area with its labelled pin, schools and child care, the shared toolbar). Part 1, the pinned card (`MapView` `card`, `MapContext.pinned`/`unpin()`; fixes the widget's tap bug, a Chromium compatibility `mouseout` after the tap), ✅ merged 2026-11-11 ([map-sdk #23](https://github.com/SJVAir/map-sdk/pull/23), 31b92fd) and ✅ `0.1.0-beta.8` on npm `next` 2026-11-11 (through the workflow). ✅ The MapTooltip detach fix (a `tooltip="pointer"` map threw on `active=false` and never drew again; found by data-dashboard-e9) merged ([map-sdk #24](https://github.com/SJVAir/map-sdk/pull/24), 0bd74b1) and ✅ `0.1.0-beta.9` on npm `next` 2026-11-11 (through the workflow, with the user's yes). Part 2 (card buttons, modifier-select, refuse-a-pick; also makes Shift-click work through MapLibre's box zoom for modifier-mode plugins) ✅ merged 2026-11-11 ([map-sdk #25](https://github.com/SJVAir/map-sdk/pull/25), ed45466) and ✅ `0.1.0-beta.10` on npm `next` 2026-11-11 (through the workflow). Part 3 (the focus area and its labelled pin: `focusAreaPlugin`, fixed colors with `--focus-area*` overrides, `FeatureListItem.noReading`, `MapPlugin.summarizeEmpty`) ✅ merged 2026-11-12 ([map-sdk #26](https://github.com/SJVAir/map-sdk/pull/26), 7be7fca); ✅ `0.1.0-beta.11` on npm `next` 2026-11-12 (through the workflow, the user's yes). Part 4 (schools and child care: `schoolsPlugin` from plain `getPesticideLocations` features, no store; school-house badges and count bubbles; `featureclick` `properties`; the focus point gives way to a school; `MetadataProvider.locationTypeLabel`) ✅ merged 2026-11-12 ([map-sdk #28](https://github.com/SJVAir/map-sdk/pull/28), 9ba3538, the user's yes); ✅ `0.1.0-beta.12` on npm `next` 2026-11-12 (through the workflow, the user's yes). **Part 4 done.** Part 5 (the shared options toolbar: `OptionsToolbar` and its presets `monitorsOptions`, `settingsGroup`, `basemapOptions`, `hmsOptions`, `schoolsOptions`, built from the metadata's monitor groups and help text; every MapTiler basemap with a Theme row; the list's `note`; fixes: a modifier Shift-click doesn't open the card, the spoken summary follows the data, the darker child-care teal; dev `@sjvair/sdk` `5.0.0-beta.10`) ✅ merged 2026-11-13 ([map-sdk #29](https://github.com/SJVAir/map-sdk/pull/29), c9d5f0b, the user's yes); ✅ `0.1.0-beta.13` on npm `next` 2026-11-13 (through the workflow, signed provenance, the user's yes). **Part 5 done; the spec's five parts are all merged.** Next: step 5 spec 3 adopts `0.1.0-beta.13`, and monitor-map moves onto the shared toolbar in a monitor-map session. `MapView`'s `layoutRoot` (the toolbar's wide/narrow switch measures a host box, such as monitor-map's map plus its detail panel; found by monitor-map-29, approach chosen by the user 2026-11-13; opt-in, hosts that pass nothing see no change) ✅ merged 2026-11-13 ([map-sdk #30](https://github.com/SJVAir/map-sdk/pull/30), with test fixes for flaky toolbar tests in [#31](https://github.com/SJVAir/map-sdk/pull/31), ce29269, the user's yes); ✅ `0.1.0-beta.14` on npm `next` 2026-11-13 (through the workflow, signed provenance, the user's yes); monitor-map re-pins to it before its toolbar PR merges | `../map-sdk`                                     | `map-sdk` (reads monitor-map)         | "Work breakdown" → "Release 1, step 5" below                                         |
| **Step 4: the Data Portal and non-map widgets** — ✅ done 2026-11-10; 7 specs into `step-4` (spec 3b, the Data Portal layers, added after spec 3 by the user, 2026-11-05); specs 1–3 merged into `step-4` (#36, #38, #40; spec 3 is the Data Portal, built as Get data, 2026-11-06); ✅ spec 3b (the Data Portal layers, on SDK `5.0.0-beta.6`) merged into `step-4` 2026-11-08 (#43, 8641480); ✅ spec 4 (the now widgets and thresholds, on SDK `5.0.0-beta.7`) merged into `step-4` 2026-11-08 (#45, a22e994); origin/main merged into `step-4` 2026-11-09 (#46); ✅ spec 5 (the month and year calendars; the hour × weekday heatmap dropped by the user) merged into `step-4` 2026-11-09 (#47, bfc0083; on SDK `5.0.0-beta.8`; days colored by EPA's daily figures, today "so far"; bundle 204.8 KB, accepted by the user); origin/main merged into `step-4` 2026-11-10 (#48, 5dfbd82); spec 6 (Notes and the starter, whose calendar is the month calendar) started 2026-11-10; spec approved 2026-11-10 (bc90427 on `step-4`: Notes with a Lexical editor and `marked` rendering, both lazy; the starter's default place and "Change place" bar, kept on copies made from it; "Duplicate for another place"; the map joins the starter in step 6); plan approved 2026-11-10 (5355eaf, 10 tasks); ✅ merged into `step-4` 2026-11-10 (#49, 7a28f53; bundle 209.7 KB). **Step 4 is complete** (all seven specs merged: #36, #38, #40, #43, #45, #47, #49); ✅ `step-4` merged into `main` 2026-11-10 (#50, d6d441d, with the user's yes; also a Firefox toast fix). Next: step 5 (the Map widget, `prompt-map-widget.txt`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `data-dashboard`                                 | this repo                             | "Work breakdown" → "Release 1, step 4" below                                         |
| **Region display names** — ZIPs and other bare region names read like "ZIP 93702", from metadata; server change, then an SDK 5.0 beta (likely beta.4) that the Data Portal pins; started 2026-11-05; merged 2026-11-05 (sjvair.com #309 into `develop`, sdk-js #50 into `release/5.0.0`); ✅ done: `@sjvair/sdk` `5.0.0-beta.4` published 2026-11-05 (a per-type `name_template` in `regions/meta/`, SDK `regionDisplayName`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `../sjvair.com`                                  | `sjvair.com`, `../sdk-js`             | "Work breakdown" → "Release 1, step 3" below                                         |
| **Data Portal layers** — ✅ done 2026-11-05: server and SDK support for the overlay layers of the Data Portal (monthly pesticide use per region, nearest weather station, smoke per day, CIMIS weather summaries). sjvair.com #310–#313 in `develop`; sdk-js #51–#54 in `@sjvair/sdk` `5.0.0-beta.5`; local CIMIS re-stamp and rebuild done; production steps in the deploy entry. sdk-js #55 (test clean-up) merged. The dashboard side is step 4 spec 3b                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `../sjvair.com`                                  | `sjvair.com`, `../sdk-js`             | "Work breakdown" → "Release 1, step 3" below                                         |
| **Step 5, part 2: monitor-map 5.0** — rebuilt on map-sdk; ✅ merged into `release/5.0.0` (#126, a138854, 2026-11-05; `main` untouched until go-live day), ✅ on map-sdk `0.1.0-beta.2` (#127); ✅ on map-sdk `0.1.0-beta.3` with the c2 workaround reverted (#128, 8765f2b, 2026-11-07). The user's parity verdicts are given (2026-11-07). ✅ on map-sdk `0.1.0-beta.4` (the four verdict defaults), with the comparison labels and spec update (#129, e77139f, 2026-11-08). ✅ `5.0.0-beta.0` on npm `next` 2026-11-08 (#130, bfd080c; on map-sdk `0.1.0-beta.6`, with the in-view fix and the smoke density said once; `latest` stays 4.3.0). mobile migrated to it (mobile #114, #115). Fixes from mobile's QA (document `globalThis.USER`, the subscribe control following logout, the legend over Options and Search on short maps) started 2026-11-09 (`prompt-monitor-map-5-fixes.txt`); ✅ merged into `release/5.0.0` 2026-11-09 (#131: README `USER` contract and `monitorMapUserChanged()`; #132: the legend; cf81ae3); ✅ `5.0.0-beta.1` released 2026-11-09 (#133, 10d135d; npm `next`); mobile re-pinned it (mobile #116); ✅ moved onto map-sdk's shared options toolbar 2026-11-13 (#134, d4dc12c, the user's yes; `@sjvair/map-sdk` `0.1.0-beta.14` with `MapView`'s `layoutRoot`, `@sjvair/sdk` `5.0.0-beta.10`, peer `^5.0.0-beta.10`); ✅ `@sjvair/monitor-map` `5.0.0-beta.2` released 2026-11-13 (GitHub Release `v5.0.0-beta.2`; on npm `next`, `latest` stays 4.3.0); mobile re-pinned it (mobile #117, ✅ merged into release/5.0.0, 821f10d, 2026-11-15); ✅ moved to `@sjvair/map-sdk` `0.1.0-beta.15` 2026-11-15 (#135, beaecf8, the user's yes: phone search width, brand-blue `--primary`, `.dark` removed; no release, `5.0.0-beta.2` stays on npm `next`; `5.0.0-beta.3` later, the user's call, 2026-11-15); ✅ `5.0.0-beta.3` released 2026-11-24 (#137, #138; on `@sjvair/map-sdk` `0.1.0-beta.23`); ✅ the two phone issues fixed (#139: the EV station popup paints above the legend; the Reset tooltip came from the compare script) and ✅ `5.0.0-beta.4` released 2026-11-24 (#140, 38f007a; npm `next`, `latest` stays 4.3.0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `../monitor-map`                                 | `monitor-map` (reads map-sdk)         | "Work breakdown" → "Release 1, step 5" below                                         |
| **Server fixes: malformed ids → 404, Smoke date index** — started 2026-11-06; ✅ sjvair.com #314 merged into `develop` 2026-11-06 (monitor 404s, HMS migration 0003, weather total display hints; shared stack fast-forwarded and migrated); resticus #27 (Smoke/Fire 404s, 400 body) is a draft upstream that merges with #25/#26 at go-live; HMS 404 tests follow once it's in the image                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `../sjvair.com`                                  | `sjvair.com`, maybe `django-resticus` | `DEFERRED.md` entries "malformed id… 500, not 404" and "A date index on HMS `Smoke`" |
| **Pesticide filters for the Data Portal** — started 2026-11-06 in the server-fixes session: sqid ids on `pesticides/place/`, a `pesticides/meta/` endpoint, an applications entry type, concern/restricted/fumigant narrowings, product and several-category filters, a placeholder-chemical flag; the explorers stay untouched; ✅ server side merged into `develop` 2026-11-07 (sjvair.com #316, also a one-page `search/` for pickers and `not_found` id errors); ✅ `display_name` on commodity and product rows merged 2026-11-07 (#317); ✅ a per-entry catalog `aggregate` (`sum`/`mean`/`null`) merged 2026-11-07 (#318); sdk-js spec approved 2026-11-07 (sdk-js-df: string ids, `getPesticidesMeta`, `searchPesticides`, `pesticidePlaceFilterErrors`); ✅ sdk-js #56 merged into `release/5.0.0` 2026-11-07 (400e062); ✅ `@sjvair/sdk` `5.0.0-beta.6` published 2026-11-07 (9ee50dc); spec 3b's build pins it next                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `../sjvair.com`                                  | `sjvair.com`, `../sdk-js`             | "Work breakdown" → "Release 1, step 3" below                                         |
| **Alert value for Current conditions** — ✅ done 2026-11-08 (in spec 4, #45): the dashboard's Current conditions tile (step 4 spec 4) must show the alert evaluator's trailing 60-minute average and level (the user, 2026-11-08); the server publishes neither the alert series (`ENTRY_CONFIG` `'alerts'`) nor the value today (ARCHITECTURE's Metadata gap #4). Shape decided by the user 2026-11-08: the stored result of the 10-minute `periodic_alerts` run, kept in the cache (no migration), served per monitor, so the tile always matches the SMS (up to 10 min old); endpoint settled 2026-11-08: `GET monitors/<id>/alerts/current/` (per entry type: status ok/insufficient/no_data/pending, value, level, window, previous hour, with `previous.latest_timestamp` so a lagging hourly feed shows no trend, the user's call 2026-11-08) and an `alerts` block per evaluated entry type in `monitors/meta/`; ✅ merged 2026-11-08: sjvair.com #319 (16bab6ff, `develop`) and sdk-js #58 (`getMonitorAlertCurrent`, into `release/5.0.0`); ✅ `5.0.0-beta.7` published 2026-11-08 (tag at 91d6fcf); the dashboard pins it in spec 4                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `../sjvair.com`                                  | `sjvair.com`, `../sdk-js`             | "Work breakdown" → "Release 1, step 3" below                                         |
| **Daily figures by averaging period** — for step 4 spec 5's calendars (the user, 2026-11-09): each scale's averaging period in `monitors/meta/` (PM2.5 and PM10 are 24-hour, O3, NO2 and SO2 1-hour, CO 8-hour; not published today), and for 1-hour and 8-hour scales the matching daily figure (highest hourly or 8-hour average) for monitors and regions; server change, then SDK `5.0.0-beta.8`; started 2026-11-09; server spec approved 2026-11-09 (meta `averaging_hours` and `daily_statistic`; daily `max_1h` and `max_8h`; a narrow `fill_daily_peaks` backfill; AQLite O3 hourly completeness fixed); ✅ sjvair.com #320 (`feature/scale-averaging`) merged into `develop` 2026-11-09 (7dc47f3d; shared stack on it, local `0007` applied and daily peaks filled); ✅ open days (`…/daily/open/`, `is_final` on every row) merged into `develop` 2026-11-09 (sjvair.com #321, 47bc9441); server side done (plus #323, JSON-safe open-days cache keys, 9cba7857); ✅ `@sjvair/sdk` `5.0.0-beta.8` published 2026-11-09 (sdk-js #59, ca478b8: scale `averaging_hours`/`daily_statistic`/`daily_statistic_label`, row `max_1h`/`max_8h`/`mean_24h`/`is_final`, open-day fetchers and merges); spec 5 pins it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `../sjvair.com`                                  | `sjvair.com`, `../sdk-js`             | "Work breakdown" → "Release 1, step 3" below                                         |
| **Mobile on monitor-map 5.0** — next in the go-live order (the user, 2026-11-04): the mobile app moves to `@sjvair/monitor-map` `5.0.0-beta.0` and `@sjvair/sdk` 5.0; started 2026-11-09; branching (the user, 2026-11-09): a long-lived mobile `release/5.0.0`, with `main` kept on 4.x for hotfixes and merged into it after each one, and `release/5.0.0` merged into `main` on go-live day; spec approved 2026-11-09 (library switch on monitor-map `5.0.0-beta.0` and SDK `5.0.0-beta.7`, plus subscribing from the map's detail panel); ✅ done on the Android emulator against local `develop` (2026-11-09; subscribing from the map works through `globalThis.USER`); ✅ mobile PR #114 merged into `release/5.0.0` 2026-11-09 (66d6b6d), and ✅ #115 (offline launches keep the login; logout only on 401/403) 2026-11-09 (1e0c98a); ✅ #116 (monitor-map `5.0.0-beta.1`, `monitorMapUserChanged()`) 2026-11-09; ✅ merged into release/5.0.0 (#117, 821f10d, 2026-11-15; `@sjvair/monitor-map` `5.0.0-beta.2`, `@sjvair/sdk` `5.0.0-beta.10`; no app code changes; passed on the Android emulator against local `develop` 2026-11-15: Map Options panel, each option group, focus return, monitor panel, subscribing from the map); mobile's 5.0 work is complete apart from iOS testing; monitor-map fixes it surfaced (document `USER`, subscribe control following logout, legend over the buttons) in `prompt-monitor-map-5-fixes.txt`, likely a monitor-map `5.0.0-beta.1` for mobile to re-pin; iOS pending (the user tests it); go-live steps in DEFERRED → "Production deploy" → "Mobile 5.0.0 on the day"; released only on go-live day after the `develop` deploy (the user's yes); ✅ #118 merged into `release/5.0.0` 2026-11-24 (`@sjvair/monitor-map` `5.0.0-beta.3`, `@sjvair/sdk` `5.0.0-beta.17`) and ✅ #119 (`--primary` #2c77b4 for AA contrast, eeed006); the user is running the iOS test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `../mobile`                                      | `mobile`                              | "Work breakdown" → "Release 1, step 5" below                                         |
| **Step 5, part 2: the Map widget** — ✅ done; `step-5` merged into `main` 2026-11-23 (#68, 325e44e, the user's yes). Started 2026-11-11 (`prompt-map-widget.txt`, session `data-dashboard-e9`, main checkout); ✅ `step-5` created 2026-11-11 (from `main` 6808076). The user's split (2026-11-11; spec 2 split in two 2026-11-12): spec 1 the widget core (PM2.5 monitors, focus outline, selection highlight and zoom, picker sync, Change place, privacy; a click pins map-sdk's existing card; no options toolbar), spec 2 the Map's data per tile (monitors limited to the tile's places, other data sets, loaded through the dashboard's data layer), the saved selection, the card's Select/Remove and Shift-click, and the focus area, spec 3 the options toolbar and Settings after map-sdk part 5, spec 4 date range and region fills, spec 5 pesticide sections/townships and spray notices, spec 6 "Show in a chart/table" from a selection, then a small schools spec (schools and child care as a Map data set; the user, 2026-11-17, after spec 6). **The user decided a shared, host-controlled options toolbar in map-sdk, and monitor-map 5.0 moves onto it** (see `ARCHITECTURE.md` → "Map SDK"); map-sdk work runs alongside. ✅ **Spec 1 (the widget core) merged into `step-5` 2026-11-12** (PR [#53](https://github.com/SJVAir/data-dashboard/pull/53), 919ca6d, the user's yes), on `@sjvair/map-sdk` `0.1.0-beta.9` and `@sjvair/sdk` `5.0.0-beta.8`. Its test-only follow-up, the chart keyboard flake, is ✅ merged into `main` (PR [#55](https://github.com/SJVAir/data-dashboard/pull/55), 76d5676, the user's yes; `step-5` gets it at its next merge from `main`). ✅ **Spec 2 (the Map's data per tile) merged into `step-5` 2026-11-12** (PR [#56](https://github.com/SJVAir/data-dashboard/pull/56), 17f34cf, the user's yes) (session `data-dashboard-d8`, branch `step-5-spec-2-map-data`; spec and 12-task plan approved 2026-11-12, subagent-driven) on `@sjvair/sdk` `5.0.0-beta.9` and `@sjvair/map-sdk` `0.1.0-beta.11` (the focus area, map-sdk #26). ✅ **Spec 3 (the options toolbar, Settings and viewer changes) merged into `step-5` 2026-11-15** (PR [#57](https://github.com/SJVAir/data-dashboard/pull/57), dc75274, the user's yes; session `data-dashboard-8b`, spec `docs/superpowers/specs/2026-11-13-step-5-spec-3-map-toolbar-design.md`), on `@sjvair/map-sdk` `0.1.0-beta.13` and `@sjvair/sdk` `5.0.0-beta.10`; its leftovers were done at the start of spec 4. ✅ **Spec 4 (the Map's days and region fills) merged into `step-5` 2026-11-15** (PR [#58](https://github.com/SJVAir/data-dashboard/pull/58), bddd64f, the user's yes; session `data-dashboard-d2`, branch `step-5-spec-4`; spec `docs/superpowers/specs/2026-11-15-step-5-spec-4-map-days-and-fills-design.md`), on `@sjvair/sdk` `5.0.0-beta.11` and `@sjvair/map-sdk` `0.1.0-beta.16`. **Spec 5 (pesticide use and spray notices)** is split in two (spec `docs/superpowers/specs/2026-11-16-step-5-spec-5-pesticides-and-notices-design.md`): ✅ **5a, spray notices, merged into `step-5` 2026-11-16** (PR [#59](https://github.com/SJVAir/data-dashboard/pull/59), 77198a6, the user's yes; session `data-dashboard-30`, branch `step-5-spec-5`) (the `MapData` split into `DayLayer` blocks, the notices layer with count markers, its card, legend, toolbar row and Data Portal switch, and the shared pesticide filters), on `@sjvair/map-sdk` `0.1.0-beta.19` and `@sjvair/sdk` `5.0.0-beta.13`; bundle 213.1 KB. **5b, pesticide use** (sections, townships and the lens) started 2026-11-17 (`prompt-map-widget-spec-5b.txt`, session `data-dashboard-8f`, worktree `.worktrees/step-5-spec-5b`, branch `step-5-spec-5b`): ✅ **merged into `step-5` 2026-11-17** (PR [#60](https://github.com/SJVAir/data-dashboard/pull/60), bb3e882; bundle 213.3 KB) (townships and sections by zoom with the server's classes, the hover lens and "Show square miles", the township and section cards with the filtered section detail, the explorer links from the meta and the "In township" swap, the toolbar's Pesticide use group and Layers row, the Data Portal's Pesticide use switch with its period and the shared filters, the conversions, the `MapWidget` split, and a review-leftovers sweep), on `@sjvair/map-sdk` `0.1.0-beta.20` and `@sjvair/sdk` `5.0.0-beta.14`; bundle 213.3 KB. **Spec 6 split in two** (the user, 2026-11-18): **6a, dataset rules** (one date range and one data resolution per widget; the Map steps by day, month or year; one figure per pollutant everywhere), ✅ merged into `step-5` 2026-11-19 (#61, 30292e5) on `@sjvair/map-sdk` `0.1.0-beta.21` and `@sjvair/sdk` `5.0.0-beta.15` (after sjvair.com #342); ✅ 6b, "Show in a chart/table", merged 2026-11-20 (#62, fac9baf, session `data-dashboard-71`) on `@sjvair/map-sdk` `0.1.0-beta.22`; spec 7, rescoped by the user 2026-11-21 (the Data Portal's Air quality section, monitors no longer places, schools as a reference data set; `prompt-data-portal-spec-7.txt`; session `data-dashboard-56`, split by the user into 7a monitors in What and the Data Portal layout, 7b Current conditions with several pollutants and Outside from `school_guidelines`, 7c schools and child care on the Map; ✅ 7a merged into `step-5` 2026-11-22 (#64, 07da12e) on `@sjvair/sdk` `5.0.0-beta.16`; ✅ 7b merged 2026-11-22 (#65, 7f29efc); ✅ 7c merged 2026-11-22 (#66, bb4f8f7); spec 7 complete; ✅ WebKit E2E fix merged 2026-11-22 (#67, 3ee71e5)). See "Release 1, step 5" below                                                                                                                                                                                                 | `data-dashboard`                                 | this repo                             | "Work breakdown" → "Release 1, step 5" below                                         |
| **Step 6: the Map in the starter, and go-live** — `step-6` created 2026-11-23 from `main` 325e44e; ✅ spec 1 (the Map in the starter, and the Lighthouse low-end check) merged into `step-6` 2026-11-23 (#69, 166f2cb); ✅ spec 2 (the pre-go-live CSP check, and spec 1's parked behaviour items) merged into `step-6` 2026-11-24 (#70, 73e78c4; session `data-dashboard-94`); next: `step-6` → `main` by PR ; ✅ spec 3 (the ⋯ in the top bar, a calmer Data Portal, map-sdk `0.1.0-beta.23`) merged into `step-6` 2026-11-24 (#72, 7e103e9); ✅ `step-6` merged into `main` 2026-11-24 (#71, d70e6a7, the user's yes)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `data-dashboard`                                 | this repo                             | "Work breakdown" → "Release 1, step 6" below                                         |
| **Nav and a closable place bar** — 2026-11-25 (`prompt-dashboard-nav-and-place-bar.txt`, branch `nav-and-place-bar`; spec `docs/superpowers/specs/2026-11-25-nav-and-place-bar-design.md`): the nav's Dashboards link removed (the picker has All dashboards); the place bar can be closed for good (`placeBar.closed`, undoable, cleared on copies); "Change place…" in the dashboard's ⋯ and right-click menus. Before it, ✅ #73 (cached lint, E2E alongside the checks job) merged into `main` 2026-11-25 (066ea72, the user's yes). Next in the same session: a Data Portal spec (type options in a dropdown beside Show as, Map options, one Pesticides section)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `data-dashboard`                                 | this repo                             | the spec                                                                             |
| **Data Portal options** — 2026-11-25 (branch `data-portal-options`; spec `docs/superpowers/specs/2026-11-25-data-portal-options-design.md`): the type's options open from a button beside Show as in a panel over the preview; "Map options" holds Points of interest and Fill regions by (out of What); pesticide use and spray notices are one Pesticides section                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `data-dashboard`                                 | this repo                             | the spec                                                                             |
| **monitor-map 5.0 comparison rerun** — ✅ done 2026-11-11 (`prompt-monitor-map-compare-rerun.txt`, session `monitor-map-86`, closed): `compare-5.0.html` rebuilt in full on `release/5.0.0` ab4c488 with `@sjvair/map-sdk` `0.1.0-beta.6` (the user gave the yes to view www.sjvair.com); the old page kept as `compare-5.0-2026-11-08.html`; no code changes. Found: plugins vanished 4–10 s after a desktop theme change (✅ fixed in `@sjvair/map-sdk` `0.1.0-beta.7`, map-sdk #21); 5.0 text heavier than 4.3's; the desktop detail panel about 10 px lower; stale page notes in `scripts/compare/compare.mjs` (fixing them needs the user's okay). **Next: one full rerun after monitor-map moves onto the shared toolbar** (the user agreed, 2026-11-11), which is when the user's parity review fits; monitor-map's move onto `0.1.0-beta.7`+ waits for that too. The move is done (monitor-map #134, 2026-11-13). ✅ Rerun 2026-11-15 (`monitor-map-78`, then #135 on `@sjvair/map-sdk` `0.1.0-beta.15`). ✅ **Re-pin and rerun 2026-11-24** (session `monitor-map-7a`): #136 (c7ce180) moves `release/5.0.0` to `@sjvair/map-sdk` `0.1.0-beta.22` and `@sjvair/sdk` `5.0.0-beta.17` (dev; the SDK peer range stays `^5.0.0-beta.10`, exports unchanged), and `compare-5.0.html` is rebuilt on it (the 11-15 page kept as `compare-5.0-2026-11-15-beaecf8.html`). Nothing from map-sdk `0.1.0-beta.16`–`0.1.0-beta.22` changed monitor-map's look. Open on the phone: the legend covers the EV station popup, and Reset leaves a monitor tooltip open. **Next: the user's parity review**, then `@sjvair/monitor-map` `5.0.0-beta.3` (the user's yes)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `../monitor-map`                                 | none (untracked files only)           | this row                                                                             |
| **Documents module into this repo** — ✅ done 2026-11-11 (the user: into this repo, not `internal-sdk-js`). Dashboard: PR #51 into `main` (fb2bd70; session `data-dashboard-b0`), the client in `src/lib/api/documents/` (the user: `src/lib/api/` holds dashboard-only server calls; `ARCHITECTURE.md` → "The dashboard's own API code"), inventory checked by the coordinator against sdk-js 819d152. sdk-js: #60 into `release/5.0.0` (8bd8d38; session `sdk-js-36`), so `@sjvair/sdk` `5.0.0-beta.8` is the last version with `@sjvair/sdk/documents`. **SDK placement rule** approved 2026-11-11 (sdk-js `CLAUDE.md` → "What belongs in the SDK"). Nothing left: `@sjvair/sdk` `5.0.0-beta.9` ships the removal with the next SDK change, and ESLint here already rejects the old import                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `../sdk-js`, `data-dashboard`                    | —                                     | this row                                                                             |
| **Dev data page removed, and the WebKit share flake** — ✅ done 2026-11-11 (`prompt-remove-dev-data.txt`, session `data-dashboard-75`, closed): PR #52 (e4ff5da) removed `/workspace/dev/data` (the user: not needed) and turned the zod `jitless` entry into a pre-go-live check (a one-off check of every route found no CSP violations on Chromium, Firefox and WebKit); PR #54 (27e0eb7) fixed the recurring WebKit flake in the 1,000-widget share test (it now waits for the widgets to draw). Both into `main`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `data-dashboard`                                 | —                                     | `DEFERRED.md`                                                                        |
| **sjvair.com for the Map widget** — ✅ 2026-11-11 (session `sjvair-com-a6`, closed): #330 (5bffb36f) adds `https://api.maptiler.com` to the workspace CSP's `connect-src` and `img-src` (the copy matches the dashboard's `csp-hosts.json`; `cdn.maptiler.com` stays out, RTL deferred); #331 (9b772cb2) adds `source` and `external_id` to `/api/2.0/pesticides/locations/` features, so a school clicked on the map can be saved as a place (cache key v3). Both in `develop`; the shared checkout is fast-forwarded. **Next:** `@sjvair/sdk` adds the two fields to its `pesticide_locations` schema (`prompt-sdk-location-codes.txt`, not started), then `5.0.0-beta.9` (the user's yes)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `../sjvair.com`, then `../sdk-js`                | `sjvair.com`; `sdk-js`                | this row                                                                             |
| **Whole-type scope on bulk region summaries** — for step 5 spec 4's region fills, census tracts included (the user, 2026-11-15: a server scope, not id batches in the dashboard). Started 2026-11-15 (`prompt-sjvaircom-region-type-scope.txt`, session `sjvair-com-8a`): a `?type=`-style scope on `/api/2.0/regions/<entry_type>/summaries/<res>/` (daily and hourly), scoped by `current_vintage()` like `/regions/geojson/`. Today a whole tract type fails: it hits Django's 1,000-field cap, and its URL is about 16 K characters. ✅ sjvair.com #334 merged into `develop` 2026-11-15 (de310e62; the shared stack serves it). The user approved the server spec 2026-11-15: one `type`, exclusive with `region`, on the bulk summaries and `daily/open/`, current regions only. ✅ **`@sjvair/sdk` `5.0.0-beta.11` published 2026-11-15** (sdk-js #63 the `type` scope and #64 `RegionType` loses "place", tag on 1d6adf0, the user's yes; session `sdk-js-c0`). ✅ Done: spec 4 (#58) uses it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `../sjvair.com`, then `../sdk-js`                | `sjvair.com`; `sdk-js`                | this row                                                                             |
| **map-sdk `0.1.0-beta.15`: region fills, a shared Legend section, three parity fixes** — ✅ done 2026-11-15 (session `map-sdk-42`, closed). [#32](https://github.com/SJVAir/map-sdk/pull/32) merged (c34f143) and **`0.1.0-beta.15` published** on npm `next` 2026-11-15 (provenance checked). New opt-ins, all unset by default: `shapesPlugin`/`regionsPlugin` `noFigure` (`"neutral"` \| `"outline"`), `regionsPlugin` `fillOpacity` and `outline`, `monitorsPlugin` `detail` and `figureLabel`; message keys `mapsdk_legend_no_figure` ("No data") and `mapsdk_reading_pause`. **Done**; monitor-map re-pinned (#135). For step 5 spec 4: no-figure regions outlined with no fill, `regionsPlugin` passing its options through, one Legend section when plugins share a scale plus a no-figure entry. From the user's monitor-map 5.0 parity review (2026-11-15): the phone attribution covering the legend, a chevron on checkbox rows with children, and a documented width for the narrow bar's search slot. Every push, merge and release needs the user's yes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `../map-sdk`                                     | `map-sdk`                             | this row                                                                             |
| **map-sdk `0.1.0-beta.16`: no-figure regions read "No data" in the list and tooltip** — ✅ done 2026-11-15 (session `map-sdk-a9`): [#33](https://github.com/SJVAir/map-sdk/pull/33) merged (f08f673) and **`0.1.0-beta.16` published** on npm `next` (provenance checked); new optional `FeatureListItem.noFigure`; a scale-less source reads "No data" on every polygon (the user, after review); the Legend's no-figure swatch takes `--swatch-outline-*`, from spec 4's request. The user chose (2026-11-15) no new option: under `noFigure: "outline"`, an outlined no-figure item reads `mapsdk_legend_no_figure` where "No level" would be; the default look is unchanged. Spec 4 drops its `features()` wrap once it's out. Every push, merge and release needs the user's yes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `../map-sdk`                                     | `map-sdk`                             | this row                                                                             |
| **Monitor type groups and pollutant help text** — started 2026-11-12 (`../prompt-server-monitor-meta-groups.txt`, session `sjvair-com-8d`); ✅ server side merged into `develop` 2026-11-12 (sjvair.com #332, 6e186b28: `monitor_groups`, `monitors[type].group` from GRADE, null without one, `entries[type].description`; #333, aace59f5, test and docs follow-up; translations deferred). `/api/2.0/monitors/meta/` gains each monitor type's group (Reference-grade or Low-cost sensors, which monitor-map hardcodes) and each pollutant's help text, so the Map toolbar reads them from metadata. ✅ sdk-js types them (#62 into `release/5.0.0`, session `sdk-js-0a`: `MonitorGroup`, `monitor_groups`, `group`, `description`, `published`), and ✅ **`@sjvair/sdk` `5.0.0-beta.10` was published 2026-11-12** (b912a17, the user's yes). map-sdk part 5's Monitors and Pollutant rows read them through `MetadataProvider` (the user, 2026-11-12); the dashboard implements both methods in step 5 spec 3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `../sjvair.com`, then `../sdk-js`                | `sjvair.com`; `sdk-js`, `map-sdk`     | this row                                                                             |
| **Pesticide Map API and SDK** — for step 5 spec 5 (spray notices, pesticide use by section and township). ✅ done 2026-11-16 (sessions `sjvair-com-5a` and `sdk-js-99`, closed). sjvair.com `develop`: [#335](https://github.com/SJVAir/sjvair.com/pull/335) (`notices/active/` `date=`, `past`, the charts' filter values `chemical_id`/`product_id`/`commodity_id`/`aerial_ground`, `category`/`iarc_group`; meta `notes`, `badges`, `links`, `notice_filters`), [#336](https://github.com/SJVAir/sjvair.com/pull/336) (`classes=1` valley-wide breaks on `sections/` and `townships/`, meta `years`/`ramp`, section badges, township id = PLSS name), [#337](https://github.com/SJVAir/sjvair.com/pull/337) (per-class `colors`) and [#338](https://github.com/SJVAir/sjvair.com/pull/338) (`scales["spray-notice"]`, pink `#e64980`; `aerial_ground` on notices); `develop` 5b523860, no deploy steps. `@sjvair/sdk` `5.0.0-beta.12` (sdk-js #65: `getActivePesticideNotices`, open-ended location source/type) and `5.0.0-beta.13` (#66: `getPesticideSections`, `getPesticideTownships`, `getPesticideSectionDetails`), both published.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `../sjvair.com`, then `../sdk-js`                |
| **map-sdk `0.1.0-beta.17`–`0.1.0-beta.19`: the pesticide lens and count markers** — for step 5 spec 5 (session `map-sdk-d9`). ✅ `0.1.0-beta.17` ([#34](https://github.com/SJVAir/map-sdk/pull/34), 2a93385: `shapesPlugin` `zoomRange`/`tooltip`, `legendUnits`/`legendNote`, `pointsPlugin` `count`, `shapesLens`) and ✅ `0.1.0-beta.18` ([#35](https://github.com/SJVAir/map-sdk/pull/35), 6625b04: a notice card holds the hover lens), both published with provenance. ✅ `0.1.0-beta.19` ([#36](https://github.com/SJVAir/map-sdk/pull/36), 862453c: count numbers in black or white by `readableColor`; new `readableTextExpression`), published 2026-11-16 with provenance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `../map-sdk`                                     |
| **Explorer links in pesticide meta** — for step 5 spec 5b's section card (the user, 2026-11-17): the Pesticides Explorer's section page, records and notices for a section, and chemical pages as link templates in `pesticides/meta/` `links`, so the dashboard holds no site URLs. Additive; the explorers don't change. Started 2026-11-17: sjvair.com (`prompt-sjvaircom-explorer-links.txt`, session `sjvair-com-b6`), ✅ [#339](https://github.com/SJVAir/sjvair.com/pull/339) merged into `develop` 2026-11-17 (5e669a70; shared checkout fast-forwarded, endpoints checked live), then sdk-js `5.0.0-beta.14` (`prompt-sdkjs-explorer-links.txt`, session `sdk-js-ff`, started 2026-11-17; ✅ [#68](https://github.com/SJVAir/sdk-js/pull/68) merged into `release/5.0.0` (b2076dc) and `@sjvair/sdk` `5.0.0-beta.14` published 2026-11-17 (tag on b0727db; jsr.io `latest` still 4.7.0)). The design was approved 2026-11-17 (sjvair.com spec cad88125 on `feature/pesticide-explorer-links`): meta `links` and `link_params`, opt-in value filters and `month` on `sections/<id>/`, and the `shades_valley` note reworded; no deploy step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `../sjvair.com`, then `../sdk-js`                |
| **map-sdk `0.1.0-beta.20`: open another feature's card in place** — for step 5 spec 5b's section card (its "In township …" button; the user, 2026-11-17): a public pin of another plugin's feature, with no pan, that keeps the lens held. Started 2026-11-17 (`prompt-map-sdk-pin-card.txt`, session `map-sdk-a2`). Also in it, by the user: full section cards under a hover lens, `legendDisplay` on `shapesPlugin`/`shapesLens`, and the legend's unavailable row showing a host `message` and the `legendNote`. ✅ [#37](https://github.com/SJVAir/map-sdk/pull/37) merged (c378832) and `0.1.0-beta.20` published 2026-11-17 with provenance (npm `next`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `../map-sdk`                                     |
| **map-sdk `0.1.0-beta.21`: no lens flash on recentre** — the DEFERRED lens-flash entry, seen on the dashboard in step 5 spec 5b (the user, 2026-11-17). Started 2026-11-17 (`prompt-map-sdk-lens-flash.txt`, session `map-sdk-f0`): the lens hides its townships only once the sections have drawn; adds `GlMapLike.isSourceLoaded(id)`, no message keys. ✅ [#38](https://github.com/SJVAir/map-sdk/pull/38) merged (39643a8) and `0.1.0-beta.21` published 2026-11-17 with provenance (npm `next`). ✅ Done 2026-11-21: the scripted lens check passed on `0.1.0-beta.22` (0 of 120 recentres; the `0.1.0-beta.19` control 118 of 120), and the user dropped the hand look; the DEFERRED entry is removed. The two shorter flashes the check found stay in DEFERRED for the next map-sdk beta.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `../map-sdk`                                     |
| **map-sdk `0.1.0-beta.22`: the period figure** — for step 5 spec 6a's monthly and yearly Maps (the user's yes 2026-11-19): moves to `@sjvair/sdk` `5.0.0-beta.15` (the two new `Scale` keys in `NO_SCALE`), `monitorsPlugin` `legendUnits`/`legendNote`, and `noFigureLabel` plus a per-region `detail` reason on `shapesPlugin`, `regionsPlugin` and `shapesLens`; one new message key, `mapsdk_list_row_level_detail`. Started 2026-11-19 (`prompt-map-sdk-beta-22.txt`, session `map-sdk-f2`, closed 2026-11-20). ✅ [#39](https://github.com/SJVAir/map-sdk/pull/39) merged (0c392d9) and `0.1.0-beta.22` published 2026-11-20 with provenance (npm `next`). The dashboard pins it in step 5 spec 6b.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `../map-sdk`                                     | `map-sdk`                             | "Work breakdown" → "Release 1, step 5" below                                         |
| **sjvair.com #341 review findings** — a teammate's review of `develop` (#287–#321), [issue #341](https://github.com/SJVAir/sjvair.com/issues/341). Started 2026-11-20 (session `sjvair-com-a7`), the user's plan: PR A correctness (1, 2, 3, 4, 5, 7, 8), PR B efficiency (9, 10, 11, 12), PR C test style (15), PR D sqids on the document models (14; snapshot ids become strings, so the dashboard's documents module changes alongside it, merged together). 6 was already fixed in #343; 13 kept as is (the user, 2026-11-20). Each PR into `develop`; deploy steps go into DEFERRED's deploy entry. ✅ All four merged into `develop` 2026-11-20: A #344 (4c1e3e53), B #345 (c80c1220), C #346 (e8d94a4d), D #347 (09bfd5be); local stack fast-forwarded, `documents/0002` migrated, `test:sync-stack` 32/32 on #63's branch. ✅ Dashboard side of D: #63 (string snapshot ids) merged into `step-5` 2026-11-20 (cb200af); `test:sync-stack` 32/32 from `step-5`. All of #341's approved findings are done.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `../sjvair.com`                                  | `sjvair.com` (D: also this repo)      | sjvair.com PRs; this row                                                             |
| **sjvair.com slow CI** — about half the CI runs stalled 5–12 minutes on one xdist worker. Started 2026-11-21 (session `sjvair-com-07`, from `../sjvair.com/brief-slow-ci.md`). ✅ Merged into `develop` 2026-11-21: #348 (be277cde), then #349 (85253d8b, docstring only). Then, for spec 7 (the user, 2026-11-21): ✅ #350 (b7186ae0): bulk monitor summaries `type` (repeatable monitor type ids; the only way to reach opt-in `cimis`), catalog `monitor_types` on every data set, and `pesticides/place/` with no place for the whole valley; stack fast-forwarded, checked locally. ✅ The SDK side: `@sjvair/sdk` `5.0.0-beta.16` published 2026-11-21 (sdk-js #70, 2293d8b; tag on 93c57a7; run 44982524205; session `sdk-js-cd`): bulk `type`, catalog `monitor_types`, `getPesticidesForPlace(null)` (breaking: `place` nullable). No other consumer uses the changed types. The dashboard pins it since spec 7a (#64). The cause was `BulkRegionTypeScopeScaleTests`: stale planner statistics after its bulk inserts made Postgres pick nested loops, so the test now runs `ANALYZE` on its three tables. CI keeps `--durations=25` and `-o faulthandler_timeout=180`; 5 of 5 runs passed in 151–246 s. Local stack fast-forwarded (test-only, no restarts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `../sjvair.com`                                  | `sjvair.com`                          | sjvair.com PRs; this row                                                             |
| **sjvair.com location groups and valley-wide locations (for spec 7c)** — started 2026-11-22 (session `sjvair-com-6f`, from `../sjvair.com/prompt-location-groups.txt`; the user's yes to the change, 2026-11-22): a group on each `regions/meta/` location type plus the groups' labels and order, and `pesticides/locations/` with no area for the whole valley. ✅ Merged into `develop` 2026-11-22 (#351, 1af05307, the user's yes); stack fast-forwarded and checked. Then `@sjvair/sdk` `5.0.0-beta.17` (`../sdk-js/prompt-sdk-beta-17.txt`, session `sdk-js-97`): ✅ published 2026-11-22 (sdk-js #71, 433cb84; tag on 62dc8c7; run 45109322946; location groups, valley-wide `getPesticideLocations`; breaking for literal regions-meta builders), which spec 7c pins (its Task 8).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `../sjvair.com`                                  | `sjvair.com`                          | sjvair.com PRs; this row                                                             |
| **Period daily statistic** — for step 5 spec 6a's dataset rules (the user, 2026-11-18): on monthly and coarser summaries, the average of the period's daily figures (`daily_statistic_mean` with its day counts), named per scale in meta (`period_statistic`, `period_statistic_label`), and current-period rows written nightly so every past period has a stored row. Additive; the explorers don't change. Started 2026-11-18: sjvair.com (`prompt-sjvaircom-daily-figure-averages.txt`, session `sjvair-com-93`), ✅ [#342](https://github.com/SJVAir/sjvair.com/pull/342) merged into `develop` 2026-11-18 (fd3f0080; shared checkout fast-forwarded and workers restarted, endpoints checked live; migrations 0008 and 0009 applied locally; deploy steps in DEFERRED), then sdk-js (`prompt-sdk-js-period-daily-statistic.txt`, session `sdk-js-9f`), ✅ [#69](https://github.com/SJVAir/sdk-js/pull/69) merged into `release/5.0.0` (ce22038) and `@sjvair/sdk` `5.0.0-beta.15` published 2026-11-18 (tag on 5b88de0; jsr.io `latest` still 4.7.0). The #342 final-review minors (five, plus two the user added) were fixed in ✅ [#343](https://github.com/SJVAir/sjvair.com/pull/343), merged into `develop` 2026-11-19 (ea386d5f; no deploy steps).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `../sjvair.com`, then `../sdk-js`                |
| **sjvair.com: `main` merged into `develop`** — ✅ done 2026-11-24 (`prompt-sjvaircom-merge-main-into-develop.txt`, session `sjvair-com-c0`): #352 (9b23c43d) brings `main`'s 20 commits since a7350da7 (#324, #325 BAM status, #340 production errors, calibration and API fixes) into `develop`. For the dashboard: `entries/` without a stage or processor returns the published series; `current/` and `closest/` show the published reading and `is_active` for the requested entry type (`current/` `cache_key_version` 2). Shared stack fast-forwarded, images rebuilt (`django-enum`), `bam` 0003–0004 migrated, web and workers restarted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `../sjvair.com`                                  | `develop`                             | this row                                                                             |
| **monitor-map 5.0 EV station popup on phones** — the user, 2026-11-25, from mobile #120's emulator QA (mobile-d5): on touch a tap elsewhere closes the station popup (desktop unchanged, decided per tap), a bigger close button set in from the edge, no hover card over the popup's title after a tap, and the popup kept on screen. ✅ `@sjvair/map-sdk` `0.1.0-beta.24` published 2026-11-25 (map-sdk #41, 4430029, session `map-sdk-20`, the user's yes): `featureclick`'s `touch`, `tooltipOnTouch: false` on `pointsPlugin`/`monitorsPlugin`/`MapPlugin` (the user: monitors and EV stations opt out; smoke, fire and collocation sites keep their tap cards), tapped list rows and iPhone taps add in `multiple` mode; ✅ `@sjvair/monitor-map` `5.0.0-beta.5` published 2026-11-25 with all four fixes (monitor-map #141 → `release/5.0.0` 9343659, session `monitor-map-c5`, the user's yes); ✅ `@sjvair/map-sdk` `0.1.0-beta.25` published 2026-11-25 (map-sdk #42, 4d9149d: the toolbar stops at the measured zoom controls and its triggers are 4 px narrower, so monitor-map's search stays on the row at 1024 px with a panel open; no ResizeObserver loop errors with engine controls); ✅ `@sjvair/monitor-map` `5.0.0-beta.6` published 2026-11-25 (monitor-map #142 → `release/5.0.0` 7318f9a: no empty county badge, the search button stays on the toolbar row at 1024 px; map-sdk `0.1.0-beta.25`); ✅ mobile `release/5.0.0` pins `5.0.0-beta.6` (PR #121 merged 2026-11-25, c7817c3, session `mobile-d5`, the user's yes; emulator-checked); next the user's iOS test of mobile 5.0 on this build; ✅ `@sjvair/monitor-map` `5.0.0-beta.7` published 2026-11-25 (monitor-map #143 → `release/5.0.0` 2aa2e24, session `monitor-map-cf`: the monitor chart no longer calls `moveBefore` on mount and falls back to `insertBefore`, so it draws at once on iOS/Safari instead of after the ~60 s poll, and its fullscreen toggle works there; checked on the iOS simulator through `mac-mobile`); ✅ mobile `release/5.0.0` pins `5.0.0-beta.7` (PR #122 merged 2026-11-25, 1baa1b5, the user's yes; emulator-checked, session `mobile-68`); ✅ `@sjvair/map-sdk` `0.1.0-beta.26` published 2026-11-25 (map-sdk #43, c24c047, session `map-sdk-11`: runtime `setCooperativeGestures` / `cooperativeGestures`, for the dashboard Map's fullscreen scroll zoom; the dashboard re-pins it in session `data-dashboard-d4`); ✅ mobile `release/5.0.0` pins `5.0.0-beta.5` (PR #120 merged 2026-11-25, 30fd149, session `mobile-d5`, the user's yes; emulator-checked) and the user's iOS test runs on that build. DEFERRED: "monitor-map 5.0 on phones: the EV station popup."                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `../map-sdk`, `../monitor-map`, then `../mobile` | `main`, `release/5.0.0` (both)        | this row                                                                             |

Earlier tracks, in order:

1. ~~Layout spec 2b (windowing)~~ **done and merged into `layout`** (#15, 2026-10-29), with
   follow-ups #16, #17, and #18: see "Step 2" below.
2. ~~`layout` → `main`~~ **done** (PR [#21](https://github.com/SJVAir/data-dashboard/pull/21),
   merged 2026-11-02 with the user's yes).
3. ~~Sync spec 2 (dashboard sync)~~ **done** (PR [#23](https://github.com/SJVAir/data-dashboard/pull/23),
   merged into `main` 2026-11-02 with the user's yes).
4. ~~Sync spec 3 (live share links)~~ **done** (PR
   [#26](https://github.com/SJVAir/data-dashboard/pull/26), merged into `main` 2026-11-03 with
   the user's yes).
5. ~~Sync spec 4 (recovery)~~ **done** (PR
   [#29](https://github.com/SJVAir/data-dashboard/pull/29), merged into `main` 2026-11-03 with
   the user's yes). Plan: `docs/superpowers/plans/2026-11-02-sync-4-recovery.md`. The sync
   track's dashboard specs are all on `main`. The dashboard pins **@sjvair/sdk 4.8.0-beta.6** (bumped with step 4).
6. ~~The sjvair.com `deletedAccount` change~~ **done** (sjvair.com PR
   [#299](https://github.com/SJVAir/sjvair.com/pull/299), merged into `develop` 2026-11-03 with
   the user's yes), and spec 4's hand check 3 passed (see "Sync track" below).
7. **Next (2026-11-03):** the three parallel tracks in the table above. Step 3's scales, tiers,
   and wrappers are done (sjvair.com #300 on `develop`, @sjvair/sdk 4.8.0-beta.4), so step 4
   was waiting only on the design pass, which is on `main` (2026-11-04, #33 and #34), so **step 4
   (the Data Portal and the non-map widgets) is next in this repo** (start it in a fresh session;
   bump @sjvair/sdk to 4.8.0-beta.4 with it). Server alerting (Release 2) waits for the sjvair.com session to
   finish step 3. Email-only accounts wait on the legal adviser.

**Hand checks:** the touch check on real devices is **done** (the user, 2026-11-02, via `npm run
dev:lan`, reported good; the checklist covered scrolling vs. long-press pick-up, dragging, selected
mode and resize handles, the ⋯ menus and submenus, minimize and fullscreen, and reload). **The
screen-reader pass is deferred** past `layout` → `main` (the user's call, 2026-11-02): NVDA,
VoiceOver if possible, on keyboard arranging, the Move ▸ and Size ▸ submenus, and the taskbar. It's
in `DEFERRED.md`, due before go-live or beta testers.

### Step 2: layout engine and windowing (done; on `main` via #21, 2026-11-02)

**Spec 2a (widget arranging) is done and merged into `layout`** (PR
[#13](https://github.com/SJVAir/data-dashboard/pull/13), 2026-10-29). Plan:
`docs/superpowers/plans/2026-10-28-layout-2a-arranging.md`.

- Pure layout engine in `src/lib/layout` (tidy, move, resize, stepDown, moveInOrder), with the
  column count as input; rows capped at 100,000 and heights at 100.
- The `setLayout` change (one per drop, undoable, cross-tab overlap rules) and
  `minimized: { order }`.
- The Arrangement controller: a preview from the current document, never saved until drop.
- Keyboard pick-up, move, and resize, and polite announcements. (2a's Move... and Resize... menu
  items were replaced by the Move ▸ and Size ▸ submenus in #18.)
- Mouse drag with resize handles and autoscroll.
- Touch long-press, selection with 44 px handles and Done, and no touch long-press context menu.
- Phone column reordering.
- E2E on three engines, and a Chromium drag-performance check: 30 widgets at a calibrated 4x CPU
  slowdown (the throttle is set so a fixed piece of work takes 4x its time on the reference
  desktop), p95 under 34 ms (measured 16.7 ms). It runs alone in its own Playwright project,
  `chromium-perf`; `npm run test:e2e` runs both Chromium projects.
- CI: PRs into `layout` run the three-browser suite (`e2e-full`); a PR runs either that or the
  Chromium-only job, never both.

**Spec 2b (windowing) is done and merged into `layout`** (PR
[#15](https://github.com/SJVAir/data-dashboard/pull/15), 2026-10-29).
Spec: `docs/superpowers/specs/2026-10-28-layout-engine-windowing-design.md`.

- Minimize and restore changes, undoable; minimized widgets go to the taskbar.
- Fullscreen is the `?widget=<id>` query parameter on the dashboard URL (`/dashboards/:id` and
  `/workspace/` for the starter), not a separate route. Leaving by history when the widget goes.
- Focus requests keep focus across page swaps, undo, and fullscreen frames.
- The dashboard's ⋯ button; `/workspace` is rewritten to `/workspace/` in place
  (`history.replaceState`, not a redirect).
- `setLayout` applies per field (rect, minimized), so two tabs minimizing different widgets at
  once both keep their minimize (found by the E2E).
- Verified with unit and browser-mode tests and the windowing E2E.
- Follow-ups merged into `layout` (2026-10-29):
  - [#16](https://github.com/SJVAir/data-dashboard/pull/16): `npm run dev:lan`, an HTTPS dev
    server on the local network for phone testing.
  - [#17](https://github.com/SJVAir/data-dashboard/pull/17): `tidy()` resolves overlaps in one
    pass (1,000 widgets: 467 ms to 22 ms), which fixed the Firefox CI timeout; a property test
    checks it against the old algorithm.
  - [#18](https://github.com/SJVAir/data-dashboard/pull/18): the widget menu's Move… and
    Resize… became Move ▸ (Up, Down, Left, Right, To top, To bottom) and Size ▸ (Wider,
    Narrower, Taller, Shorter) submenus. Each click is one undoable step, and the submenu
    stays open. This meets WCAG 2.5.7 (the title-bar keyboard mode covers 2.1.1). It also
    shows a picked-up outline and key hint in keyboard mode, and the ⋯ menu now sizes to its
    content.
- The touch check passed (2026-11-02); the screen-reader check is deferred past `main` (see
  above). **`layout` merged into `main` as #21 (2026-11-02), with the user's yes.**

### Sync track (server-backed documents)

**Spec 1 (server and SDK) is done and merged:** sjvair.com
[#297](https://github.com/SJVAir/sjvair.com/pull/297) into `develop` (2026-10-28; not in
production until the user's `develop` → `main` deploy) and sdk-js
[#34](https://github.com/SJVAir/sdk-js/pull/34) into `release/4.8.0` (2026-10-29), published in
the prerelease **4.8.0-beta.2** (2026-11-02, with the user's yes). The snapshot request
(`createSnapshot`) followed in sjvair.com [#298](https://github.com/SJVAir/sjvair.com/pull/298)
(into `develop`) and sdk-js #35, published as **4.8.0-beta.3**.

**Spec 2 (dashboard sync) is done and on `main`** (PR [#23](https://github.com/SJVAir/data-dashboard/pull/23), merged
2026-11-02 with the user's yes). Order (decided 2026-10-29): layout spec 2b → `layout` → `main` → sync spec 2, branching
from `main` → specs 3 and 4 (both since built). The sync design
(`docs/superpowers/specs/2026-10-28-server-backed-documents-design.md`), the spec 2 plan
(`docs/superpowers/plans/2026-11-02-sync-2-dashboard.md`), and the calls made while building
(`ARCHITECTURE.md` → "Saving & sharing documents") are the places to start. Locally, the dev
DB already has the `documents` tables; the stack serves the sjvair.com main checkout, which
needs `develop` pulled to serve the documents API. The sdk-js documents integration test runs
with `TEST_DOCUMENTS=1` plus `TEST_DOCUMENTS_ORIGIN`, `TEST_DOCUMENTS_IDENTIFIER`, and
`TEST_DOCUMENTS_PASSWORD` (the `WORKSPACE_E2E_*` account in sjvair.com's `.env` works).

**Spec 3 (live share links) is done and on `main`** (PR
[#26](https://github.com/SJVAir/data-dashboard/pull/26), merged 2026-11-03 with the user's yes).
Plan: `docs/superpowers/plans/2026-11-02-sync-3-share-links.md`; the calls made while building are
in `ARCHITECTURE.md` → "How the dashboard syncs" → "Live share links".

**Spec 4 (recovery) is done and on `main`** (PR
[#29](https://github.com/SJVAir/data-dashboard/pull/29), merged 2026-11-03 with the user's yes).
The calls made while building are in `ARCHITECTURE.md` → "How the dashboard syncs" → "Recovery".
All three hand checks passed on the stack. The "account gone" signal is sjvair.com PR #299
(`deletedAccount`, merged into `develop` 2026-11-03).

**Hand checks for specs 2 and 3: done 2026-11-02**, every step below, against the local stack
(sjvair.com `develop`) and `npm run dev` on `sync-share-links`: the user by hand (the offline
layout test), then scripted with Playwright, two separate browser contexts as two devices
signed in as the `WORKSPACE_E2E_*` account, plus a signed-out context for the shared page. All
passed. Found along the way: two offline layout moves keep only the later device's arrangement
(as designed; see `DEFERRED.md` → "Merging colliding layout moves more cleverly"), and the
"Changed on another device" dialog's text and buttons ran past its right edge at 1400 px wide
(fixed in #26: the dialog footer wraps, and the conflict and sign-out dialogs are wider).
Each check, for running again by hand:

**Hand check for spec 2 on the real stack** (needs the stack running on sjvair.com `develop`
and `npm run dev`):

1. Open two browsers (or a browser and a private window), both at the dev server, signed in as
   the `WORKSPACE_E2E_*` account.
2. Edit a dashboard in one: the other shows it within about a minute (polling), and the Saved
   popover in the first says when the account last confirmed a save.
3. Set one browser offline in devtools (Network → Offline), edit different widgets on each
   device, then go back online: both edits merge with no prompt. Edit the same widget's
   settings on both: the three-choice prompt appears. Two layout moves never prompt.
4. Delete a dashboard on one device while editing it on the other: the "deleted on another
   device" prompt appears.
5. Sign out with unsynced changes: "Sign out anyway" hides the space; signing back in resumes it.
6. With both env vars set, `npm run test:sync-stack` runs the `RemoteDocuments` contract
   against the stack.

**Hand check for spec 3 on the real stack.** Needs the stack on sjvair.com `develop` and
`npm run dev`:

1. ~~Run `npm run test:sync-stack` once~~ **done 2026-11-02**: 20/20 pass on `sync-share-links`
   (spec 2's contract plus the sharing cases) against the local stack.
2. Signed in as the `WORKSPACE_E2E_*` account, open a dashboard's Share dialog and create a link.
3. Open the link in a private window (signed out): the dashboard shows read-only with the "made
   by a user" bar. In devtools, the response headers for the page carry `noindex` and
   `no-store`.
4. Edit the dashboard in the first window: the private window shows the change within about a
   minute.
5. Follow "Report this page": sjvair.com's contact form opens with the topic and page
   pre-filled.
6. Stop sharing (confirm), then reload the private window: the one "no longer available" page.
   Create a link again: it has a new token.

A gap found here goes to the user as a separate sjvair.com plan (on `develop`), not into the
spec 3 branch.

**Hand check for spec 4 on the real stack** (needs the stack on sjvair.com `develop` and
`npm run dev`):

0. ~~Run `npm run test:sync-stack` once~~ **done 2026-11-03**: 29/29 pass on `sync-recovery`
   (specs 2 and 3 plus the recovery cases). It found that a signed-out delete with no CSRF token
   is refused 403 by the CSRF check before the sign-in check; the contract now allows that.
1. ~~Two browsers signed in as the `WORKSPACE_E2E_*` account. Delete a dashboard on one, restore
   it (Recently deleted) on the other. Then delete one on the first, choose Delete now, and confirm
   the other drops it.~~ **done 2026-11-03**, scripted with Playwright (two browser contexts as two
   devices, `npm run dev` on `sync-recovery`): the restore reached the first device, and after
   Delete now the server answered `gone` and the other device dropped it.
2. ~~Edit a dashboard on two different days (or after a schema bump), then use "Restore an earlier
   version" and pick one from the list.~~ **done 2026-11-03** the same way, on one day: the first
   save after creating a dashboard makes the day's snapshot, so the list showed it ("before that
   day's first change"); restoring brought it back, the server kept the replaced version as a
   `conflict` snapshot, and Undo worked. Restoring a version with no stored name showed the
   previous name for under a second, until the autosave; fixed the same day (the header now
   numbers a just-cleared name at once).
3. ~~With the sjvair.com `deletedAccount` change and a dashboard build imported into the stack, at
   `http://localhost:8000/workspace/`: delete a throwaway `beta_tools` account that has a
   dashboard, sign in as the `WORKSPACE_E2E_*` tester in the same browser, and check its space is
   gone and the tester's is still there.~~ **done 2026-11-03**, scripted with Playwright (one
   browser context; the stack serving sjvair.com PR #299's branch, dashboard `main` at `26c40c0`
   imported): after (b) IndexedDB held only the throwaway's `account:<id>` space. After the
   delete, the login page said "Your account was deleted". The tester's first `/workspace/` page
   had `deletedAccount` with the throwaway's id (block keys `v`, `user`, `deletedAccount`). The
   throwaway's space was then gone from every store and the tester's was there. The next page's
   block had no `deletedAccount`.

Decisions later specs need:

- Reserved ids `profile`, `export`, and `shared` are refused on save (route collisions). The
  dashboard's ids are random, so this matters only if ids are ever user-chosen.
- `SharedDocument` includes `id`, for "Make a copy" (`copiedFrom`), the credit lookup, and
  "You already have a copy".
- Share and revoke bump `updated_at` but not `version`, so `listDocuments({since})` can return
  a document with the same version but a changed `visibility` or `share_token`.
- After account deletion sjvair.com lands on the login page with "Your account was deleted".
- The server counts size in Python code points; the dashboard's `MAX_DOCUMENT_CHARS` counts
  UTF-16 units (JS `.length`), so the server is never stricter than the client.
- In the SDK every documents error is a `DocumentRefusal` (fallback codes `unauthorized`,
  `forbidden`, `not_found`, `unknown` when the server gives none); schema mismatches throw
  `DocumentResponseError`.
- `GET documents/export/` is a browser download (the backup envelope), not an SDK call. It
  excludes Recently deleted, and the /account/ page says so.
- Deferrals from spec 1 are in `DEFERRED.md` ("Platform & infrastructure" and "Documents &
  saving").

### Foundations (Release 1, step 1): history and open items

**Foundations finished 2026-10-27** and is merged into `main` (#11). Its last spec, 5b, the
sign-in side, merged the same day as data-dashboard
[#10](https://github.com/SJVAir/data-dashboard/pull/10) (into `foundations`), with sjvair.com
#296 (into `develop`) and sdk-js #33 (into `release/4.8.0`; no release cut). Design:
`docs/superpowers/specs/2026-10-27-foundations-5b-sign-in-design.md`.

- **What 5b built:** the platform adapter's identity capability (reads the template's
  `sjvair-identity` block, or `account/` once when there is no block), re-checks on focus
  (at most every 30 seconds), on coming back online, and when the account menu opens, a cross-tab
  identity message, a "Sign in" button and account menu in the top bar, sign-out (a POST to
  `/account/logout/`), and toasts for session changes this tab didn't cause.
- **On the server (sjvair.com #296):** session-cookie `account/` responses and a session GET of
  `account/login/` (v1 and v2) omit `api_token`; signed out is 401; `workspace_identity()` uses
  `session_user_data()`; the site's Logout link is a POST form; the login page keeps `next`.
  **In sdk-js (#33):** types only, `SessionUserDetails` and overloads. The dashboard doesn't
  wait for an SDK release: it validates the account response with its own schema.
- **Checked by hand (2026-10-27):** the embedding suite 1/1 and the dev-stack smoke 2/2 against
  the local stack, plus a scripted headless check of the sign-in round trip, cross-tab sign-out,
  the site's Logout form, and the focus re-check, with 0 CSP violations.
- **Held for sync** (in `DEFERRED.md` → "Accounts"): the space switch and the rest of the
  account-space behavior (built in sync spec 2; see Done). The sign-up return trip waits for
  the email-only accounts track (before go-live at the latest).
- **Local-dev notes:** E2E builds clear `VITE_PROD_URL` (a local `.env` setting had pointed the
  test build at www.sjvair.com). After pulling sjvair.com changes that touch its sass, rebuild
  the local CSS (`invoke styles` in the web container); compiled CSS isn't in git.

**Needed from you:**

- sjvair.com `develop` reaching `main` (a production deploy, so your call). **Held until the
  data dashboard is done** (the user, 2026-11-04); the day-of checklist (deploy window, summary
  catch-up) was in `DEFERRED.md` (deployed 2026-11-25; the record is with the coordinator). It carries #292
  (unblocks the resticus CSRF merge), #293 (metadata enablers, needed before @sjvair/sdk
  4.8.0), #295 (hosting; the route stays behind `beta_tools`), #296 (5b's sign-in side), and
  #297 (sync spec 1's documents API; its cookie-authenticated writes need resticus #25 in
  production first).
  #287, #288, and #289 already reached `main` in release #291 (2026-10-22). It's no longer
  blocked on the dashboard: sjvair.com's build imports dashboard `main`, which now has the
  embedding build. Once deployed, `/workspace/` is live behind `beta_tools`.
- **At ship time:** the Heroku config vars listed in sjvair.com #295, including the DSN as
  `VITE_SENTRY_DSN` and the Sentry project's CSP security endpoint as `WORKSPACE_CSP_REPORT_URI`.
- **In the Sentry project's settings:** turn on "Prevent storing IP addresses" and the
  server-side data scrubber, if not already on.
- Restrict the MapTiler and NREL keys by domain.
- Add testers to the "Beta testers" group for the preview.
- License and attribution text for the 8 datasets with an empty catalog `license` (before
  go-live; see below).

**Status (2026-10-26): Foundations spec 5a (shipping readiness) is done**, merged into
`foundations` as PR [#9](https://github.com/SJVAir/data-dashboard/pull/9) (14 tasks), and the
sjvair.com hosting track as sjvair.com PR #295 into `develop`. 5a built the embedding build
(bootstrap entry, `version.json`, reload refresh), the browser-floor notice, scrubbed Sentry
reporting, the CSP host list, the MIT license with a license check and third-party notices, the
bundle budget, the manifest and placeholder icons, the offline banner, the dev proxy to the local
sjvair.com stack, the hand-run embedding suite, and the privacy note and feedback link. The
product is named "SJVAir Dashboard" (decided 2026-10-26).

- **Sentry project created (2026-10-26).** Its ingest host
  `https://o270131.ingest.us.sentry.io` is in `csp-hosts.json` (mirrored in sjvair.com). The DSN
  is in the local `.env` only (git-ignored; E2E builds force it empty). A hand check sent a test error
  to Sentry (HTTP 200): the email, coordinates, and dashboard id arrived as `[email]`, `[coord]`,
  `[id]`, the URL as `/dashboards/:id`, `infer_ip: "never"`, no user. The remaining Sentry steps
  are under "Needed from you".
- **The embedding suite passed its first real run (2026-10-26)**, run by the sjvair.com session: 1
  passed in 3.2s, unchanged. Local stack on sjvair.com `feature/workspace-hosting` b02e249b, CSP
  enforced, dashboard imported from `foundations-5a-shipping` d44f2bc, signed in as the seeded beta
  tester. A separate Chrome check showed no console errors on `/workspace/`, the browser's manifest
  fetch got 200, and both icons were 200 `image/png`.

**Status (2026-10-25): Foundations specs 1, 2, and 3 are merged into `foundations`; planning is complete and merged into `main`** (PR #5, 2026-10-19,
with the user's approval). A final consistency and build-readiness sweep (2026-10-14) fixed
the remaining leftovers and settled five build details (relative file references, one
`place` field per layer, `default-place` kept inside the starter, a CSP scoped to the
dashboard's own static folder, `span` checked against a range's full unit). Also settled
2026-10-14: the AQ-level tier mapping, text alerts opening to everyone before Release 2,
and the copyright holder (Central California Asthma Collaborative).

- **Waiting on others:** the legal adviser's answers (`DEFERRED.md` → "Open decisions"),
  which only gate the final email-only accounts plan; and whether email alerts get their
  own rollout switch (Release 2 server plan).
- **Needed from you before go-live:** the license and attribution text for the datasets whose
  catalog `license` is empty (air-quality, weather, pesticide-use, pesticide-notices,
  forecasts, calheatscore, calenviroscreen, emissions); decided 2026-10-22 to leave it empty
  until then. See `DEFERRED.md` → "Open decisions".
- **Done 2026-10-19/20: the three sjvair.com-side fixes** (outcomes under each warning
  below). The sjvair.com PRs (#287, #288, #289) reached production in release #291
  (2026-10-22), and mobile #112 shipped in mobile 4.0.6 the same day. sjvair.com work now
  targets its new `develop` branch during Foundations.
- **Now (2026-10-20): Foundations is split into five specs**, built as stacked PRs on
  `foundations`: (1) the working core, (2) the data layer, (3) safety and sharing,
  (4) Collections, (5) shipping readiness, in that order (spec 4 was dropped on 2026-10-25;
  Collections moved to Release 3, see below). Spec 1 is
  `docs/superpowers/specs/2026-10-20-foundations-1-working-core-design.md`; its finish
  line is "create a dashboard, add placeholder widgets, and have it autosave". The sdk-js
  request-options change (needed by spec 2) got its own sdk-js plan alongside spec 1; it is now
  released 2026-10-21 as @sjvair/sdk 4.7.0.
- **Spec 1 is done: merged into `foundations` as PR #6 (2026-10-21)**, with its
  finish-line, cross-tab, and accessibility E2E tests green on Chromium, Firefox, and
  WebKit in CI. PRs into `foundations` now run the full three-engine suite (GitHub can't
  start a workflow by hand until one exists on `main`). After trying the build, menus
  changed: a scope's items stay out of nested menus unless marked `bubbles`, so widget
  menus show no dashboard actions, and Undo / Redo sit in the dashboard's own menu.
- **sdk-js request options are released (2026-10-21)**: @sjvair/sdk 4.7.0 (PRs #30 and #31;
  #31 also matched the region types to the server). See `ARCHITECTURE.md` → "SDK request
  options".
- **monitor-map upgraded to sdk-js 4.7.0 (2026-10-21)**: monitor-map PR #124 merged into
  `main` (version 4.3.0, request cancelling; design and plan in
  `docs/superpowers/{specs,plans}/2026-10-21-monitor-map-sdk-4.7*`). Subscribe was checked by
  hand against local sjvair.com (same-origin build, signed in). **Published to npm as
  4.3.0 the same day** (GitHub Release v4.3.0, with the user's approval); the mobile app must bump its `@sjvair/sdk` to `^4.7.0` when it takes
  4.3.0 (`DEFERRED.md`). The resticus CSRF fix is now unblocked.
- **resticus CSRF fix built and verified (2026-10-21/22); PRs open (2026-10-22):
  resticus [#25](https://github.com/dmpayton/django-resticus/pull/25), sjvair.com [#292](https://github.com/SJVAir/sjvair.com/pull/292).** Design and plan: `docs/superpowers/{specs,plans}/2026-10-21-resticus-csrf*`.
  - resticus `fix/session-csrf` (on the user's fork `alexandermccormick/django-resticus`;
    PR #25 into `dmpayton/django-resticus:develop`): the CSRF check on the session
    path, plus two multipart parsing fixes. 186 tests pass.
  - sjvair.com `fix/csrf-ready` (PR #292 into `develop`): 43 `RequestFactory` tests opt out of
    CSRF, and the admin Data Export form gets `{% csrf_token %}`. 3521 tests pass, with and
    without the fix.
  - Signed-in subscribe check on local sjvair.com (same-origin monitor-map 4.3.0): passed.
    Without `X-CSRFToken` the write gets 403; token-only writes and admin export work.
  - **The local sjvair.com stack runs the fix (2026-10-22)**, not resticus `develop`: an
    uncommitted `sjvair.com/docker-compose.override.yml` (in `.git/info/exclude`) mounts a
    pinned resticus worktree (`~/workspace/django-resticus/.worktrees/session-csrf`, detached
    at `49883d4`, the tip of #26's `fix/csrf-follow-ups`, so #25 plus the follow-ups) over the installed package in the web and worker containers. **Remove it**
    (delete the file, recreate the containers, remove the worktree) once #25 is merged into
    resticus `develop` (and #26 too, if it's kept) and the image is rebuilt. If #25 or #26
    gets new commits, move the worktree to them
    (`git -C <worktree> checkout --detach fix/csrf-follow-ups`) and restart the containers. Check it's live: `grep -c '^def enforce_csrf'` on the container's
    `site-packages/resticus/auth.py` prints `1`. The mount path is tied to the image's Python
    3.14.
  - **Follow-ups from the review: resticus [#26](https://github.com/dmpayton/django-resticus/pull/26)** (draft, `fix/csrf-follow-ups`
    stacked on `fix/session-csrf`; review and merge after #25): skip the credential lookup
    on safe methods, a non-UTF-8 token is a 401, the authenticator CSRF rule documented, and
    `ApiClient.patch`. 189 resticus tests and the sjvair.com suite pass. The local stack
    runs it (2026-10-22).
  - **Next for it:** sjvair.com #292 merged into `develop` (2026-10-22). #25 is a **draft**,
    with the user's note that it waits until #292 reaches sjvair.com `main`. The resticus
    developer reviews and merges #25; **the user tells them when**. Before that, monitor-map 4.3.0
    and #292 must be live in production (merge order in `ARCHITECTURE.md` →
    "CSRF protection").
- **Spec 2 (the data layer) is done: merged into `foundations` as PR [#7](https://github.com/SJVAir/data-dashboard/pull/7) (2026-10-25).** Dataset
  adapters, the query client with live polling, resolution and period stitching, the `format`
  module, `readableColor`, and a dev-only data page at `/workspace/dev/data` (removed
  2026-11-11; widgets and tests cover the data layer now). Design and plan:
  `docs/superpowers/{specs,plans}/2026-10-22-foundations-2-data-layer*`. Its deferrals are in
  `DEFERRED.md`.
- **PR #7 now uses @sjvair/sdk 4.8.0-beta.1 (2026-10-25)**: raw entries, the dataset catalog,
  and region codes go through the SDK's wrappers instead of workarounds (pinned exactly until
  the next stable SDK, now 5.0.0, is released; see `DEFERRED.md`).
- **Spec 3 (safety and sharing) is done: merged into `foundations` as PR
  [#8](https://github.com/SJVAir/data-dashboard/pull/8) (2026-10-25).** Share links and
  `/import` (with "You already have a copy"), Export/Import, backups that restore without
  overwriting, Recently deleted with a 30-day purge, Clear my data, the storage note with
  click-to-protect (Firefox) and the backup reminder, version skew handling (`version.json`,
  chunk failures, old tabs on IndexedDB upgrades, `migrateChange`), kept originals with
  "Restore an earlier version", and the spec-1 robustness items. 610 unit/browser tests;
  147/147 E2E on Chromium, Firefox, and WebKit. Design and plan:
  `docs/superpowers/{specs,plans}/2026-10-25-foundations-3-safety-sharing*`; its deferrals are
  in `DEFERRED.md` (including a manual check that 8,000-character links survive Google
  Classroom and webmail before the private preview, and `bits-ui` held at 2.19.2).
- **Spec 4 (Collections) is dropped (2026-10-25).** While planning it, the user moved
  Collections and "Mark for analysis" / "Analyze" to Release 3, where the analysis engine
  gives them a purpose; in Release 1 a Collection could be gathered but not used. See
  `DEFERRED.md` → Collections and "Mark for analysis" in Release 1. Foundations is now four
  specs; spec 5 keeps its number.
- **Spec 5 was run with a coordinated hosting track (planned 2026-10-26, done the same day).**
  The spec 5 session wrote a **"Hosting contract"** (entry file names and static path, the
  identity `json_script` block's shape with no API token, the CSP host list, where
  `version.json` and the manifest are served, the `csrftoken` bootstrap) that a parallel
  sjvair.com session built against (branched from `develop`).
- **Spec 5 was split (2026-10-26): 5a shipping readiness (done, PR #9), then 5b the sign-in
  side (next; see the top of this section).** The 5a design, with the Hosting contract, is
  `docs/superpowers/specs/2026-10-26-foundations-5a-shipping-design.md`. The sjvair.com side
  merged as #295 (its worktree is removed). Decided along the way: the preview is the
  `beta_tools` flag; upload exactly as monitor-map (compression and headers deferred);
  OFL-1.1 allowed for fonts; feedback via `/contact/`.
- **The other parallel tracks (recommended 2026-10-26):** server-backed documents during
  step 2, after spec 5b; email-only accounts once the legal adviser answers; the rest of
  step 3 (metadata enablers) in its own parallel session whenever convenient. Then step 2,
  the design pass, step 4, step 5, and go-live. What's needed from you is listed at the top
  of this section.

**All 10 decisions from the 2026-09-29 review are recorded (2026-10-13)**, plus the
base-path change to `/workspace/`. Nothing from that review is pending.

**Broad review pass (2026-10-13, after those decisions).** IDEA.md traceability came back
clean; about 40 stale or missing passages were fixed; and six gaps were decided:

1. Regions and locations are referenced by type and official code, not the server's
   per-database id.
2. The version 1 document body is specified (`DashboardBody`, `WidgetInstance`,
   `DateRangeSpec`; one place or a multi-selection per layer; a `default-place` reference;
   per-type date constraints).
3. A per-rule event record on the server feeds the inbox and delivery log for every kind
   of rule, and "fires" is defined per kind.
4. Each local space and every save is bound to an account id, enforced by the server; the
   dashboard gets identity without the API token.
5. **The dashboard is embedded in a dedicated Django template** (the monitor-map pattern,
   not extending the site's base template); the view holds the CSP host list. This
   replaced an earlier assumption that the view serves the dashboard's own `index.html`.
6. The server reports which alert channels an account can use (covers the `sms_alerts`
   rollout flag).

**Hosting pass (2026-10-13).** A narrower check of the hosting, build, and sign-in sections
against the template-embedding model found that production static files are served from
S3 (another origin), uncompressed and without cache headers. Decided: the dashboard uses
that same pipeline, with the accommodations in `ARCHITECTURE.md` → "Template embedding"
(headers set at upload, the static origin in the CSP, inline workers, the manifest and
later service worker served by Django). The rest of those sections was consistent.

**Sibling-repo review (2026-10-13).** A lot changed in the other repos; the docs were updated
to match (see "What changed in the sibling repos" below). The 10 decisions, as recorded
(two were reshaped by those changes):

1. ✅ **Alerts on the redesigned server** (sjvair.com PR #246, **merged 2026-10-12**). The
   redesign is now the baseline: escalation-only texts, built-in throttles, a daily
   reminder, no all-clear, and a `Notification` audit model with no `channel`.
   **(a) Decided 2026-10-13:** every rule and channel follows the server's escalation-only
   rules; no all-clear notification; the in-app inbox shows the timeline. **(b) Decided 2026-10-13:** the server's per-subscription throttles are the only guard
   rail; quiet hours deferred; no per-person cap. **(c) Decided 2026-10-13:** `Notification`
   gains `channel` (sms | email); the in-app inbox is a view with a last-seen marker
   (over rule events, per review-pass item 3); throttling stays per rule. This overrides the redesign's "no
   channel" non-goal, so it needs approval in the sjvair.com Release 2 plan.
2. ✅ **Schools as places** (decided 2026-10-13). `PlaceRef` gains
   `{ kind: "location"; source; code }` (official codes, per review-pass item 1) for the server's `Location` rows (schools, child care): "pick
   my school" in the place picker, no coordinate lookup or privacy handling needed, and
   alert rules can target a school. Step 3 adds location name search, SDK wrappers, and a
   production data check.
3. ✅ **Age policy** (decided 2026-10-13): accounts are 13+, with a neutral age confirmation;
   under-13s use the dashboard anonymously; `full_name` optional; a site privacy policy;
   legal confirmation needed before the accounts plan is final.
4. ✅ **CSP and Sentry ownership** (decided 2026-10-13): sjvair.com's view holds the CSP
   host list and sends the header, and this repo keeps a reference list with a test
   (revised the same day once template embedding was settled); a separate
   Sentry project, DSN from a build-time config var, release = git commit; source-map
   upload deferred. Also decided: **the base path is `/workspace/`, not `/explore/`** (the
   server's "data explorers" made `/explore/` confusing).
5. ✅ **Local document ownership** (decided 2026-10-13): local storage is split into an
   anonymous space and one per account; sign-in asks once about anonymous work; sign-out
   removes the account's local copies; an expired session hides and keeps them (30 days);
   an ID owned by someone else uploads as a copy.
6. ✅ **User content under sjvair.com's name** (decided 2026-10-13): a fixed "made by a
   user, not an official SJVAir page" bar on shared pages, `ugc nofollow` links, `noindex`,
   a report link to the contact form, and staff takedown in the Django admin.
7. ✅ **Stable ids and retirement** (decided 2026-10-13): ids are permanent and never reused;
   entries are retired (with an optional replacement), not deleted; widgets show a clear
   state and offer a switch; rules pause and notify; no silent rewrites. `ceidars` became
   `emissions` (sjvair.com #282, merged 2026-10-13), so we build against `emissions`.
8. ✅ **Recovery after a bad upgrade or sync bug** (decided 2026-10-13): validate after
   upgrading, keep the original locally (30 days), keep server snapshots (pre-upgrade plus
   daily, 30 days), a "Restore an earlier version" list, a server block list for bad
   builds, and permanent fixtures for every past format version.
9. ✅ **Account deletion** (decided 2026-10-13): immediate and complete, as today, extended to
   documents, snapshots, share links, rules, and the display name; others' copies stay; a
   backup download is offered first; done from sjvair.com's account page.
10. ✅ **Trailing date ranges** (decided 2026-10-13): the Rolling method gains a "Last" group
    (24 hours, 3/7/30/90 days, 12 months), stored as an amount and unit, in Pacific calendar
    days including today. Still three methods.

**What changed in the sibling repos (reviewed 2026-10-13):**

- **Mobile app:** `../mobile` (`SJVAir/sjvair-mobile`, v4.0.5) is now the current app; the
  old `v3-mobile` working copy is gone. All docs now say `mobile`.
- **monitor-map 4.0–4.2** shipped (options toolbar, unified legend, `/core` and `/routes`
  entry points). It is **still one map per page**, so the `map-sdk` split still stands;
  the rebuild becomes monitor-map 5.0 and must keep `/core` and `/routes` for the mobile
  app.
- **sjvair.com `main`** gained the notifications redesign (#246) and the Pesticides Data
  Explorer (#275), and on 2026-10-13 the Facility Emissions Explorer (#282, which moved the
  API from `ceidars/` to `emissions/`). **Still open:** legacy-entries backfill (#261). New on `main`:
  `Location` (schools, child care), region types `air_district` and `ab617` (`place`
  removed), `regions/geojson/` and `?buffer=`, the region list without boundary geometry,
  21 pesticide routes with monthly rollups, and a waffle `beta_tools` gate for `/tools/`.
  **Unchanged:** PM2.5 breakpoints (still not fixed), metadata endpoints, accounts (phone
  still required), resticus unpinned, no CSRF/CSP, no cache headers, the monitor-map
  import script.
- **`@sjvair/sdk`** is unchanged (4.5.0, no open work). Everything planned for it is still
  to do, and it now also lacks wrappers for the new pesticide and region endpoints.
- **sjvair.com `next`:** no longer the working base. `origin/next` is stale (475 behind
  `main`); the old local integration branch is `my-next`, with `rebuild-next.sh` only in
  its worktree. Three of its four branches are merged; #261 remains an open PR against `main`. New sjvair.com work branches from `main` again unless the user says otherwise.

**Final-review decisions: complete (2026-09-24 → 2026-09-28).** A three-way final review
found 12 gaps; all are decided and recorded. #1–#3, #8 and #9 cover the map-sdk split, the
dropdown picker, and the dataset definition. The rest:

- [x] **#4 Resolution for data without summaries**: catalog-driven; daily-native data
      as-is; weather/PM10 raw with a span cap, downsampled in a worker; server summaries
      for them deferred. See `ARCHITECTURE.md` → "Data resolution & live refresh".
- [x] **#5 Document identity and sharing**: server keeps client UUIDs; `/workspace/shared/:token`
      (revocable, anonymous read-only + copy); `public` reserved; body stored without
      interpretation; automatic replay of non-overlapping edits plus a 3-choice prompt;
      no CRDT. Also decided: readable routes and the `/workspace/` base path.
- [x] **#6 Sync scope and sign-out**: every document syncs when signed in; sign-out
      offers keep/remove (**superseded 2026-10-13:** sign-out removes the account's local
      space); preferences stay local; "Clear my data" is
      browser-only.
- [x] **#7 Rolling ranges**: dashboards stay rolling; staging freezes to fixed Pacific
      dates, with a per-item "keep rolling" toggle; exports always record fixed dates.
- [x] **#10 CSRF**: fix in django-resticus (`~/workspace/django-resticus`): enforce the
      CSRF check for session-authenticated writes. The SDK sends `X-CSRFToken`, and
      sjvair.com pages that call the API with the cookie send it too (later found: the only
      such caller is monitor-map's subscribe button, fixed by upgrading it to sdk-js 4.7.0;
      see `ARCHITECTURE.md` → "CSRF protection"). Not pinned (the user
      is talking with the developer), so those changes land before or with the resticus
      merge. See `ARCHITECTURE.md` → "CSRF protection". **Built and verified 2026-10-22**
      (resticus #25, sjvair.com #292; both open).
- [x] **#11 Email alerts and accounts**: email alerts need a verified email plus
      one-click unsubscribe. **Email-only accounts in Release 1**: phone optional, a new
      email verification flow, login by either; phone flows keep working for mobile.
- [x] **#12 Existing SMS subscriptions**: migrate to monitor rules that reproduce today's
      behavior exactly. (**Superseded 2026-10-13:** the original plan had new rules send a
      "back to normal" message with caps and quiet hours; every rule now follows the
      server's escalation-only design, with no all-clear and only its existing throttles.) Legacy endpoints stay as a logged compatibility layer; their removal and the
      mobile update are deferred.

**IDEA.md Open Questions resolved (2026-09-23 → 2026-09-24, branch `planning`).** They and
the follow-up gaps are resolved and recorded in `ARCHITECTURE.md`;
sequencing is in `ROADMAP.md`; every deferral is in `DEFERRED.md`.
A full traceability review against IDEA.md (2026-09-24) fixed the remaining gaps
and decided nine follow-ups (more were settled later that day: the fresh start and the
v1-lessons step, the deploy model, the sign-in staging, `analyzable` and the 3-day window,
the private preview and go-live, and the full test gate on PRs into `main`): minimal Collections in Release 1 (moved to Release 3 on 2026-10-25), autosave with durability
safeguards, server documents in Release 1, dataset accordions as layers, Pacific time,
hosting under `sjvair.com/workspace/`, an installable app (revised 2026-09-28: manifest only, no service worker), WCAG 2.2 AA, and the
testing strategy.

Next steps (each its own spec → plan → implementation, per the brainstorming process):

0. When planning is finished: merge `planning` into `main` (**needs the user's approval**).

1. **PM2.5 breakpoint fix**, the **mobile Alerts screen fix** (sjvair.com, the SDK, and the
   mobile app), and the **missing forecast zones** on sjvair.com (all urgent and independent
   — see below; planned for a new session once the `planning` branch is done).
2. **Release 1, step 1: Foundations** spec (this repo). Its data layer depends on the
   **sdk-js request-options change** (first item of the step 3 metadata track), so plan
   that first (released 2026-10-21 as @sjvair/sdk 4.7.0).
3. ✅ **AQ levels mapped onto CalHeatScore's 0–4 tiers** (2026-10-14): Good 0, Moderate 1,
   Unhealthy for Sensitive Groups 2, Unhealthy 3, Very Unhealthy and Hazardous 4
   (`ARCHITECTURE.md` → "Shared action tiers"). Heat maps one to one and uses
   CalHeatScore's official guidance.
4. ✅ **Production row counts verified 2026-10-14:** 201 school districts and the schools
   are loaded; the 3 `custom` forecast zones are missing, and importing them is tracked
   under item 1.
5. In parallel once approved (sjvair.com / sdk-js / django-resticus plans): Release 1's
   **metadata enablers**, **hosting under `/workspace/`**, **email-only accounts**, and
   **server-backed documents** (CSRF fix first) tracks, plus **server alerting**
   (Release 2).

## Planning session record: IDEA.md (2026-09-23 → 2026-09-24)

`IDEA.md` describes a larger direction (Dashboard / Widget Creation (now the Data Portal) / Analysis views,
windowed widgets, alerts, Tauri). We worked through its **Open Questions** in order,
updating the docs after each one.

- [x] **Q1 Tauri now or later?** → Web-first, Tauri-ready. See `ARCHITECTURE.md`
      → "Platform strategy" and "Authentication".
- [x] **Q2 Map widget partial dataset selection** → Stage query descriptors, not data;
      one `SpatialSelection` model fed by feature picking (A), region picking (B), and
      later drawn shapes (C, opt-in map plugin; now `map-sdk`). No map time scrubbing. See
      `ARCHITECTURE.md` → "Widget data selection".
- [x] **Q3 Map SDK modularity / plugin system** → `@sjvair/monitor-map` 4.0 (a version number since used by an unrelated release; the
      rebuild is now 5.0) clean
      break: per-map `MapContext` instead of singletons, factory plugins with data-source
      interfaces, `MapShell` + lightweight `MapView`, injected config; migrate
      sjvair.com and `mobile` in the same effort (restructured 2026-09-24 as
      `@sjvair/map-sdk` (pre-1.0, then 1.0 once validated) plus monitor-map rebuilt on it; consumers migrate one at a
      time). See `ARCHITECTURE.md` → "Map SDK".
- [x] **Q4 Dashboard layout mechanics** → Snapping grid (no overlap), pure layout
      engine + CSS Grid rendering, fullscreen within dashboard area, minimize-to-taskbar
      with compaction, vertical scrolling with cooperative map gestures, multiple
      dashboards for crowding. See `ARCHITECTURE.md` → "Dashboard layout mechanics".
- [x] **Q5 Dynamic context menu architecture** → Shared scoped action list (data, not
      Snippets); DOM-ancestry resolution with payload enrichment for canvas widgets;
      specific-first merge; bits-ui `ContextMenu`; same actions power widget "⋯" menus
      and a future command palette. See `ARCHITECTURE.md` → "Actions & context menu".
- [x] **Q6 Analysis view**
  - [x] Staged data → named **Collections** of query descriptors, independent of
        dashboards (provenance link only); active + per-dashboard default targets.
  - [x] Engine → generic date-aligned core; starters and user analyses share one
        `AnalysisSpec` format; pitfalls (resolution/geography/lag/spurious correlation)
        are built-in steps. See `ARCHITECTURE.md` → "Analysis: Collections & engine".
  - [x] Health data → **CalEnviroScreen only**; outside health data + ER-lag analysis
        deferred (see `DEFERRED.md`).
  - [x] Pre-defined analyses → **all 10** confirmed. See `ARCHITECTURE.md` →
        "Starter analyses".
  - [x] Save/share → one versioned `SavedDocument` format for dashboards/Collections/
        analyses; local + JSON file + URL-fragment sharing first (fork on open);
        server-backed live links later (since moved into Release 1). See `ARCHITECTURE.md` →
        "Saving & sharing documents".
  - [x] Notebooks → "Export to notebook" bundles (Python, R, Deno/TS; Parquet + CSV +
        `collection.json`) plus embedded **JupyterLite with Pyodide only**, bundled
        offline, as a separate static app. Licensing OK. See `ARCHITECTURE.md` →
        "Notebooks" and `docs/reference/jupyterlite-kernels.md`.
- [x] **Q7 Metadata gaps audit** → per-domain `…/meta/` + top-level `meta/datasets/`
      catalog; coverage as a separate endpoint; 7 prioritized gaps + hardcoded-value
      cleanup. See `ARCHITECTURE.md` → "Metadata as source of truth".
- [x] **Q8 More widget ideas** → first release adds Current conditions, "Can we go
      outside?", Forecast strip, Alerts feed, Data table, Notes, Hour × weekday heatmap
      to Map/Calendars/Chart (the Alerts feed ships in Release 2); the rest deferred. See `ARCHITECTURE.md` → "Widget catalog".

**Planning session gaps (all resolved 2026-09-24).** Found while working through IDEA.md;
each was interviewed and recorded:

- [x] **Alerting design** (see `ARCHITECTURE.md` → "Alerts").
  - [x] Split: client self-monitoring (anyone) vs server automated alerting (accounts).
  - [x] Watch-list: pollutants on monitor/region targets (gated by available-pollutants
        metadata), forecasts, nearby pesticide notices; others deferred.
  - [x] Thresholds: level categories only; server-defined averaging windows; notify on
        crossing/escalation/optional all-clear; daily caps + quiet hours. (**Superseded
        2026-10-13:** escalation-only, no all-clear, the server's throttles only.)
  - [x] Channels: SMS (all alert types) + email + in-app inbox first; web push next;
        mobile push deferred.
- [x] **Spanish / i18n** → ship English-only, translation-ready: Paraglide JS (English
      messages only) + 8 day-one practices; translations deferred. See `ARCHITECTURE.md`
      → "Internationalization".
- [x] **Accounts & anonymous use** → existing sjvair.com accounts; everything anonymous
      except alerts / server docs / sync; lazy sign-in; browser profile as the boundary
      with "Clear my data" + session-only sign-in. See `ARCHITECTURE.md` → "Accounts & anonymous use".
- [x] **Live refresh & data volume** → automatic resolution by span with incomplete-period
      stitching; data-cadence-aware refresh, shared polls, pause when hidden; minimized
      widgets refresh only with thresholds. See `ARCHITECTURE.md` → "Data resolution &
      live refresh".
- [x] **URL state with dashboards** → URL = location, document = content (routes for
      dashboards, fullscreen widgets, the Data Portal, Analysis, `/import#…`); document-
      level undo/redo via `applyChange` in the first release. See `ARCHITECTURE.md` →
      "Routing, URL state & undo".
- [x] **Sequencing** → `ROADMAP.md` rewritten: PM2.5 fix now; Release 1 Dashboard
      (foundations → layout → metadata enablers ∥ → widgets → monitor-map 4.0 (now `map-sdk`) + Map
      widget on map-sdk → starter dashboard + go-live, since revised: the starter is built in step 4 and step 6
      adds the Map widget); Release 2 Alerts (server work starts
      alongside Release 1); Release 3 Analysis. Map widget waits for 4.0 (since restructured as `map-sdk`; the monitor-map rebuild is now 5.0).

**⚠️ Urgent, separate from this project: the mobile app's Alerts screen has never shown a
correct level.** Traced 2026-10-14 through sjvair.com, `@sjvair/sdk`, and the mobile app:

- The screen (`mobile/src/features/account/Alerts.svelte`) treats `alert.latest` as a PM2.5
  reading and compares it with the PM2.5 level ranges to choose the label and color.
- **`latest` was never a reading.** The server serialized the `Alert.latest` foreign key,
  i.e. the id of the latest `AlertUpdate`: a text UUID before the sqids migration (so the
  comparison always failed and every alert was dropped), briefly an integer during PR #246
  (a meaningless level), and since 2026-10-01 (`4c098322`) **not returned at all**, along
  with `id`. Every alert is dropped again and the screen says "There are no active air
  quality alerts" even during an alert.
- No error appears: `getAirAlerts` doesn't validate the response, so the SDK's
  `airAlertSchema` (`id: z.string()`, `latest: z.number()`) is never applied.
- It looks up PM2.5 levels only, so ozone alerts could never display correctly.
- Texts are unaffected; this is only the in-app list.

**Planned fix (to handle in a new session after the `planning` branch is done), each step
with an approved plan in its repo and explicit approval for any release:**

1. **sjvair.com (additive):** `account/alerts/` gains `level` (the current level key from the
   latest `AlertUpdate`). Nothing existing changes, so it can ship on its own first.
2. **sdk-js (minor release):** the alert type gains `sqid` and `level`; `id` and `latest`
   become optional and deprecated.
3. **Mobile (app release):** look up the level by key in the alert's own entry type's
   metadata (fixing ozone too) and stop using `latest`.

**Outcome (2026-10-20):** all three steps are done as PRs; nothing is released to users yet.

- sjvair.com **#287** adds `level` to v2 `account/alerts/` only (our clients all call
  v2; v1 is kept unchanged for outside users). Merged into sjvair.com `develop`.
- sdk-js **#29** (`sqid`, `level`; `id`/`latest` optional and deprecated) merged and
  **published as 4.6.0** (the JSR publish hung twice on JSR's side before going through).
- mobile **#112** (4.0.6): `findAlertLevel` matches `alert.level` against each level's
  `name` in the alert's own entry type (the metadata's level records are keyed in
  uppercase), rows keyed by `sqid`, "—" before the first update, the map opens on the
  alert's pollutant, and level badges use `readableColor`. QA'd against a local server.
  **Its GitHub Release must wait until #287 reaches production**, and needs explicit
  approval.

**⚠️ Separate from this project: three forecast zones are missing on production.** Checked
2026-10-14 through the public API: production has **0 `custom` regions**, and the live
`forecasts/` feed has only the 6 county zones (Fresno, Kings, Madera, Merced, San Joaquin,
Stanislaus). **Tulare (SJV Valley portion), Kern (SJV Air Basin portion), and Sequoia
National Park and Forest have no forecasts on sjvair.com**, because the forecast import
(`ZONE_TO_REGION` in `forecasts/tasks.py`) can't match them to a region. Fix: import the
three `custom` regions (and give them stable codes, per "Stable ids and retirement"), then
re-run the forecast import. To handle in a new session alongside the alerts fix.

**Outcome (2026-10-20):** no code change was needed to import them: the feed's 9 zone
labels, `ZONE_TO_REGION`, and `import_forecast_zones`' names already match, and the import
already assigns stable codes (`sjvapcd-kern-airbasin`, `sjvapcd-tulare-valley`,
`sjvapcd-sequoia`). Verified locally: the import fits the six reference counties at
0.99+ IoU, the Kern zone lies inside Kern County, Tulare valley + Sequoia tile Tulare
County exactly, and `fetch_forecasts` then covers all 9 zones. sjvair.com **#289**
(merged into `develop`) makes `fetch_forecasts` log an ERROR for any skipped zone, so a gap like
this can't stay silent. Each environment needs `import_forecast_zones` run once (done
locally); production is out of scope (the user's call, 2026-10-20; dropped in
`DEFERRED.md`).

**Worth doing, separate from this project: sjvair.com's static files are served
uncompressed.** Checked on production 2026-10-13: the map's script
(`static/monitor-map/sjvairMonitorMap.js` on S3) is sent as 2.18 MB with no
`Content-Encoding` and no `Cache-Control`. Uploading it compressed would cut the download
by roughly 70%. The dashboard's hosting plan sets these headers for its own files; the
same change would help the existing site.

**⚠️ Urgent, separate from this project: PM2.5 breakpoints in sjvair.com are
half-updated to EPA's 2024 AQI revision.** `camp/apps/entries/levels.py` `PM25` uses the
new Moderate boundary (9.1) but the old upper boundaries — `VERY_UNHEALTHY(150.5)` and
`HAZARDOUS(250.5)` should be `125.5` and `225.5` (verify against the EPA rule). Served via
`monitors/meta/`, so maps, legends, and alerts above "Unhealthy" misclassify in every
consumer. Also check the inline breakpoints in the PM2.5 entry class. Needs its own
approved sjvair.com plan; decided 2026-09-23 to fix independently of the dashboard.
**Every consumer found so far** (docs review 2026-09-28):

- sjvair.com: `entries/levels.py`, the inline breakpoints in
  `entries/models/particulates.py`, `generate_group_map.py`, `entries/tests/test_levels.py`,
  and the guideline templates
- monitor-map: the `150.5` fallback in `monitors-cluster-renderer.ts` (cleanup folds into the
  map-sdk rebuild)
- **mobile**: three files hardcode the pre-2024 scale: `src/components/PMGauge.svelte`
  (12.1/35.5/55.5/150.5/250.5), `src/lib/colors.ts`, and
  `src/components/AirQualityGuidelines.svelte`. (Re-checked 2026-10-13: the server
  breakpoints are still not fixed.) Tracked in `DEFERRED.md`; it needs its own plan and an app
  release.

**Outcome (2026-10-20):** sjvair.com **#288** (merged into `develop`) sets PM2.5 Very Unhealthy to
125.5 and Hazardous to 225.5 (verified against the 2024 final rule and EPA's AQS
breakpoint table), and every entry model now uses its shared set from `levels.py`
instead of an inline copy (the copies were identical, which is how both stayed wrong).
`generate_group_map` and the sample values in `test_levels.py` were updated too; the
guideline templates and calibration code were already right. **No stored data needs
recomputing**: alert records store level keys and summaries derive levels on display. On
deploy, open alerts at 125.5–150.4 or 225.5–250.4 step up a level and send an escalation
text (correct behavior). The mobile and monitor-map leftovers stay in `DEFERRED.md`.

## Work breakdown by ROADMAP step

Every item below comes from a recorded decision (see `ARCHITECTURE.md`). Standing rule: record
every deferral in `DEFERRED.md`. Sibling-repo items each need an approved plan first, and a
package release needs explicit per-release approval.

**Now (independent)**

- ~~sjvair.com PM2.5 breakpoint fix~~ — PR #288 (see the warning above).
- ~~The mobile Alerts screen fix~~ — PRs #287, sdk-js #29 (4.6.0), mobile #112; #287 reached
  production in release #291 and mobile #112 shipped in 4.0.6 (both 2026-10-22).
- ~~Import the 3 missing `custom` forecast zones~~ — imported and verified locally, PR #289;
  production is out of scope (see the warning above).

**Release 1, step 1: Foundations** (this repo)

Items marked ✅ are done. They were built in spec 1 (PR #6, 2026-10-21), spec 2 (PR #7,
2026-10-25), spec 3 (PR #8, 2026-10-25), or spec 5a (PR #9, 2026-10-26); "spec N:" notes say which
part of a larger item a spec did. **What's left is spec 5b** (the sign-in parts of the platform
adapter, local storage spaces, and the identity block) plus pieces that arrive with later steps,
noted on each item.

- ✅ **First, write `docs/reference/v1-lessons.md`**: what the v1 code and its 78 tests
  learned about server behavior, as behaviors rather than code. Examples:
  - monthly+ rollups exist only after the period ends
  - region boundaries are large, so they're fetched lazily for selected regions only, with
    concurrent fetches deduped
  - single-parent region-narrowing rules and child-type filtering
  - selected regions with no average get a black border
  - `land_use` and `mtrs` are too large to list
  - globe-projection zoom precision for large counties
  - year/month showing 0 or blank during initial load
  - map/calendar updates must not block on child-list refetches

  Harvest the edge cases the tests encode as well.

- ✅ Then the fresh start: remove the v1 app shell, sidebar, tab routes, and tab pages.
  Reuse existing code only if it's exactly what the new design needs.

- Platform adapter (spec 1: storage, preferences, and identity; spec 3: file export and
  import, clipboard, persistence, reset; spec 5a: online status and error reporting. Left: auth
  mode and token storage in 5b; notifications, background tasks, and opt-in geolocation arrive
  with step 4's thresholds and place picker): storage, notifications,
  file export, background tasks, online status, opt-in geolocation, error reporting,
  auth mode, and token storage. Preferences (last-opened dashboard, active Collection, the
  starter's chosen place)
  go through it; the v1 `preferences.ts` is removed, not migrated.
- ✅ Data layer (spec 2; in-memory cache shared across widgets; HTTP cache for reloads; documents in
  IndexedDB):
  - catalog-driven resolution for unsummarized data (worker downsampling, span caps)
  - automatic resolution selection
  - incomplete-period stitching
  - one poll per descriptor
  - pause when the tab is hidden
  - last-requested-wins
- ✅ Dataset adapter registry keyed by catalog id (spec 2, with one adapter, air quality; the
  rest arrive with their widgets in step 4); hide catalog entries with no adapter
  (`ARCHITECTURE.md` → "Metadata as source of truth" → "What a dataset is").
- ✅ `QueryDescriptor` type (spec 2): one definition, in `ARCHITECTURE.md` → "Widget data selection".
- ✅ A theme-token layer: all colors, fonts, radii, spacing, and motion as CSS variables; no
  hardcoded styling values in components.
- ✅ Paraglide JS (English-only) and the shared `format` module, before any new UI. The
  `format` module owns the time-zone rules: Pacific everywhere via `@date-fns/tz`,
  Sunday week start, DST-safe (`ARCHITECTURE.md` → "Time zone & calendar conventions").
- ✅ The version 1 document body (specs 1 and 2) as sketched in `ARCHITECTURE.md` (`DashboardBody`,
  `WidgetInstance`, `DateRangeSpec`, a layer's `place` or `selection`, `default-place`),
  with zod schemas; the spec finalizes field detail.
- ✅ `SavedDocument` types (spec 3: the kept originals and `migrateChange`; spec 1: types, zod schemas, the migration-chain machinery,
  `applyChange`, undo/redo, the change log, and cross-tab sync), a migration chain
  (validated after each upgrade, with the original kept locally for 30 days and permanent fixtures for every past `schemaVersion` run in
  CI), `applyChange`, and undo/redo. The `Change`
  format is serializable JSON with explicit `target`s, plus a persisted queue of unsynced
  changes with their base version, and cross-tab sync via `BroadcastChannel`
  (`ARCHITECTURE.md` → "Routing, URL state & undo").
- **Local storage spaces** (spec 1: the spaces in the IndexedDB schema; the rest is spec 5b) from
  the first IndexedDB schema: an anonymous space plus one per
  account, keying every document, queued change, and place preference; the one-time
  "add anonymous work to your account" prompt; sign-out removing the account's space;
  an expired session hiding it for 30 days; each space bound to an account id, re-checked
  on tab focus and before each sync; sign-in and sign-out applied across tabs
  (`ARCHITECTURE.md` → "Accounts & anonymous use").
- ✅ The **CSP host reference list** (spec 5a): one checked-in file of the hosts each directive needs,
  with a test that fails when code references an unlisted host (sjvair.com's view holds
  the deployed copy), and a listener that reports policy violations.
- Build output for embedding (spec 5a: all but reading identity, which is spec 5b): fixed-name entry script and stylesheet, hashed lazy chunks
  found by relative reference, `version.json`; identity read from the template's JSON data
  block. `index.html` is for local dev and standalone builds only.
  Files find each other by relative reference (`import.meta.url`; no runtime
  static-path helper), lazy assets keep hashed names, `default-place` is resolved at every
  exit from the starter and rejected by validation elsewhere, `span` is checked against a
  range's full unit, and "now" widgets keep their place in their single layer (no
  `target`). Workers are built inline, because static files are cross-origin in production.
  The second-origin E2E smoke run was dropped 2026-10-26; the beta preview exercises
  cross-origin. Sentry through the platform adapter: `VITE_SENTRY_DSN` (off when unset) and
  the git commit as the release and build id.
- ✅ Date-range resolution (spec 2; `DateRangeSpec` → Pacific dates) lives with the `format` module;
  no shared helper (decided 2026-11-05: monitor-map 5.0 uses `@sjvair/sdk`'s Pacific helpers).
- ✅ Local save plus Export/Import (spec 3) `.json` and URL-fragment share, with the `/import` route.
- ✅ Version skew (spec 3): open newer-`schemaVersion` documents read-only; tag queued changes with
  their `schemaVersion` and replay before migrating; a `version.json` check on focus and
  hourly, plus a chunk-load-failure reload prompt.
- ✅ Schema validation (spec 3; zod) plus size limits for every incoming document (file, fragment,
  server) before migration; reject invalid documents cleanly.
- ✅ Action/menu registry: pure resolution and merge logic, tested, plus a bits-ui
  `ContextMenu` host. Install shadcn-svelte `context-menu`.
- ✅ App shell: top nav, dashboard picker (a dropdown), and the new route table
  (`ARCHITECTURE.md` → "Routing"), plus `basePath` support for `sjvair.com/workspace/`.
- ✅ CI workflow: lint, type-check, tests, and build on every PR.
- ✅ A CI bundle budget (spec 5a; about 200 KB compressed of initial JS), per-widget-type code
  splitting, and an unsupported-browser notice (Chrome/Edge 111+, Safari 16.4+, Firefox 128+).
- ✅ A shared `readableColor` helper (spec 2; color2k) for text on level colors; outlined swatches;
  labels always shown alongside level colors.
- ✅ Error reporting (spec 5a) through the platform adapter to Sentry (strict PII scrubbing), an in-app
  privacy note, and a preview feedback link.
- ✅ Add an MIT `LICENSE` file (spec 5a) (`Copyright (c) 2026 Central California Asthma Collaborative
(SJVAir)`) (and `"license": "MIT"` in `package.json`), a CI license check
  (permissive only), and generated third-party notices.
- ✅ Test infrastructure (spec 1; the dev-stack smoke suite in spec 5a; `ARCHITECTURE.md` →
  "Testing strategy"): Vitest browser mode + `vitest-browser-svelte`, Playwright
  (Chromium/WebKit/Firefox) with fixture routing, `@axe-core/playwright`, and a dev-stack
  smoke suite. PRs into `main` run the full suite (three engines plus axe); feature-branch
  PRs run unit + component + Chromium E2E.
- ✅ Installable app (spec 5a): a web app manifest and icons (no service worker in Release 1), plus an
  offline banner from the online/offline events.
- ✅ "Clear my data" (spec 3).
- ✅ Vite dev proxy (spec 5a): `/api` and `/account/` to the local podman sjvair.com, plus a one-time `csrftoken`
  cookie bootstrap (Vite serves the app, so Django's `ensure_csrf_cookie` doesn't run in dev).
- ✅ Autosave (spec 1; "Recently deleted" in spec 3; debounced `applyChange` persistence), the
  "Saved" indicator, and picker actions: new, duplicate, rename, delete with an undo toast. Local soft delete with a
  "Recently deleted" list (about 30 days), and `copiedFrom` on local copies (starter, Save as
  copy).
- ✅ Local durability (spec 3): a `navigator.storage.persist()` request, a storage status note, a
  backup nudge, and clear quota and write errors.

**Release 1: design pass** (its own small sub-project, before step 4 and the private preview)

Spec: `docs/superpowers/specs/2026-11-03-design-pass-design.md`. Plan:
`docs/superpowers/plans/2026-11-03-design-pass.md`. Two stacked PRs: PR 1 (`design-pass` into
`main`, the look) and PR 2 (`design-pass-wording` into `design-pass`, wording and behavior).
**Both merged 2026-11-04 with the user's yes** ([#33](https://github.com/SJVAir/data-dashboard/pull/33),
[#34](https://github.com/SJVAir/data-dashboard/pull/34)); the user reviewed the wording first
("this browser" everywhere, a few rewordings).

- ✅ **Part 1, the look** (built 2026-11-03 on `design-pass`, Tasks 1–10; merged 2026-11-04, #33): the
  light and dark token sets with a contrast test; a synchronous `display` capability in the
  platform adapter, applied in `bootstrap.ts` before the app mounts; the Light / Dark / Match my
  device switch in the Help menu (with the new-tab cue on the feedback link); the restyled
  primitives and shell (cards, focus ring, top bar with the SJVAir logo); four-across density
  (the placeholder widget defaults to 3 columns; the starter is 3 + 3 + 6 columns, a four-across row
  with one double-width widget);
  copied brand assets and SJVAir app icons with a maskable icon; the token-discipline test;
  and axe in both modes, with a theme E2E spec. The toaster no longer uses `mode-watcher` (it
  read its own `localStorage` key, so blocked storage stopped the app from starting). See
  `ARCHITECTURE.md` → "Theme & style".
- ✅ **Part 2, wording and behavior** (built 2026-11-03, Tasks 11–21; merged 2026-11-04,
  #34): the save indicator names a conflict and
  announces only changes that matter; the Share dialog's name field retries and words each
  failure, and a read-only dashboard says why it can't be shared; Recently deleted and the
  earlier-versions list tell the account apart from the device; unreadable dashboards are listed
  with Download and Delete; copies get names like "Copy of School"; announcements and toasts go
  to the open dialog's own live region; keyboard and touch arranging got their loose ends and a
  resize animation. The new wording is listed in PR 2's description for the user's review.
- After PR 1: tell the `map-sdk` session the final token names (`ARCHITECTURE.md` →
  "Theme & style" → "The family palette").

**Release 1, step 2: Layout engine and windowing**

- Pure layout functions, tested: placement, collision, compaction, minimize/restore, and
  deriving the responsive stack.
- Drag and resize with edge/corner handles, a taskbar, and fullscreen.
- WCAG 2.2 AA pieces: keyboard move and resize, Move/Size ⋯ submenus (2.5.7), live-region
  announcements, focus management for fullscreen and the taskbar, and
  `prefers-reduced-motion`.

**Release 1, step 3: Metadata enablers** (sjvair.com + sdk-js, in parallel with steps 1–2)

Items marked ✅ were built in sjvair.com #293 (merged into `develop` 2026-10-22; not yet on
`main`) and sdk-js #32 (merged into `release/4.8.0` 2026-10-25, published as 4.8.0-beta.1).
@sjvair/sdk's next stable release is **5.0.0, not 4.8.0** (the user, 2026-11-04: sdk-js #40 changes existing call signatures, and monitor-map's `^4.7.0` and mobile's `^4.6.0` must not pick that up by accident). Until sjvair.com `develop` reaches production it ships **betas only** (`5.0.0-beta.N`, each with the user's yes, like the 4.8.0 betas); 5.0.0 final follows the deploy (`DEFERRED.md` deploy entry), with explicit approval. sdk-js work now targets `release/5.0.0` (created at `release/4.8.0`'s tip, 4c85c16; `release/4.8.0` was deleted 2026-11-05, with the user's yes), and sdk-js #41 adds its `CHANGELOG.md`.

**Second batch status (2026-11-03):** split into specs, scales first. **Spec 1 is built**
(scale metas, tiers, region hierarchy, stage/processor labels, display hints, forecast and
CalHeatScore APIs and wrappers, and the `regions/geojson/` wrapper moved in for `map-sdk`):
✅ below. Merged: sjvair.com [#300](https://github.com/SJVAir/sjvair.com/pull/300) into `develop`
(not yet on `main` or production) and sdk-js [#37](https://github.com/SJVAir/sdk-js/pull/37) into `release/4.8.0`, published as
**@sjvair/sdk 4.8.0-beta.4** (2026-11-03, with the user's yes). The dashboard bumps its pin with step 4.
Spec at sjvair.com `docs/superpowers/specs/2026-11-03-metadata-scales-design.md`; what it
built is in `ARCHITECTURE.md` → "Metadata as source of truth". Deferrals are in `DEFERRED.md`
(burn-status value, production deploy step, region count caching). **Spec 2 (2026-11-04) is merged:** sjvair.com
[#301](https://github.com/SJVAir/sjvair.com/pull/301) into `develop` and sdk-js
[#38](https://github.com/SJVAir/sdk-js/pull/38) into `release/4.8.0` (both 2026-11-04, with the
user's yes); not yet in production. Both are in **@sjvair/sdk 4.8.0-beta.5** (published 2026-11-04 with the
user's yes); step 4 can pin it. Spec at sjvair.com
`docs/superpowers/specs/2026-11-03-summary-cache-and-place-lookup-design.md`. **Spec 3 (location
search) is merged** (2026-11-04, with the user's yes): sjvair.com #302 into `develop` and sdk-js
#39 into `release/4.8.0`, not yet in production; published as **@sjvair/sdk 4.8.0-beta.6**
(2026-11-04, with the user's yes). It needs a server with #302 (`getRegionsMeta` requires
`location_types`), which local `develop` now has. sdk-js `CLAUDE.md` now says the SDK keeps no
fallbacks for older server responses (the user, 2026-11-04), and #39 removed the 4.8.0-beta ones. **Spec 4 (SDK quick
batch) is merged** (2026-11-04, with the user's yes; every commit verified): sjvair.com
[#303](https://github.com/SJVAir/sjvair.com/pull/303) into `develop` (HMS lists honor
`date__gte`/`date__lte` without `date` and order same-day rows by id; CES `?within_mode=`;
`regions/meta/` `buffers`) and sdk-js [#40](https://github.com/SJVAir/sdk-js/pull/40) and
[#41](https://github.com/SJVAir/sdk-js/pull/41) into `release/5.0.0` (212 SDK tests green
against the local server). Published as **@sjvair/sdk `5.0.0-beta.1`** (2026-11-04, with the user's yes; tag `v5.0.0-beta.1`, commit af43564 on `release/5.0.0`; JSR `latest` stays 4.7.0). Step 4 (pins `4.8.0-beta.6`) and map-sdk (pins `4.8.0-beta.4`) move to it; map-sdk can then drop its own 100-code chunking and its direct HMS `paginatedApiCall`. Spec
and plan at sdk-js `docs/superpowers/specs/2026-11-04-sdk-quick-batch-design.md` and
`docs/superpowers/plans/2026-11-04-sdk-quick-batch.md` (moved from sjvair.com by sdk-js [#42](https://github.com/SJVAir/sdk-js/pull/42), merged). Spec 4 is complete.
Later specs: the cleanup. **Pesticide
metadata and widget endpoints** are their own later spec (`DEFERRED.md` → "Widgets";
research in `docs/reference/pesticides-explorer-research.md`).

- ✅ Available-pollutants list (PM2.5 + O3 initially), which the new code reads instead of
  hardcoding pollutants.
- ✅ Regions and locations by official code: detail and lookup endpoints accept `type` +
  `external_id` (regions) and `source` + `external_id` (locations) and return them;
  assign codes to the 3 `custom` forecast zones; sdk-js wrappers accept the pair. Handle the two unstable codes: child-care
  sites keyed by a license number that can change, and CDPs that incorporate into cities
  (`ARCHITECTURE.md` → "Stable ids and retirement"). (Checked
  2026-10-14: the region API returns `id` (sqid), name, slug, type, and boundary, but not
  `external_id`.)
- ✅ Stable ids and retirement: a never-reuse rule for ids, `retired` (date, optional
  replacement) on catalog entries and entry types, and lookups that distinguish "retired"
  from "never existed" (`ARCHITECTURE.md` → "Stable ids and retirement").
- ✅ The `meta/datasets/` catalog (schema per `ARCHITECTURE.md` → "Metadata as source of
  truth" → "What a dataset is") and the coverage endpoint.
- ✅ (spec 1, merged; in 4.8.0-beta.4) Per-domain scale metas (hms, calheatscore with per-score guidance,
  forecasts, AQI), a shared `tier` (0–4; CalHeatScore's scale, heat mapped one to one) on
  every level of every scale (AQ levels: Good 0 … Unhealthy 3, Very Unhealthy and Hazardous
  4), region hierarchy (`count`, `parents`, `within_mode=overlaps`), choice lists (stage and
  processor labels), and display hints.
- ✅ (spec 2, sjvair.com #301, merged into `develop`) HTTP cache headers (Cache-Control/ETag) on
  the summary endpoints: **required**, since the browser's HTTP cache is the dashboard's
  persistent data cache (long on completed periods, short on the current one). Built as
  `private, max-age=86400` once settled, `max-age=60` otherwise, with ETag/304 (see
  `ARCHITECTURE.md` → "Data resolution & live refresh").
- ✅ (spec 2, sjvair.com #301, merged into `develop`) Weather stations are listable:
  `MONITOR_OPT_IN_TYPES` (`cimis` → `weather`), `monitors/?dataset=weather`, the catalog's
  `places_url`, and sdk-js `getMonitorsList({ dataset })` (sdk-js #38, merged into `release/4.8.0`).
- ✅ (spec 2, sjvair.com #301, merged into `develop`) Summary rollups moved to Pacific time
  (they ran on UTC, so each landed a period late and seasons covered the wrong months). Needs
  a catch-up run after deploy (see the PR's deploy notes).
- ✅ (summaries follow-up, sjvair.com [#305](https://github.com/SJVAir/sjvair.com/pull/305),
  merged into `develop` 2026-11-04; production repair at the deploy) Findings 2 and 3 of the 2026-11-03 rollup report:
  - Period starts are stamped at Pacific midnight, through one period module.
  - The hourly region job no longer skips hours.
  - New: `repair_summaries` (scoped, dry run) and the daily `check_summary_integrity`.
  - The production repair finished on 2026-12-12.
  - Spec, plan and report are in sjvair.com `docs/superpowers/`.
- ✅ (spec 3, merged: sjvair.com [#302](https://github.com/SJVAir/sjvair.com/pull/302)
  into `develop`, sdk-js [#39](https://github.com/SJVAir/sdk-js/pull/39) into `release/4.8.0`;
  in 4.8.0-beta.6) Location (schools, child care) name search: `regions/locations/search/?q=`
  (typo-tolerant, a town can be typed, ≤10 rows stretched to 15 on a name tie, `more`),
  region names on location rows, `location_types` labels in `regions/meta/`, and sdk-js
  `searchLocations` and `getPesticideLocations`. What it does is in `ARCHITECTURE.md` →
  "Schools and child care are places". The production `import_schools` check stays the
  user's call (production checks are out of scope). Spec at sjvair.com
  `docs/superpowers/specs/2026-11-04-location-search-design.md`.
- ✅ (spec 2, sjvair.com #301 and sdk-js #38, merged) Extend
  `regions/places/lookup/` to accept coordinates (rounded, **in a POST body**; scrub
  `lat`/`lon` from Sentry, Scout, and logs) or `?monitor=` (plus `type=`),
  returning a list of containing regions (filtered by `type`) with the `within=` geometry
  rules; the name mode is unchanged; `lookupRegionPlace` in sdk-js updated.
- **First sdk-js change:** done; released 2026-10-21 as @sjvair/sdk 4.7.0. See `ARCHITECTURE.md` → "SDK request options".
- ✅ (spec 1, merged; in 4.8.0-beta.4) sdk-js wrappers for `forecasts/` and `calheatscore/` (including
  `place/`), `getHMSMeta`, and `regions/geojson/`. ✅ The rest is **spec 4 (SDK quick batch),
  merged** (sjvair.com #303 into `develop`, sdk-js #40 into `release/5.0.0`; in
  @sjvair/sdk 5.0.0-beta.1): `getHMSSmoke`/`getHMSFire` by `date`
  or `start`/`end` range (with a server fix: ranges were ignored without `date`), plus
  `region_id` and `density`; `getRegionsGeoJSON`, `getRegionsByCode` and `getLocationsByCode`
  batch lists over 100 codes; a `calenviroscreen/` module (region list with `within_mode`, and
  tract detail); `getRegionDetails` `buffer` with the choices in `regions/meta/` `buffers`; and
  the `api-urls.md` fixes. Breaking for 4.7.0 callers: `getHMSSmoke`, `getHMSFire` and
  `getRegionDetails` take a query before `options` (the user, 2026-11-04).
- ✅ **Data Portal layers** (sjvair.com + sdk-js, session sjvair-com-21; asked for by step 4 spec 3;
  specs and plans in sjvair.com `docs/superpowers/specs|plans/2026-11-05-*`). **Done
  (2026-11-05)**: all merged into sjvair.com `develop` (#310 pesticides/place, #311
  monitors/weather/place, #312 hms/smoke/place, #313 CIMIS weather summaries) and sdk-js
  `release/5.0.0` (#51–#54), **published in @sjvair/sdk 5.0.0-beta.5** (the user's yes). Local
  data run done: all 23 CIMIS stations re-stamped (start-of-hour PST) and their summaries
  rebuilt, checked against the raw readings. Production steps (re-stamp, then rebuild, per
  station) were done on 2026-12-12. Open: sdk-js #55 drops two temporary live-test
  skips (test-only).
- **Remaining SDK work, in the order sdk-js-6a suggested** (handoff, 2026-11-04; each needs a new
  sdk-js session, and every beta the user's yes):
  1. Pin bumps to `5.0.0-beta.1`: step 4 (spec 2's first commit) and map-sdk (its next session).
  2. ✅ The exact-entry-bounds spec (5.0.0, breaking): **merged (sdk-js #44) and published as
     `5.0.0-beta.2`** (2026-11-04, commit 7dede63, tag `v5.0.0-beta.2`). Bounds are sent as given by
     default; `wholeDays: true` rounds to whole Pacific days; `exact` is removed with no runtime
     check (the user's decision). Caller audit (in the spec): the dashboard drops `exact: true`
     (`air-quality-fetch.ts`) and the test's `{ exact }` when step 4 pins beta.2; monitor-map needs
     no code change (just the 5.0 bump); mobile and map-sdk don't call these functions.
  3. Moving `@sjvair/sdk/documents` out of the public SDK, before 5.0.0 final and go-live:
     decided 2026-11-11, into the dashboard repo (PR #51; sdk-js removes it after that merges).
  4. Pesticide metadata and widget endpoints (`DEFERRED.md` → "Widgets").
  5. `calenviroscreen/meta/` (server endpoint plus wrapper), before Release 3 starter #7.
  6. sdk-js's 4 small follow-ups (its `DEFERRED.md` "Small follow-ups"), any time.
  7. ✅ `release/4.8.0` deleted (the user's yes, 2026-11-05; fully contained in `release/5.0.0`, tip tagged `v4.8.0-beta.6`).
  8. **Removing `levels` from the SDK** (the user, 2026-11-04; the server side is the
     hardcoded-value cleanup, spec 5): the `monitors/meta/` schema's `levels` field, the `levels`
     getter, `asIter.levels`, and the fixtures in `lib/monitors`. For 5.0, in a beta that pairs
     with spec 5's server change. **Status (2026-11-04): ✅ merged into `release/5.0.0` (1d0a7ab), with the
     user's yes; not in a published beta yet.** SJVAir/sdk-js#45 (spec and plan in sdk-js
     `docs/superpowers/specs|plans/2026-11-04-remove-levels*`) also adds `school_guidelines`
     (`EntriesMeta.school_guidelines`, `SchoolGuidelines` / `SchoolActivity` types) and the
     forecast `color` / `aqi_category` docs. SJVAir/sdk-js#46, stacked on it, is the SDK side of
     sjvair.com #307/#308: `label_plural` on region types, `searchRegionPlaces` returning
     `RegionPlaceMatch[]` (no geometry, one `county`), and `getMonitorsList({ region })` (spec and
     plan in `docs/superpowers/specs|plans/2026-11-04-place-picker*`). Live tests pass against
     `develop`. **Next: 5.0.0-beta.3**, cut from `release/5.0.0` only with the user's yes.
     Background notes:
     - **SDK scope, beyond the four parts above (the user, 2026-11-04: remove them if nothing
       else uses them):** `SJVAirEntryLevel` and `sjvairEntryLevelMetaSchema` are used only by `levels`,
       and `EntriesMeta.asIter` holds only `levels`, so all three go too (no fallbacks).
       The `mod.ts` module example (`asIter.levels.find(...)` for subscriptions) and the
       `lib/account/air-alerts.ts` comment that points to "the levels" need rewriting to use
       `scale`.
     - **sjvair-com-c9's answers (2026-11-04):** the `levels` key is removed from each
       `entries.<type>` (not set to null). The same server PR adds a school activity guidelines
       block to `monitors/meta/` (recess / PE / athletics / events, plain text per level, keyed
       by scale level key, with a source credit; PM2.5-only so far, and its name and shape are
       being settled by data-dashboard-0d and c9). The SDK must add it in the same beta, and step
       4 wants a typed accessor next to `scale`. Spec 5 also changes the forecast API: `color`
       becomes the AQI scale's discrete color (was a blended gradient), `aqi_category` its
       label (was "Out of Range" above 500), and an `aqi_level` key may be added (open); sdk-js's
       forecast schema is the only reader, so check those fields' types and docs in the same
       beta.
     - **Level names:** subscription and alert `level` values equal the scale level keys (one
       list: good, moderate, unhealthy_sensitive, unhealthy, very_unhealthy, hazardous,
       very_hazardous), but not every key is in every pollutant's scale: O3 has no `moderate`,
       PM2.5 and SO2 have no `very_hazardous`, SO2 has no `hazardous`. Alert levels always
       resolve; a subscription's level is validated only against the full list, so a lookup in
       one pollutant's scale needs a not-found path.
     - **Caller audit (read-only, 2026-11-04):** monitor-map uses `asIter.levels` and
       `SJVAirEntryLevel` widely (tooltips, cluster tooltip and renderer, icon manager,
       legend, chart colors, detail panel, subscription manager, `monitors.svelte.ts`) and must
       migrate to `entryType(...).scale`. Mobile uses them in `MonitorSubscription.svelte`,
       `Subscriptions.svelte`, `Alerts.svelte` and `alert-level.ts`, and must migrate the same way.
       map-sdk's legacy fallback in `src/lib/data/metadata.ts` (~129–131, `scaleFromLegacyLevels`
       from `entry.levels`) **won't type-check** once the SDK types drop `levels`, so map-sdk
       must delete it when it pins that beta. The dashboard's e2e fixture
       `e2e/fixtures/api/2.0/monitors/meta.json` (on `step-4-spec-1`) still has `levels`.

  Testing notes: the local DB has no CalEnviroScreen rows (the CES live tests skip), and two
  sessions running sjvair.com's pytest at once drop each other's `test_sjvair` database; give
  each run its own by overriding `DATABASE_URL`'s database name.

- ✅ **Region display names** (asked for by step 4 spec 2; the user's decisions, 2026-11-05):
  `regions/meta/` types carry `name_template`: `"ZIP {name}"`, `"Census Tract {name}"`,
  `"{name} Urban Area"`, `"{name} AB 617 Community"`, `null` for every other type (cities, CDPs
  and the rest show their plain name). The SDK adds the field and
  `regionDisplayName(region, meta)`; region rows don't change. The Census Bureau's short tract
  name is deferred (`DEFERRED.md` → "Map & selection"). **Status (2026-11-05): ✅ merged with the user's yes, sjvair.com
  [#309](https://github.com/SJVAir/sjvair.com/pull/309) into `develop` (0a603d90) and sdk-js
  [#50](https://github.com/SJVAir/sdk-js/pull/50) into `release/5.0.0` (a617499); published as **`@sjvair/sdk 5.0.0-beta.4`** (2026-11-05, the user's yes;
  7508f41, tag `v5.0.0-beta.4`, also ships #48); not in production yet. Step 4
  (data-dashboard-13) pins it. Specs and plan in sjvair.com and sdk-js
  `docs/superpowers/specs|plans/2026-11-05-region-name-templates*`.

- ✅ Clean up hardcoded values in sjvair.com once the metadata exists. The map cleanup folds
  into `map-sdk` and the monitor-map rebuild; this repo's v1 values go away with the v1 code.
  **Spec 5: [#306](https://github.com/SJVAir/sjvair.com/pull/306) merged into `develop`
  (536cb1ef, 2026-11-04, the user's yes), not in production.** It removes `monitors/meta/`'s `levels` dict, adds
  `school_guidelines` (pm25 only), builds `/guidelines/` and the account level tags from the
  level sets, and takes forecast `color`/`aqi_category` from the AQI scale (discrete color;
  above 500 reads Hazardous). `meta/datasets/` output is unchanged. Spec and plan in sjvair.com
  `docs/superpowers/specs|plans/2026-11-04-hardcoded-values-cleanup*`.
- ✅ Place-picker server additions, merged into `develop` 2026-11-04 (the user's yes), not in
  production: [#307](https://github.com/SJVAir/sjvair.com/pull/307) (fdc5ab60) adds
  `label_plural` to every `regions/meta/` type (Title Case, the user's choice);
  [#308](https://github.com/SJVAir/sjvair.com/pull/308) (95daa0bc) drops geometry from
  `regions/places/search/` rows (bbox kept) and adds one `county` per row, and adds
  repeatable `monitors/?region=<sqid>`. Listing every county on multi-county rows is in
  `DEFERRED.md` → "Every county on multi-county place search rows".
- ✅ Production regions verified 2026-11-04 on the public API: 201 `school_district` regions
  and the 3 `custom` forecast-zone regions.

**Release 1, step 4: the Data Portal and non-map widgets** (first "Widget Creation and non-map
widgets", then "Get data and non-map widgets")

**Split into six specs (agreed with the user 2026-11-04)**, each its own spec → plan → stacked PR
into the `step-4` branch (from `main`). ✅ **Step 4 is done:** every spec merged into `step-4`, and
`step-4` merged into `main` 2026-11-10 ([#50](https://github.com/SJVAir/data-dashboard/pull/50), d6d441d, with the user's yes):

1. **Widget groundwork, Chart, and Data table** — **merged into `step-4` 2026-11-04**
   ([#36](https://github.com/SJVAir/data-dashboard/pull/36), with the user's yes): spec
   `docs/superpowers/specs/2026-11-04-step-4-spec-1-groundwork-chart-table-design.md`, plan
   `docs/superpowers/plans/2026-11-04-step-4-spec-1-groundwork-chart-table.md`. Built: the Chart
   and Data table widgets (default 3×6, min 3×4), "Download data (CSV)" on every data widget,
   shared widget states, lazily loaded widget types with an Add widget menu (until the Data
   Explorer), a `setWidgetData` change, the new resolution rule in Pacific calendar days, whole
   calendar-month requests (past months cache for a day), the worst hourly average, the backfill
   fix, and the initial bundle trimmed to 195.9 KB (from 213.9 KB). SDK pinned exactly to
   4.8.0-beta.6. Stack check (Fresno County, after a scoped rebuild of 2026-10-01 → 11-04):
   cache headers right, the chart spans the whole range with gaps where local data is missing.
   Its `ARCHITECTURE.md` and `DEFERRED.md` changes are on `step-4` and reach `main` when
   `step-4` merges.
2. The **shared place picker** — **merged into `step-4` 2026-11-05**
   ([#38](https://github.com/SJVAir/data-dashboard/pull/38), with the user's yes): spec
   `docs/superpowers/specs/2026-11-04-step-4-spec-2-place-picker-design.md`, plan
   `docs/superpowers/plans/2026-11-04-step-4-spec-2-place-picker.md`. Built: SDK pinned exactly
   to `5.0.0-beta.3` (`exact` dropped; the user approved the beta.3 pin 2026-11-05);
   `origin/main` merged into `step-4` (#37); the lazily loaded picker (search across schools,
   places and monitors; browse by type with county narrowing and "Inside ›"; recent places;
   "Use my location" through a new `geolocation` platform capability; single and multiple
   modes with greyed-out reasons); "Change place", "Choose a place", and "Choose another" on
   Chart and Data table; points and schools showing their ZIP → city → county region with data,
   labeled; "no longer available" for unlisted monitors and gone schools; and location privacy
   (copy links and exports swap points for their region, copies from shares always swap, a
   guarded live-link prompt, "Use my location" on a live-shared dashboard saves the region;
   after review, a guard on every edit so an exact point never reaches a live link by any
   path, and with exactly one place picked, of any kind, a school or "your location" replaces
   it). E2E: `e2e/place-picker.spec.ts`. Stack check against `develop`: "fre" and "roo" searches,
   ZIP Codes in Tulare County, Roosevelt High's chart (ZIP 93702), and a scripted position
   (ZIP 93721). The user approved its new share and picker wording 2026-11-05. Its deferrals are in `DEFERRED.md`. After
   the merge, `prompt-map-widget.txt` (untracked) was refreshed for the Map widget session.
3. **The Data Portal** (built as Get data, formerly the Data Explorer and Widget Creation;
   renamed by the user 2026-11-05, then the Data Portal 2026-11-19) — **merged into `step-4` 2026-11-06 ([#40](https://github.com/SJVAir/data-dashboard/pull/40))**: spec
   `docs/superpowers/specs/2026-11-05-step-4-spec-3-get-data-design.md`, plan
   `docs/superpowers/plans/2026-11-05-step-4-spec-3-get-data.md`. Built: SDK pinned exactly to
   `5.0.0-beta.4`, with region display names ("ZIP 93702"); the "Data" nav link and the routes
   `/data`, `/dashboards/:id/widgets/new` and `/dashboards/:id/widgets/:widgetId/edit` (the error
   reports' route list now checked against the router); the lazily loaded view (When: one
   grouped preset list over the three saved methods; Where: the shared picker in multiple
   mode; What: catalog-driven dataset sections, offered by adapter and the types' explicit
   `accepts.datasets`; More options → Detail; a live preview with Show as and Dashboard size);
   the forecasts adapter, with burn status and AQI forecast as overlays (labeled day bands on
   the Chart, columns in the Data table, "Overlay for" when places' zones differ); CSV from any
   data config, with overlay rows and `level_key`/`level_label`; the draft kept in this
   browser; "Add widget" on data types opens the Data Portal; **Add to dashboard** (target menu, the
   starter's copy, highlight, one undo step); and **Edit data** (now "Open in Data Portal") with Save changes (one undo
   step) and "Discard changes?". Initial bundle 199.6 KB of the 200 KB soft budget. E2E:
   `e2e/get-data.spec.ts`. Stack check against `develop` (local forecasts start 2026-10-20, so
   October 2026, not January): Fresno County PM2.5 with burn status, ZIP 93702 reads "ZIP
   93702", and the CSV has the overlay rows. Its deferrals are in `DEFERRED.md`.
   3b. **Data Portal layers** (added by the user 2026-11-05) ✅ built 2026-11-07, merged into `step-4`
   2026-11-08 ([#43](https://github.com/SJVAir/data-dashboard/pull/43), 8641480): `@sjvair/sdk` `5.0.0-beta.6`, and the layers for weather (nearest CIMIS station, with
   a station choice), smoke per day, and monthly and yearly pesticide use (per-layer filters);
   number layers in strips under the chart and on their own; "Show values" with a "?"; the CSV's
   `source_id`, `source_name`, `filters` and `aggregate`. E2E in `e2e/get-data.spec.ts`; initial bundle
   199.7 KB of the 200 KB soft budget. Its deferrals are in `DEFERRED.md`. Before merge (2026-11-08)
   the user approved the new strings after a copy review (smoke help, "Filters", "no recent data",
   message keys renamed to match their text), accepted plan decision 3 (weather has no "Every
   measurement") and the build's calls, and a pesticide search overlap bug was fixed.
4. The "now" widgets (Current conditions, Forecast strip, "Can we go outside?") and thresholds. **Merged into `step-4`
   2026-11-08 (#45, a22e994)**, built on `step-4-spec-4` with the server's alert value through
   `@sjvair/sdk` 5.0.0-beta.7; the user approved its 62 new strings. Spec `docs/superpowers/specs/2026-11-08-step-4-spec-4-now-widgets-design.md`, plan
   `docs/superpowers/plans/2026-11-08-step-4-spec-4-now-widgets.md`. Built: the three "now"
   widgets (Forecast strip with an Air Alert banner, "Can we go outside?" with today's heat),
   the alert-level choice in the Data Portal, Chart threshold lines, toasts and a taskbar mark for the
   two live tiles, a per-browser per-dashboard Notifications switch in the dashboard menu, and
   the `notifications` platform capability. The initial bundle is 202.1 KB, over the 200 KB soft
   budget; the user accepted it for now (`DEFERRED.md`). Its deferrals are in `DEFERRED.md`.
5. Calendars (day-colored, contribution). (The hour × weekday heatmap was dropped 2026-11-09.)
   ✅ **Merged into `step-4` 2026-11-09 (#47, bfc0083):** both calendars with Data Portal
   support, selection, "Open these days in a chart", CSV, E2E and axe checks. On SDK
   `5.0.0-beta.8`: days are colored by the server's `daily_statistic`, with today and an
   unsettled yesterday from the open-day rows. Spec
   `docs/superpowers/specs/2026-11-09-step-4-spec-5-calendars-design.md`.
6. Notes and the starter dashboard. ✅ **Merged into `step-4` 2026-11-10 (#49, 7a28f53).** The Notes widget (Lexical editor in a dialog, `marked` viewer
   drawn as a closed block model, saved in the widget's `options`), the real starter (welcome
   Note, the three "now" widgets, a 30-day chart, the month calendar) resolved with the chosen
   place, the "Change place" bar on starter copies with "Also change the other widgets",
   sharing the starter copying it first, and "Duplicate for another place…". The user raised
   the initial-bundle soft budget to 250 KB (2026-11-10). Spec
   `docs/superpowers/specs/2026-11-10-step-4-spec-6-notes-and-starter-design.md`. Its
   deferrals are in `DEFERRED.md`.

The checklist below is the whole step's scope.

- **Widget types default to about 3 of 12 columns wide**, so a laptop shows about four across
  (the design pass's density). Placeholder already does.
- Each widget type declares its allowed date methods and span (`dateMethods`, `span`);
  the Data Portal hides what doesn't apply.
- **Retired or missing references** in every widget type: the "stopped reporting" note,
  "Switch to the replacement", and the "no longer available" card with "Choose another" /
  "Remove" (`ARCHITECTURE.md` → "Stable ids and retirement").
- Heat for areas larger than a ZIP = the highest ZIP score, labeled; forecasts for
  non-zone areas = the containing zone (or the center's zone, labeled).
- The **starter dashboard** (first-visit default): a built-in document defaulting to
  **Fresno County**, a "Showing … · Change place" bar (the shared picker plus opt-in
  location) that re-targets all its widgets, and a personal copy on first edit. It lives at `/workspace/`; "Change place" is a preference (no
  copy); a real edit makes a copy and replaces the URL with `/workspace/dashboards/:id`; sharing
  copies first. It has non-map widgets, including a
  calendar; the Map widget joins in step 6. (Built on `step-4-spec-6`, 2026-11-10; the
  bar also stays on copies, with "Also change the other widgets" and "Duplicate for another
  place…".)
- The Data Portal (formerly Get data, the Data Explorer and the Widget Creation view; including the advanced resolution override): dates above catalog-driven dataset sections (the v1
  tabs become accordions), multiple layers per widget (≤ 1 pollutant), the shared place
  picker (plus a pollutant control) for "now" widgets, and a live preview.
- The "Duplicate widget" action (used to put several widgets on the same place).
- Location privacy: send rounded points to lookups; shares, copies, and exports default to
  the region, with a per-share "Share my exact location instead" option and warning.
- Point places: resolve air quality to the smallest containing region with data (ZIP →
  city → county) at render time, label the source, and freeze to that region on staging.
- The **shared place picker**: monitors, regions (any hierarchy type), schools and
  child-care sites (`location`), or points
  (`PlaceRef`); search,
  hierarchy browsing, single or multiple selection; built on step 3's region-hierarchy
  metadata and `v1-lessons.md`. It's reused by the Map widget and Release 2 alert rules.
- The `WidgetType` registry (including `analyzable` and an optional pinned `resolution`:
  calendars `day`); layers and `QueryDescriptor` carry `resolution`
  (pin → override → ladder) and `WidgetDataConfig`; "now" widgets
  stage a 3-day trailing window for analysis (Forecast strip only where past forecasts
  exist), and Notes offers no analysis actions (`ARCHITECTURE.md` → "Widget-type
  contract").
- Widgets:
  - Chart
  - Calendar (day-colored)
  - Calendar (contribution)
  - Current conditions
  - Data table
  - Notes (safe Markdown: raw HTML off, link allowlist, links open in a new tab with
    `rel="ugc nofollow noopener"`)
  - ~~Hour × weekday heatmap~~ (dropped 2026-11-09, step 4 spec 5; see `DEFERRED.md` → "Dropped")
  - Forecast strip
  - "Can we go outside?"
- Client-side self-monitoring thresholds. These need no server work and ship with the
  widgets.

**Release 1, step 5: `map-sdk` and the Map widget**

- Create the `@sjvair/map-sdk` repo (MIT license from the start). Its spec and plan (pre-1.0; 1.0 is cut once the Map
  widget and the monitor-map rebuild validate it) cover the instance-scoped core,
  plugin interface, `MapView`, app-level data stores (`createMonitorsStore()`), and optional
  `metadata` / `messages` / `format` providers with built-in defaults.
  - **Milestone 1 spec approved by the user 2026-11-03:** map-sdk
    `docs/superpowers/specs/2026-11-03-map-sdk-design.md` (repo `SJVAir/map-sdk`). Milestone 1 is what the dashboard needs: general points and shapes
    plugins plus presets for monitors, region fill, HMS smoke, HMS fire, CalHeatScore ZIPs,
    and forecast zones; per-plugin, host-owned multi-select; a keyboard feature list; legends,
    tooltips, and controls on the dashboard's theme tokens; `createMonitorsStore()` (built
    last); and a demo page against the local stack. Published to **npm** as `0.x`.
  - **✅ Milestone 1 built and merged 2026-11-04** ([map-sdk #1](https://github.com/SJVAir/map-sdk/pull/1)),
    from the plan `docs/superpowers/plans/2026-11-03-map-sdk-milestone-1.md`. All six presets
    run on real server data on the demo page (light and dark), against `@sjvair/sdk`
    4.8.0-beta.4. CI is green: 487 unit, client, and browser tests, and e2e on Chromium,
    Firefox, and WebKit. Deferrals from the build are in `DEFERRED.md` →
    "Map plugins" and in map-sdk's `DEFERRED.md`.
  - **Not published yet.** The first `0.1.0` prerelease needs the npm trusted publisher set up
    for `@sjvair/map-sdk` (repository `SJVAir/map-sdk`, workflow `release.yml`), then the
    user's yes for that release.
  - **✅ On @sjvair/sdk `5.0.0-beta.2`** (merged 2026-11-04,
    [map-sdk #2](https://github.com/SJVAir/map-sdk/pull/2)): pinned exactly for development,
    peer range `^5.0.0-beta.2` (the user's call: it takes every later 5.0.0 beta). The demo
    asks for HMS by date through `getHMSSmoke`/`getHMSFire` and leaves region-code batching to
    `getRegionsGeoJSON`. No library API change. The legacy `levels` fallback in
    `src/lib/data/metadata.ts` goes when map-sdk pins the SDK beta that drops `levels`.
  - **Next:** the dashboard's Map widget on map-sdk (below), once step 4 is far enough along.
  - **Milestone 2 spec approved by the user 2026-11-04:** map-sdk `docs/superpowers/specs/2026-11-04-map-sdk-milestone-2-design.md`
    ([map-sdk #3](https://github.com/SJVAir/map-sdk/pull/3), the plan follows in the same PR).
    What map-sdk adds so monitor-map 5.0 looks and works like today's map: camera moves, a
    ready signal, globe, control and credit options, collocation sites, live stores for
    collocation and HMS, the smoke, fire and legend look options, and removing the legacy
    `levels` fallback before go-live. Wind and EV chargers stay in monitor-map.
  - **✅ Milestone 2 merged 2026-11-04:** [map-sdk #4](https://github.com/SJVAir/map-sdk/pull/4)
    (no release cut). All 23 spec items, plus
    the legacy `levels` fallback removed on `@sjvair/sdk` 5.0.0-beta.3 (dev pin; peer range
    stays `^5.0.0-beta.2`). The demo's "Live map" section is today's monitor-map setup on
    map-sdk. The user judged it side by side with sjvair.com and chose today's look, on every
    map, for the monitor and cluster tooltips, whole-number readings (cut off as today), blocks
    legends as one labeled bar and the monitors legend titled by pollutant; collocation sites
    have no legend section and fire is one plugin that switches to hotspots at zoom 10. Default
    changes the Map widget will see: monitor colors, engine credits, those tooltip and legend
    changes, the pointer cursor, smoke outlines in the plume color. Review leftovers are in
    map-sdk's `DEFERRED.md` → "Milestone 2 review leftovers".
  - **✅ List button options for monitor-map merged 2026-11-05:**
    [map-sdk #5](https://github.com/SJVAir/map-sdk/pull/5) (f0e9b10). `MapView` `featureList?: boolean | { position?: "top-left" | "top-right" |
"bottom-left" | "bottom-right"; reveal?: "always" | "focus" }`, defaults unchanged;
    monitor-map uses `{ position: "top-right", reveal: "focus" }` with `controls="engine"`. Edge
    cases left are in map-sdk's `DEFERRED.md` → "List button options leftovers".
  - **✅ Parity fixes merged 2026-11-06:** [map-sdk #7](https://github.com/SJVAir/map-sdk/pull/7)
    (4dd7ec6). No fire gap on the globe around zoom 10 (`zoomRange` switches on the camera zoom),
    and collocation tooltips win under monitor cluster bubbles (clicks still blocked). The third
    report (plugin effects stopping when added from a host `$effect`) is in `DEFERRED.md`.
  - **✅ Frameless `Legend` and list detail merged 2026-11-06:**
    [map-sdk #8](https://github.com/SJVAir/map-sdk/pull/8) (7676f00). `Legend` `framed?: boolean`
    (default `true`); `FeatureListItem.detail?: string` shown in place of "No level" in the list,
    its accessible name and map-sdk's tooltip (a level always wins); `pointsPlugin`
    `detail(props)`.
  - **✅ `0.1.0-beta.2` published 2026-11-07** through `release.yml` and npm trusted publishing,
    with provenance (`next`). It took three fixes first: `release.yml` e2e under Xvfb
    ([map-sdk #10](https://github.com/SJVAir/map-sdk/pull/10)); the release reuses `ci.yml`'s checks
    ([#11](https://github.com/SJVAir/map-sdk/pull/11)); and CI runs in Playwright's Docker image
    and once per change ([#12](https://github.com/SJVAir/map-sdk/pull/12)). The repository was also
    made public (the user), since npm provenance needs a public source repo.
  - **✅ Plugin-effect fix merged 2026-11-07**
    ([map-sdk #13](https://github.com/SJVAir/map-sdk/pull/13), b1ca49b; `DEFERRED.md` →
    "map-sdk: plugin effects added from inside a host `$effect` can stop"). A Svelte bug (5.57.0
    and 5.57.3) stopped `ctx.effect`s created inside a host's effect; plugin setup now runs in a
    microtask, outside the caller's code. Hosts wait with `await tick()`, not `flushSync()`, and
    `ready` waits for queued setups. Proven with monitor-map's repro: Ozone 0 monitor layers on
    beta.2, 18 (= PM2.5) with the fix. ✅ On npm as `0.1.0-beta.3` (`next`) 2026-11-08, through
    `release.yml` (map-sdk #14). monitor-map's workaround (#126) was reverted in monitor-map #128 (on beta.3, merged 2026-11-07).
    Next for map-sdk: the four queued defaults from monitor-map's parity review.
  - **✅ Parity defaults merged 2026-11-08**
    ([map-sdk #15](https://github.com/SJVAir/map-sdk/pull/15), 3f90427). The four
    defaults from monitor-map's parity review: tooltip times in the old map's format (Pacific,
    " PT" off Pacific); the cluster line "N monitors within a X mi² area" from the monitors'
    convex hull (reverses the 2026-11-04 "no area line"); the fire reading box, with fire
    values cut off rather than rounded in the box, list and accessible names; no smoke hover
    tooltip (list focus still pins it). Side by side with sjvair.com, the cluster area matches
    (22.619 mi²). Merged as 3f90427. ✅ On npm as `0.1.0-beta.4` (`next`) 2026-11-08, through
    `release.yml` (version bump #16). Next:
    monitor-map pins it.
  - **✅ In-view shapes merged 2026-11-08**
    ([map-sdk #18](https://github.com/SJVAir/map-sdk/pull/18), 242e90f; spec
    `docs/superpowers/specs/2026-11-08-in-view-shapes-design.md`). Found by monitor-map-72: the
    day's smoke plume covered the view but had no list row ("0 Smoke"), because only its
    off-screen label point was tested. A shape now counts as in view when its geometry overlaps
    the view (bbox pre-check, then the exact test; holes count). Focusing one whose label point
    is off-screen keeps the camera, its focus and hover tooltips pin at a point in view, and a
    list pick's `featureclick` reports that point. New optional API only (`geometry`/`bbox` on
    `FeatureListItem`, `focusedAnchor`, `anchorFor`, `geometryBbox`, `intersectsBounds`).
    Deferred: the antimeridian and three review minors (map-sdk's `DEFERRED.md` → "In-view test and feature list").
    ✅ On npm as `0.1.0-beta.5` (`next`) 2026-11-08, through `release.yml`; the version bump was
    in #18 (the user's call: no separate bump PR).
  - **✅ Category readings said once, merged 2026-11-08**
    ([map-sdk #19](https://github.com/SJVAir/map-sdk/pull/19), ecc6edf). Found by
    monitor-map-72: smoke rows and tooltips read "light Light". When a value is its category
    level's code, the row, tooltip and accessible name show only the level label (the user
    chose "label only"; this also covers burn status and the heat score's 0–4). New message key
    `mapsdk_list_row_level`. ✅ On npm as `0.1.0-beta.6` (`next`) 2026-11-08, through
    `release.yml`, bump in #19. Next: monitor-map pins it (#130).
  - **✅ First publish 2026-11-05:** `@sjvair/map-sdk@0.1.0-beta.1` on npm (`next`; npm also
    points `latest` at it, as the only release), published by hand by the user after the release
    prep PR ([map-sdk #6](https://github.com/SJVAir/map-sdk/pull/6): version, `prepack` build,
    the npm 12 `allow-remote=root` install note). Next: the user sets up the npm trusted
    publisher; later releases go through `release.yml`, each with the user's yes.
- **monitor-map 5.0, rebuilt on `map-sdk`** (session `monitor-map-72`): spec
  `docs/superpowers/specs/2026-11-05-monitor-map-5-design.md` (approved 2026-11-05) and plan
  `docs/superpowers/plans/2026-11-05-monitor-map-5.md`, in the monitor-map repo. **Built and
  merged into `release/5.0.0`** ([monitor-map #126](https://github.com/SJVAir/monitor-map/pull/126),
  2026-11-06); `main` is unchanged until go-live day (sjvair.com builds `main`). ✅ On map-sdk
  `0.1.0-beta.2` (#127) and ✅ `0.1.0-beta.3` with the plugin-effect workaround reverted (#128,
  2026-11-07). The user's parity verdicts are given (2026-11-07). ✅ On map-sdk `0.1.0-beta.4` (#129,
  e77139f, 2026-11-08: the four verdict defaults, checked on the rerun comparison page; spec
  updated). ✅ **`5.0.0-beta.0` on npm `next` 2026-11-08** ([#130](https://github.com/SJVAir/monitor-map/pull/130),
  bfd080c; on map-sdk `0.1.0-beta.6`, which lists plumes covering the view and says their
  density once; [prerelease v5.0.0-beta.0](https://github.com/SJVAir/monitor-map/releases/tag/v5.0.0-beta.0),
  signed provenance; `latest` stays 4.3.0). Next: mobile's migration tries it. **To revisit
  (the user, 2026-11-08):** the comparison page mixes builds (tooltip pairs retaken on beta.4,
  the rest from 2026-11-06); a full rerun on `release/5.0.0` before the user's parity review is
  offered, not yet started. The page stays at the top of the monitor-map checkout until then.
- The mobile migration is a separate later track (see `DEFERRED.md`).
- The Map widget: map feature clicking (method A), synced both ways with the step 4 shared
  place picker (method B). Drawn shapes (C, via a
  `terra-draw` plugin) come later. The specs, each a PR into `step-5` (the user, 2026-11-11; schools
  added 2026-11-17, spec 6 split into 6a and 6b 2026-11-18):
  - **Spec 1, the widget core:** spec
    `docs/superpowers/specs/2026-11-11-step-5-spec-1-map-widget-design.md` (approved by the user
    2026-11-11), plan `docs/superpowers/plans/2026-11-11-step-5-spec-1-map-widget.md`. **Built
    and reviewed 2026-11-11** on `step-5-spec-1`: live PM2.5 (or ozone) monitors, the places
    outlined or highlighted and framed, picker sync, "Change place", exact points framed on their
    region, on screen only, on `@sjvair/map-sdk` `0.1.0-beta.9` with MapTiler telemetry off. Also fixed
    here: the Data Portal's title loop with more than 5 places, and "Clear my data" deletes MapTiler's
    tile cache (the user, 2026-11-11). ✅ **Merged into `step-5` 2026-11-12** (PR [#53](https://github.com/SJVAir/data-dashboard/pull/53), 919ca6d, the user's yes). Its blockers, all cleared:
    - ✅ map-sdk's pinned card on a click or tap (map-sdk `0.1.0-beta.8`, plan Task 17): the
      widget sets `card`, so a tap pins the reading; the tap E2E passes, and a click only pins
      (the monitors take no selection from the map). The MapTiler metrics E2E is added too.
    - ✅ map-sdk's detach bug (found in Task 17; a map scrolled off screen never drew again)
      is fixed in `@sjvair/map-sdk` `0.1.0-beta.9` (plan Task 18); the off-screen-and-back E2E
      runs and passes.
    - ✅ sjvair.com [#330](https://github.com/SJVAir/sjvair.com/pull/330), the CSP mirror, is
      merged into `develop` (5bffb36f), so the local stack's `/workspace/` allows MapTiler.
  - **Spec 2, the Map's data per tile, the saved selection, the card's Select/Remove and
    Shift-click, and the focus area** (the user's split, 2026-11-12), on `@sjvair/map-sdk`
    `0.1.0-beta.11`. **Built 2026-11-12 on `step-5-spec-2-map-data`, PR not yet open** (design:
    `docs/superpowers/specs/2026-11-12-step-5-spec-2-map-data-design.md`).
    **It needs a server and SDK change first (raise it then):** `/api/2.0/pesticides/locations/`
    features carry only the sqid, not `source` and `external_id`, so a map click on a school
    can't become a saved place. Being fixed now (the user, 2026-11-11): sjvair.com #331 adds
    `source` and `external_id`, and `@sjvair/sdk` `5.0.0-beta.9` follows.
  - **Spec 3, the options toolbar** built from the tile's data, plus Settings (marker clusters,
    basemap, basemap variant, Reset), after map-sdk part 5 (the shared toolbar).
  - **Spec 4,** a date range and region fills. **Spec 5,** pesticide use by section and
    township, and spray notices, in two parts: **5a, spray notices, merged 2026-11-16** (#59),
    then **5b, pesticide use, merged 2026-11-17** (#60, bb3e882).
  - **Spec 6 is split in two** (the user, 2026-11-18):
    - **6a, dataset rules:** spec
      `docs/superpowers/specs/2026-11-18-step-5-spec-6a-dataset-rules-design.md`, plan
      `docs/superpowers/plans/2026-11-18-step-5-spec-6a-dataset-rules.md`. **Merged 2026-11-19**
      (#61, 30292e5; built 2026-11-18 to 2026-11-19 on `step-5-spec-6a`): one data resolution per
      widget, the Data Portal's "Data resolution" (renamed from "Show values") with Automatic and
      greyed-out choices, whole-period ranges at Monthly and Yearly, the Map stepping by day,
      month or year with pesticide use following the stop (5b's separate use period gone), one
      figure per pollutant in every widget and CSV, and coarse series from the server's stored
      rows. On `@sjvair/map-sdk` `0.1.0-beta.21` and `@sjvair/sdk` `5.0.0-beta.15` (sjvair.com
      #342, the period daily statistic). The rule is in `ARCHITECTURE.md` → "Datasets line up".
    - **6b, "Show in a chart" / "Show in a table"** from a map's selection. **Merged into
      `step-5` 2026-11-20** (#62, fac9baf; spec
      `docs/superpowers/specs/2026-11-20-step-5-spec-6b-show-in-chart-design.md`): the Map's
      menu items (for viewers too) and a pinned section card's button open the Data Portal on a
      Chart or Table through history state; "choose which places to keep" in the shared place
      picker when a selection is over the limit (the user, 2026-11-11); "Add to" never targets a
      read-only dashboard; `@sjvair/map-sdk` `0.1.0-beta.22` pinned (the legend names the month or
      year figure; no-figure regions give their reason). Bundle 213.7 KB. Comparing two datasets
      is looked at again after spec 7 (the user, 2026-11-20).
  - **Spec 7, schools and child care as a Map data set** (the user, 2026-11-17), after 6b.

**Release 1, parallel track: hosting on sjvair.com** (approved sjvair.com plan first)

**Built 2026-10-26:** sjvair.com #295, merged into `develop` (not yet on `main`), implementing
the Hosting contract in the spec 5a design. Items marked ✅ are done. The S3 upload is exactly
monitor-map's for now: compression, cache headers, ordered passes, failing the release on an
upload error, and the post-deploy check are deferred (`DEFERRED.md`), to be solved together
with monitor-map. What's left is account work: the Heroku config vars listed in #295, the
Sentry settings, and the key restrictions.

- sjvair.com:
  - ✅ an import script that clones and builds this repo's `main` during the Heroku deploy
    (modeled on `scripts/import-monitor-map.sh`; no pinning)
  - ✅ a **dedicated Django template** for `/workspace/*` that embeds the built dashboard the
    way `pages/index.html` embeds the map (`{% static %}` tags, the user in a `json_script`
    block) but does **not** extend `base.html`/`page.html` (so no
    Google Tag Manager/Analytics, Bulma, or site chrome)
  - ✅ `X-Robots-Tag: noindex` on `/workspace/shared/*`, framing protection, and the page
    itself uncached
  - **static files on S3** (deferred except the CSP's static folder, which is ✅; the map's pipeline): upload the dashboard's files
    pre-compressed with `Content-Encoding`, hashed chunks long-lived and immutable, entry
    files and `version.json` as `no-cache`; the general sync excludes the dashboard's
    directory, which uploads in ordered passes (chunks, then assets, then entry files);
    the upload command fails the release on error (today it doesn't); a post-deploy
    header check; add the dashboard's
    own static folder (not the whole host) to the CSP; add the preview's origin to the bucket's cross-origin rule
  - ✅ serve the web app manifest from Django under `/workspace/`
  - ✅ a Django catch-all route for `/workspace/*`, decorated with `ensure_csrf_cookie` and not
    forcing trailing slashes
  - confirm no existing CMS page uses `workspace`
- `VITE_*` keys as Heroku config vars.
- ✅ A CSP on `/workspace/*` from the Django view (`WORKSPACE_CSP_ENFORCE`; `csp-hosts.json`
  mirrored byte for byte): report-only first, then enforced, with the
  host list **kept in sjvair.com beside the view** (matching this repo's reference list)
  (`ARCHITECTURE.md` → "Security baseline").
- Create the dashboard's own Sentry project in the existing org (✅ done 2026-10-26) and set `VITE_SENTRY_DSN`
  as a Heroku config var. In the project's settings turn on "Prevent storing IP addresses"
  and server-side data scrubbing ("Data Scrubber" and "Use Default Scrubbers"), so anything
  the client-side scrubbing misses is still dropped.
- Restrict the MapTiler and NREL keys by domain in each provider's dashboard (sjvair.com,
  plus separate keys or allowed domains for localhost dev and a staging preview).
- ✅ This repo: router `basePath` `/workspace/`, built files under the static path, and
  `setOrigin(location.origin)` when served
  under `/workspace/` (`VITE_PROD_URL` only for Tauri/standalone builds).
- Merging to dashboard `main` needs the user's explicit go-ahead (it ships with the next
  server deploy).

**Release 1, parallel track: email-only accounts** (approved sjvair.com and sdk-js plans
first)

- sjvair.com:
  - make `phone` optional (an account needs a verified phone or email; handle
    `USERNAME_FIELD`)
  - an email verification flow
  - login and registration by email or phone
  - keep the phone flows working for mobile
  - a neutral age confirmation at registration (13+), `full_name` optional for email-only
    accounts, and a privacy policy page on sjvair.com
  - legal confirmation of the account and privacy approach before the plan is final
    (the checklist in `DEFERRED.md` → "Open decisions")
- sdk-js: account-call updates for email verification and email registration.
- Follows shortly after launch: Release 1 launches with phone-only accounts (the user,
  2026-11-23). Fold the server "remember me" change into
  this plan, since both change the login page.

**Release 1, parallel track: server-backed documents** (approved sjvair.com, sdk-js, and
django-resticus plans first)

- **First: the CSRF fix** (`ARCHITECTURE.md` → "CSRF protection"). This covers a
  django-resticus change enforcing CSRF for session-authenticated writes, the sdk-js
  automatic `X-CSRFToken` header (sdk-js 4.7.0), and upgrading monitor-map (the only
  cookie-based API write today) to it. Order: the pages and SDK are ready before or with the resticus merge, and all
  of it lands before cookie-based saves ship. Merging to resticus `develop` needs the
  user's explicit approval. **Status 2026-10-26:** built and verified. sjvair.com #292 is merged
  into `develop` (not yet on `main`); resticus #25 (draft) and its follow-ups #26 (draft) wait
  until #292 reaches `main`, and the user tells the resticus developer when to merge.

- Reject saves whose `schemaVersion` is lower than the stored document's.
- Deletion: synced soft delete (`deleted_at`, purged after about 30 days), a "Recently
  deleted" list, a restore-or-discard prompt, and "no longer available" share pages.
  Owner-only delete; `copied_from`; an optional public display name (no personal info on
  shared pages by default).
- Share tokens ≥ 128 bits (`secrets.token_urlsafe(16)`+); per-user document-count and
  save-rate limits.
- sjvair.com: the `SavedDocument` model and endpoints (`id` = client UUID, visibility,
  `version`, revocable `share_token`, body size limit). Shared pages are served `noindex`;
  staff can disable a share link or block an account from sharing in the Django admin
  (recorded), and the shared page's report link uses the existing contact form. Document
  snapshots (pre-upgrade plus daily, 30 days) with a list-and-restore endpoint, and a
  build block list checked on save (the client sends its build id). Account deletion
  removes documents, trash, snapshots, and share links; the account page's confirmation
  lists what goes and offers a download of all documents; clients learn "account gone"
  and clear that account's local space.
- sjvair.com: every document save carries the account id and is refused on a mismatch with
  the session's account; a session-identity response without `api_token` (the existing
  account response is unchanged for the mobile app).
- sdk-js wrappers; make `apiToken` optional on account calls that require it today.
- Dashboard:
  - the sign-in flow: redirect to sjvair.com login/registration with `?next=` (the server
    "remember me" change is owned by the email-only accounts plan)
  - versioned local-first sync: automatic replay of non-overlapping edits, and a prompt
    (keep mine / use the other / save mine as a copy) on true overlaps
  - live share links (read-only plus "Make a copy")
  - local → account migration (the one-time prompt on sign-in) and sign-out removing the
    account's local space
  - the "made by a user" bar on shared pages (display name, "not an official SJVAir
    page", the report link)
  - "Restore an earlier version" (a dated list of local and server snapshots)

**Release 1, step 6: Map widget in the starter, and go-live**

- ✅ The default first-visit dashboard gains the Map widget (it has non-map widgets,
  including a calendar, from step 4). Spec 1, #69, 2026-11-23.
- Before go-live: a low-end device performance check. ✅ Lighthouse with throttling (spec 1,
  `docs/reference/lighthouse-2026-11-23.md`); open: a real older Chromebook from the preview
  school if possible (the user's hand check).
- Before go-live: the CSP check of the built app on every route, so production can enforce the
  CSP (spec 2; the user, 2026-11-23).
- Spec 3 (2026-11-24, the user): the dashboard's ⋯ moves into the top bar; the Data Portal's
  sections start closed in the order When, Where, What, Data resolution; a type's own options sit
  under Show as. Built; PR into `step-6` open (`step-6-spec-3`).
- ✅ **`@sjvair/sdk` `5.0.0` published 2026-11-25** (sdk-js #72 `release/5.0.0` → `main`, merge 49a828b;
  signed tag `v5.0.0`; publish run 45736642501; JSR `latest` 5.0.0; session `sdk-js-78`), first in
  the launch order (the user).
- ✅ **`@sjvair/map-sdk` `1.0.0` published 2026-11-25** (map-sdk #44, merge 8b04de7, release
  `v1.0.0`, run 45739287224, npm `latest` 1.0.0; session `map-sdk-54`): beta.26's API on `@sjvair/sdk`
  `5.0.0` (peer `^5.0.0`, so consumers move to the SDK final with it); npm `next` also 1.0.0.
- ✅ **`@sjvair/monitor-map` `5.0.0` published 2026-11-25** (monitor-map #145 → `release/5.0.0`, merge
  e7ada3d; release `v5.0.0`, run 45741931197, npm `latest` 5.0.0; session `monitor-map-ec`) on map-sdk
  `1.0.0` and SDK `5.0.0` (peer `^5.0.0`). `release/5.0.0` → `main` is PR #146, to merge right before
  the sjvair.com deploy (sjvair.com builds monitor-map `main` unpinned; the user merged #146 early, 6e62d8c).
- ✅ **Mobile on the finals 2026-11-25:** `release/5.0.0` c1d4ba8 (#123, session `mobile-e7`, the user merged it)
  pins `@sjvair/monitor-map` `5.0.0` and `@sjvair/sdk` `5.0.0`; no CHANGELOG bullet for the chart fix (the user).
  The dashboard's re-pin is next (session `data-dashboard-90`).
- ✅ The user's parity review of `@sjvair/monitor-map` 5.0 against 4.3: done 2026-11-25 (on
  `5.0.0-beta.6`; "the parity review is done"). Everything leaves beta before launch
  (`@sjvair/map-sdk` `1.0.0`, monitor-map `5.0.0`, the SDK and mobile finals).
  ✅ The user's iOS test of mobile 5.0: passed overall 2026-11-25 (`mac-mobile`, iPhone 17 Pro
  simulator, iOS 26.5, `release/5.0.0` c7817c3 on monitor-map `5.0.0-beta.6`, against the local stack;
  no real iPhone available). Found: the monitor chart's `moveBefore` error (DEFERRED).
- Go-live: enable the `sjvair.com/workspace/` route once Release 1 is complete.

**Release 1: private preview (from about step 4)**

- An unlisted preview (staging Heroku app, hidden route, or the server's `beta_tools`
  flag; decide in the hosting-track plan) for a pilot teacher and a researcher. During it, **verify whether an iOS
  home-screen install has storage separate from Safari** (`ARCHITECTURE.md` → "Platform
  strategy"). Collect feedback on the windowed dashboard
  before go-live.

**Release 2: Alerts** (the server work can start alongside Release 1)

- sjvair.com:
  - alert rules (monitor/region/location pollutant, forecast, pesticide-notice)
  - level-category thresholds, on the server's escalation-only rules and existing throttles
  - SMS for every alert type, plus email (verified email; one-click unsubscribe). Email
    depends on the email-only accounts track's verification flow; SMS, inbox and rules can
    go first.
  - migrate existing SMS subscriptions to rules that reproduce today's behavior exactly
    (no visible change, since new rules behave the same way)
  - keep the legacy subscription endpoints as a compatibility layer, logging usage with
    the app version, so mobile works unchanged
  - a `channel` field on `Notification` (sms | email); a per-rule **event record** written by
    every kind of rule (monitor alerts write to it too), which `Notification` points at;
    the inbox API as a read view over rule events with a last-seen marker; throttling per
    pollutant rule, once daily for forecast rules, once per notice for pesticide rules
  - alert metadata reports which channels the account can use (covers the `sms_alerts`
    rollout flag); the rule UI disables the rest and shows paused texts on existing rules
  - rules whose target is retired pause and put one notice in the inbox
  - account deletion also removes rules, the delivery log, and the inbox marker
  - alert metadata
- sdk-js wrappers.
- In-app session sign-in: sjvair.com `POST account/session/` (rate-limited,
  non-enumerating errors) plus an in-app dialog replacing the Release 1 redirect.
- Dashboard: the rule UI with lazy sign-in, the inbox, and the Alerts feed widget.

**Release 3: Analysis**

- Collections (moved from Release 1 on 2026-10-25): the store, the drawer, "Mark for
  analysis" / "Analyze" / "Add to collection ▸" on every `analyzable` widget (including the
  calendar's and map's selected-data variants), and staging that freezes rolling ranges.
- The full Analysis view on top of Collections, `AnalysisSpec`, and the
  engine steps (resample, align,
  lag, aggregate, correlate) as pure worker-side functions.
- The ten starter analyses.
- The Export-to-notebook bundle generator (Python, then R, then Deno/TS).
- The JupyterLite (Pyodide-only) static app.

**Tauri (later)**

- A WebKitGTK + map widget spike before committing (see `DEFERRED.md`).

## Previous work (v1 tab era)

The Monitors tab (map + calendar, month picker, county choropleth) merged as
SJVAir/data-dashboard#2, followed by the multi-region selector and single-parent
narrowing (#3, #4). Specs and plans are in `docs/superpowers/`. This code is removed in
Release 1's Foundations step (a fresh start). Its deferred follow-ups are in `DEFERRED.md`
→ "Legacy Monitors-tab follow-ups".

## Done

- [x] **Every flaky test in `DEFERRED.md` fixed or explained** (2026-12-16, on `feature/hpi`; the user:
      "if there was an error, fix the error", now the no-flakes rule in `CLAUDE.md`). Each fix was
      proven with a forced reproduction (a pause, a held animation, a slowed load) that failed before
      and passes after. Removed from `DEFERRED.md`:
  - Fixed now: the starter-Map Data Portal tests (`animationsSettled` waited on a skeleton's endless
    pulse; 73c94e9), "only the resized widget animates its size" (73c94e9), the starter's first-edit
    hand-off in `app.test.ts` (the real types loader; 83aa99b), the registry's Map test (a cold import
    inside the test, in `src/lib/widgets/registry.test.ts`, not the path the entry gave; 36a3ec6, and
    3dfe1c0 imports date-fns per function: 605 → 95 ms), PlaceBar's first test (886fd17), "restoring
    twice" (082d777), the live region's gap (e0ae8af), the toast before a dialog closes (74e68f6),
    autoscroll's frames and the phone breakpoint's slide (fe7ce52), the two-strip chart size
    (e511893), and the strips' cursors, an app bug: a cursor moved before a strip was laid out
    stayed hidden (607cc7b).
  - Already fixed, entries never closed: the phone breakpoint's stray animation (c69a9ec), fullscreen
    then Escape (eb55a8e: Chromium caps `history.length` at 50), the day-refresh test (5486f96: the
    wall clock, not load), the keyboard resize (73c94e9), and the resize-animation redraw (178c87b).
  - The "CI and dependency loose ends" entry, whose last open item (Playwright retries) the rule
    rules out.
  - The notice card's fixed 50 ms waits before negative checks, and about 30 more in the Map widget's
    tests (a7d8e60, 78ce2dd): each now waits on what would make it fail (the meta's arrival, the
    camera's fit, the browser's intersection report, the answers a path follows), with a proof that
    the old check passed against a broken app made late.
  - Still open, with findings: the drag performance check (the drag got slower: a forced layout
    inside the pointer handler; next, on its own branch), "A Chart and a Data table…" in Firefox CI
    (not reproduced; Firefox CI now keeps a trace, fce0beb) and the default-zone schools test (not
    reproduced).

- [x] **22 finished entries closed in the 2026-12-14 clean-up,** each checked against the code, its PR or
      the deploy record. Removed from `DEFERRED.md`:
  - The production deploy of sjvair.com (2026-11-25; all post-deploy steps done 2026-12-12), and what
    waited on it: period starts stamped an hour early, missing region summaries, misaligned seasonal
    rows, closest-monitor latency, "needs sjvair.com #351 deployed first", and static files served from
    another origin.
  - resticus (#26 and #27, merged 2026-11-26): credential lookups on safe methods, a non-UTF-8 token,
    the CSRF skip, the PATCH test, and malformed ids on Smoke and Fire.
  - The SDK and server: the 4.8.0 pre-release pin (now 5.0.0), `exact: true`, the old `levels` format,
    region display names, the flaky `restamp_cimis` test, slow sjvair.com CI (#348), and a typo in its
    `CLAUDE.md`.
  - Other projects: map-sdk's plugin effects (map-sdk #13), and mobile's moves to monitor-map 5.0 and SDK
    5.0.0.

- [x] **To-date summary rows for the current month, quarter, season and year** (step 5 spec 6a,
      2026-11-19): sjvair.com #342 writes each coarse resolution's current period nightly through yesterday
      (`is_final: false`), and the dashboard reads months and years from the stored rows alone,
      no longer computing "so far this month/year" from daily rows (12eab64). Removed from
      `DEFERRED.md`.

- [x] **The off-screen-and-back map E2E runs** (step 5 spec 1, Task 18, 2026-11-11): map-sdk's
      `MapTooltip` detach bug is fixed in `@sjvair/map-sdk` `0.1.0-beta.9`, the dashboard is
      pinned to it, and the `fixme` is lifted (`e2e/map.spec.ts`). Removed from `DEFERRED.md`.

- [x] **No MapTiler telemetry report from a map** (step 5 spec 1, Task 17, 2026-11-11): the
      "Step 5 spec 1 review leftovers" item asking for an E2E that no `api.maptiler.com/metrics`
      request goes out after a map draws is done (`e2e/map.spec.ts`, with map-sdk
      `0.1.0-beta.8`). Removed from `DEFERRED.md`.
- [x] **The chart keyboard-stepping test no longer flakes** (2026-11-11, after it failed in CI on
      PR #53): "keyboard stepping moves the strips' cursors" in
      `src/lib/charts/time-chart.browser.test.ts` now waits for the chart to have focus and
      proves each key arrived (the readout's date) before reading the strip's cursor. "A chart
      browser test flakes under full-suite load" removed from `DEFERRED.md`.

- [x] **The error reports' route list** (step 4 spec 3, 2026-11-05): a test compares
      `routePattern` to the router's route keys (`ROUTE_KEYS`). Removed from `DEFERRED.md`: "The
      error reports' route list duplicates the router's".
- [x] **sjvair.com: flaky CIMIS restamp tests** (fixed in sjvair.com #329, merged into
      `develop` 2026-11-10; every `call_command` monitor id uses `--monitor=<id>`, and the restamp
      tests always use an id starting with `-`). Removed from `DEFERRED.md`: "Flaky CIMIS restamp
      tests: `--monitor` passed as two arguments".
- [x] **monitor-map: chart stuck loading, and unhandled subscription status errors** (fixed in
      monitor-map 5.0, merged into `release/5.0.0` via #126, 2026-11-06). Removed from
      `DEFERRED.md`.
- [x] **The map pin's label stop-gap** (step 5 spec 2, 2026-11-12): the dashboard's own
      `Marker` pin label (`pin-label.svelte.ts`) and the direct `@maptiler/sdk` dependency are
      gone; map-sdk's focus area (`@sjvair/map-sdk` `0.1.0-beta.11`) draws the labelled pin.
      Removed from `DEFERRED.md`.
- [x] **monitor-map 5.0 decisions** (the user, 2026-11-05, in the 5.0 spec). Removed from
      `DEFERRED.md`: "Shared date-range helper home" (the chart uses `@sjvair/sdk`'s Pacific
      day helpers; no new shared module), and "monitor-map: cancelling one-off loads" (HMS and
      collocation data move to map-sdk's load-once stores).
- [x] **The place picker on SDK 5.0.0-beta.3** (step 4 spec 2, 2026-11-05): Browse headings and
      filters use `label_plural` ("Counties", "ZIP Codes"); search rows show their county;
      Monitors browse has an "In:" county control and a Monitors entry under "Inside ›"
      (`getMonitorsList({ region })`); the e2e fixture `monitors/meta.json` dropped `levels` and
      gained `school_guidelines`. Removed from `DEFERRED.md`: "The place picker's SDK
      5.0.0-beta.3 follow-ups". Browse rows from the regions list still show no county (the
      list rows don't carry it).
- [x] **Unlisted monitors and retired schools** (step 4 spec 2, 2026-11-04): a monitor, or a
      monitor selection, with an id missing from the loaded monitors list is `unavailable`
      ("monitor-unlisted", the "no longer available" card); a monitors list that fails to load
      still runs the query as before. Removed from `DEFERRED.md`: "A monitor missing from the
      monitors list gets the uncalibrated series silently" and "An unknown monitor shows the
      error (with Retry) or 'No data', not 'no longer available'".
- [x] **Design pass, part 1: the look** (built 2026-11-03; merged into `main` 2026-11-04,
      PR [#33](https://github.com/SJVAir/data-dashboard/pull/33)): light and dark tokens, the theme switch, restyled primitives and shell,
      four-across density, brand assets and app icons. Removed from `DEFERRED.md`: the maskable
      icon and real app icons; dark-mode `--destructive` contrast (axe now runs in both modes,
      and the contrast test covers destructive text on its tint); the `--duration-*` aliases;
      from "Spec 5a polish", the feedback link's new-tab cue, scoping `lightToken` to `:root`, and
      the icon-route and dev-manifest tests; from "Spec 5b polish", the greeting group. The focus
      ring after touch drops stays in `DEFERRED.md` ("Phone check of the focus ring after touch
      drops") for a phone hand check.
- [x] **Design pass, part 2: wording and behavior** (built 2026-11-03; merged 2026-11-04 via
      PR [#34](https://github.com/SJVAir/data-dashboard/pull/34)): removed from `DEFERRED.md`: conflict status
      wording; display-name save failures and the Share dialog's name field; sync spec 4
      tidy-ups (1)-(3); restored unreadable dashboards (now listed); the earlier-versions
      duplicate; save-status announcements; names of copies; read-only Share and Download;
      read-only "unkept" wording; `pendingName`; the restore dialog closing mid-restore; spec 2a
      robustness loose ends (the phone focus-ring check stays); the "Only on this device" bar;
      and, from the final review, the save indicator's reset on switching dashboards (with its
      device-conflict test) and messages lost as a dialog opens or closes.
- [x] **Live share links and the contact-form pre-fill** (sync spec 3, built 2026-11-02, merged
      into `main` 2026-11-03, PR [#26](https://github.com/SJVAir/data-dashboard/pull/26)): the Share dialog (create, copy, stop with confirmation,
      display name), the `/shared/:token` page (read-only, "made by a user" bar, 60-second
      polling, "Make a copy", "Based on …"), and the "Report this page" link. The contact-form
      pre-fill is done too (sjvair.com #297 plus this link). Removed from `DEFERRED.md`; the new
      gaps are listed there under "Server-backed saved documents & live share links".
- [x] **Account-space behavior held for sync, and the backup reminder's sign-in line** (sync
      spec 2, 2026-11-02): signed-in work lives in `account:<id>` and syncs, the app remounts on
      a space change, signing in asks once about anonymous work (the gaps are in `DEFERRED.md`),
      sign-out finishes or hides unsynced work, expired sessions and account changes hide the
      space (removed after 30 days), saves name their account and the identity is re-checked
      before each sync, and the backup reminder offers sign-in in the anonymous space. Removed
      from `DEFERRED.md`.

- [x] **Short raw-entry windows sent exactly** (Foundations spec 2 follow-up, 2026-10-25):
      "Padding short raw-entry windows until sdk-js has `exact: true`" is done with
      @sjvair/sdk 4.8.0-beta.1: the air-quality adapter passes `exact: true` and the window's
      end less 1 ms, and the `MIN_RAW_WINDOW_MS` padding is gone. Removed from `DEFERRED.md`.

- [x] **Data layer on the sdk-js 4.8.0 wrappers** (Foundations spec 2 follow-up, 2026-10-22):
      "sdk-js: `getMonitorEntries` can't send `processor` or `stage`", "Wire the data layer to
      the sdk-js 4.8.0 metadata wrappers", and "sdk-js: raw-entry bounds use the browser's
      zone" are done with @sjvair/sdk 4.8.0-beta.0 (`getMonitorEntries` with `processor` and
      UTC bounds, `getDatasetCatalog`, `getRegionsByCode`). Removed from `DEFERRED.md`.

- [x] **Legacy Monitors-tab items closed by the data layer** (Foundations spec 2, 2026-10-22):
      "Whole-year over-fetch" (automatic resolution and narrow, chunked fetches), "No in-flight
      request coordination" (last-requested wins in the query client), and "'Default to current
      month' can't show monthly data until the month ends" (incomplete periods stitched from
      finer data). Removed from `DEFERRED.md`.

- [x] **Geometry-free regions list** (was deferred 2026-09-17). Delivered server-side in
      sjvair.com #280: `regions/` no longer returns `boundary.geometry` (only `bbox`), and
      geometry comes from the new `regions/geojson/?type=` endpoint. Removed from
      `DEFERRED.md` on 2026-10-13.

- [x] **`@sjvair/monitor-map` added as a dependency** (`^3.5.0`). Its `@tstk/*` jsr
      dependencies (`@tstk/builtin-extensions`, `@tstk/utils` — real runtime deps of
      `monitorsManager`/map-integration plumbing, not just types) are non-root/transitive
      from this repo's perspective, which this repo's `.npmrc` (`allow-remote=root`)
      blocks by design. Resolved by declaring both directly as root dependencies here
      too (pinned to the same ranges `monitor-map` uses) rather than loosening the
      policy to `allow-remote=all` project-wide.
- [x] **`@sjvair/sdk` upgraded to v4.0.0** in this repo's `package.json` (jsr-backed
      npm alias). No call sites in this repo used the renamed/removed functions yet,
      so this was a version-bump-only change.
- [x] **`monitor-map`: `MonitorsDataSource` decoupling + sdk v4 upgrade + full dependency
      update**: lets a host app reuse monitor-map's monitor rendering against non-live data
      (e.g. date-range averages). Merged via
      SJVAir/monitor-map#102 and #103 (stacked), plus a follow-up dependency sweep
      (every dep except TypeScript, notably `sv-router` peer range widened to `^0.19.0`
      and `@maptiler/weather` bumped to 4.0.1). Released as `@sjvair/monitor-map@3.4.0`
      then `3.5.0`.
- [x] **Vertical nav sidebar** — replaced the horizontal top-bar nav (`App.svelte`) with
      a vertical sidebar on desktop (`sm:` and up) and an off-canvas overlay drawer on
      mobile (shadcn-svelte `Sheet`, triggered by a hamburger button in a slim mobile
      top bar). Nav links extracted to `src/lib/components/AppNav.svelte`, shared by
      both. Also installed shadcn-svelte's `sheet`/`button` components for the first
      time, which required adding the standard `WithElementRef`/`WithoutChildrenOrChild`
      helper types to `src/lib/utils.ts` (missing since the scaffold predated any
      component install).
- [x] Brainstormed and wrote the v1 design spec:
      `docs/superpowers/specs/2026-09-14-data-dashboard-v1-design.md`
- [x] **monitor-map modularization** — `MapShell` extracted as a configurable map-layout
      primitive; `MonitorMapLayout` is now a thin wrapper preserving existing behavior.
      Merged as SJVAir/monitor-map#101, released as `@sjvair/monitor-map@3.3.0`.
- [x] **Data dashboard scaffold** — Vite/Svelte app, tab-routing skeleton (Monitors/HMS/
      Collocation Sites, all placeholders), preferences store + URL-state codec
      utilities (unit-tested), and this set of project docs. Merged as
      SJVAir/data-dashboard#1 into `main`.
      Plan: `docs/superpowers/plans/2026-09-14-data-dashboard-scaffold.md`
- [x] **Monitors tab (map + calendar)** — map view showing monitor locations colored by
      PM2.5/O3 monthly average; counties filled with semi-transparent color matching their
      monthly average level, replacing the previous blue border outline (all counties when
      none selected, only the selected county otherwise). Calendar view is a color-coded
      day grid of the selected county's daily `RegionSummary` averages, scoped to exactly
      the selected month. State management via `MonitorsTabManager`: the monitor roster,
      meta, and county list are fetched once and cached in `init()`; per-monitor and
      per-region summaries are refetched from scratch on every filter change (month,
      pollutant, or county). Month picker allows selection from current year plus 4 prior
      years (all 12 months), defaulting to the current month and remembering last-selected
      month in preferences. Map's per-monitor averaging now always uses monthly summaries
      (the previous 45-day threshold logic has been removed). Wired to `@sjvair/sdk` and
      `@sjvair/monitor-map`'s `MapShell` with county filter and pollutant toggle;
      clustering/click-drill-down behavior is inherited from `monitor-map` and was not
      independently verified in this pass. Chart/spreadsheet views and HMS/Collocation
      tabs still deferred.
      Plan: `docs/superpowers/plans/2026-09-16-monitors-tab-month-picker.md`
      Spec: `docs/superpowers/specs/2026-09-16-monitors-tab-month-picker-design.md`

## Open questions / decisions to revisit

Everything deferred is tracked in **`DEFERRED.md`**. Anything still undecided is listed there
under "Open decisions".
