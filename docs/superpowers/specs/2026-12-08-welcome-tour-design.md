# Welcome tour and "How do I…" — design

Brainstormed with the user on 2026-12-08. Status: draft for the user's review. Built now, on its
own branch (`welcome-tour`), and shipped on its own when done (the user, 2026-12-08).

## Why

The dashboard and the Data Portal both show a lot of options at once. The user's boss found
both screens intimidating, and some people won't experiment with new software to work out how
it works. Two needs come from that (the user's words): people need to feel **safe to try
things**, and they need to **find the button** for what they want ("I can't find the button").
The user expects many "How do I…" questions. Everything here must serve the whole audience:
parents, teachers and students, researchers, and agencies like CARB.

**Success:** a hesitant first-timer takes the tour, adds a widget of their own, and afterwards
clicks around without asking first; anyone with a specific question finds the answer under
Help without leaving the app.

## What gets built (decided by the user)

1. **One tour in two chapters.**
   - **Chapter 1, "Getting around"**: a few stops on the dashboard, each pointing at a real
     control. It ends by offering chapter 2 (**Show me** / **Not now**).
   - **Chapter 2, "Adding a widget"**: the person presses the real buttons themselves; the
     tour waits for each press and follows them from the dashboard into the Data Portal and
     back to their new widget.
   - **"It's safe to try"** runs through every stop (Undo, your own copy, nothing breaks), not
     one stop alone.
2. **It starts from an offer card, never by itself** (option B). After the dashboard has
   painted, a small non-modal card offers the tour: "New here? Take a 2-minute tour…" with
   **No thanks** and **Start tour**. It doesn't cover the page on load.
3. **A viewer version** for people who open someone else's live share link: what the widgets
   show, a widget's menu, and **Make a copy** to change it. Once they've made a copy, they're
   offered chapter 2.
4. **A "How do I…" list in Help** (option B): short, searchable written answers that name the
   real buttons. All 14 questions below are in from the start.
5. **Built on bits-ui** (option A): each stop is a bits-ui Popover pinned to the real control
   (`customAnchor`), in the app's own components. No tour library.

## Approaches considered

**Starting the tour:** A, start by itself (covers the welcome Note on first paint, holds up
people who only came to check the air); **B, an offer card (chosen)**; C, a button inside the
welcome Note (a special case in Markdown Notes, lost once the Note is edited or deleted, owner
only).

**Answering "How do I…":** A, tours only (leaves specific questions unanswered); **B, tours
plus a written list in Help (chosen)**; C, a guided walkthrough per task (most hand-holding,
but each one breaks when the UI changes and points at different places on phones). C stays
possible for single tasks later (see `DEFERRED.md`).

**One tour or two:** two separate tours (dashboard, Data Portal) were proposed first; the user
chose one tour that follows the real workflow, in two chapters, so the link between the
dashboard and the Data Portal ("widgets come from the Data Portal") is what it teaches.

**How to build it:** **A, bits-ui Popover (chosen)**: already in the app, pinned to any element,
uses the app's focus handling, theme tokens, Paraglide and reduced-motion; we write the step
logic. B, driver.js (MIT, ~5 KB): built for "next, next, done", outside Svelte, its popovers
aren't accessible as shipped and its stock styles fail the token test. Shepherd.js and Intro.js
are AGPL, which the licence rule excludes.

## Goals, non-goals, anti-goals

**Goals:** feel safe to try; find the right button; learn that widgets come from the Data
Portal; work on phones, with a keyboard and with a screen reader; work for every audience.

**Non-goals:** a tour of every feature; guided walkthroughs for each "How do I…" task; video
or animated demos; teaching data interpretation (what PM2.5 means: that's the metadata's and
the widgets' own job); a tour of Analysis (Release 3).

**Anti-goals (a failure even if it works):**

- A tour that pops up over the dashboard and holds up someone who came to check the air.
- A tour that changes or delays the welcome Note's first paint (it's the LCP element).
- Anything that makes a change without saying so first, or can't be undone.
- Steps that point at something that isn't on screen (phones, a closed place bar, a viewer).
- Any tracking of who took or finished the tour.

## Constraints

- WCAG 2.2 AA; a full keyboard path; skip, dismiss and reopen; `prefers-reduced-motion`; never
  colour alone (see "Accessibility" below).
- Phones: the grid stacks below about 768 px and the top bar wraps its right-hand buttons to a
  second row (`TopNav.svelte`).
- Every string through Paraglide; no concatenated sentences; nothing English stored anywhere.
- Initial bundle soft budget 250 KB compressed: the tour and the "How do I…" content load
  lazily. Report the number at the end.
- Theme tokens only (`token-discipline.test.ts`), Tailwind v4, shadcn-svelte/bits-ui, Svelte 5
  runes.
- Through the platform adapter only (never `localStorage` directly).
- No analytics or tracking; no completion telemetry anywhere.
- Build straight toward this design: no interim tour; tests green and saved documents opening
  between commits.

## The offer card

- **Where it shows:** on a dashboard the person can edit (the starter, or one of their own),
  and on a live share link (the viewer version's card). Not on the dashboards list, Import,
  not-found pages, or while a widget is fullscreen (it waits until fullscreen closes).
- **When:** after the dashboard has painted (after the first frame of the grid, then idle),
  so the welcome Note's LCP is untouched. The card is `position: fixed`, so it causes no layout
  shift.
- **Look:** bottom-right on wide screens, a sheet across the bottom on phones. Heading "New
  here?", one line, **No thanks** and **Start tour**, and a ✕ ("Close"). It doesn't take focus
  when it appears (it would pull a screen-reader user away from the page); it's announced once
  through a polite live region, and is the next thing after the main content in tab order
  (it's a `region` landmark with a label, so it's findable by landmark too). _Builder:
  confirm the announcement isn't doubled with the region's label._
- **It mustn't look like a widget** (the user, 2026-12-08, after seeing it on the dev server:
  it "blends in"; chosen from real-app mock-ups). It's filled with the brand colour
  (`primary`, text `primary-foreground`), with a highlight-colour edge along its top and a
  round icon badge (a compass) beside "New here?"; **Start tour** is a light button on it, and
  **No thanks** and ✕ use the foreground colour. It has the lifted shadow, not the widgets'
  card shadow. In dark mode the badge gets its own colour pair that passes the contrast test
  (light blue on light blue was too faint in the mock-up). The Data Portal and copy cards look
  the same, and so do **the tour's steps** (the user, 2026-12-08): each stop's popover, phone
  sheet and paused state has the same fill, edge, badge and shadow, with the primary action
  (Next, Done, Resume, Show me, Try again) as the light button. The target's highlight ring is
  unchanged.
- **No thanks and ✕ ring the Help (?) button once** (the user, 2026-12-08), so the person sees
  where the tour lives later: a highlight-colour ring around the button for about 2 s that
  fades out; under reduced motion it shows for the 2 s without animating. It never repeats.
  The same moment announces "You can take the tour any time from {help}." (plain text, `{help}`
  from `m.help_menu`), so the hint isn't visual only. **Start tour** doesn't ring it.

```
┌───────────────────────────────────────┐
│ New here?                          ✕  │
│ Take a 2-minute tour of the dashboard │
│ and how to add your own widget.       │
│              [No thanks] [Start tour] │
└───────────────────────────────────────┘
```

- **No thanks, ✕, finishing chapter 1, and ending the tour** all mark the offer as answered;
  it never comes back by itself. Help → "Take the tour" always works.
- **Ignored, it stops after 3 visits** (the user, 2026-12-08, option A). A visit is a page load
  on which the card was shown; moving between dashboards in the same page load doesn't count
  again. After the third, the offer counts as answered. The Data Portal card follows the same
  rule with its own count.
- **Stacking:** it never sits on top of a toast or the backup reminder bar. If a toast is up,
  the card waits. _Builder: check where `svelte-sonner` places toasts and keep them apart._
- **The Data Portal has its own card**, once: someone who opens the Data Portal for the first
  time without the tour (from the nav, or a widget's "Open in Data Portal") gets "New to the
  Data Portal? Take a quick look." with the same two buttons; **Start** runs chapter 2's Data
  Portal stops as plain Next/Back steps (nothing to press). _My call: the same offer-first rule
  as the dashboard, rather than starting by itself._

## Chapter 1: "Getting around" (owner)

Each stop: a heading, one or two short sentences, "Step N of M", **Back**, **Next** (or
**Done**), and **End tour**. The "safe to try" line appears where it fits each stop, not as
a single stop of its own. Draft copy; final wording is settled in the plan and checked against
the audience.

1. **Your dashboard** — target: the dashboard picker in the top bar. "This is your dashboard.
   Each box is a widget showing data for one place. You can try anything: Undo takes back any
   change."
2. **Change place** — target: the place bar's **Change place** button; if the bar is closed or
   hidden, the dashboard's ⋯ menu button ("Change place… is in this menu"); if the dashboard
   has no bar, the stop is skipped. "Pick your school, city or ZIP Code. Every widget showing
   this place follows."
3. **A widget's menu** — target: the ⋯ button of the first widget in reading order that has
   one. "Each widget's menu opens it fullscreen, changes its data in the Data Portal, downloads
   its data, or moves and resizes it." (The menu's Move and Size items are the keyboard way to
   arrange; dragging the title and the corner works with a pointer.)
4. **Undo and saving** — target: Undo/Redo in the top bar. "Changed something you didn't mean
   to? Undo it. Everything saves by itself. On the starter, your first change saves the
   dashboard as your own copy; the original stays as it was."
5. **Help** — target: the Help menu. "The tour and answers to "How do I…" questions are here
   any time." Then: "Want to add a widget of your own? I'll walk you through it." **Show me** /
   **Not now**.

Steps that can't find their target (e.g. a dashboard with no widgets) are skipped, and the
step count reflects only the stops shown.

## Chapter 2: "Adding a widget"

Starts from chapter 1's **Show me**, from Help → "How do I add a widget?", or for a viewer
after **Make a copy**. Steps marked ▸ wait for the person to press the real control; they have
no Next button.

1. ▸ **Add widget** — target: the **Add widget** button (below the grid; scrolled into view).
   On the built-in starter the text says first: "Adding a widget saves this dashboard as your
   own. You can undo it." "Press **Add widget**."
2. ▸ **Pick a type** — target: the open Add widget menu. "Choose a data widget, like
   **Chart**." If the person picks a type that is added directly (a Note; the Map now goes
   through the Data Portal, see "The Map goes through the Data Portal"), the tour closes on the
   new widget: "This widget is added straight away. To change its data later, use its ⋯ menu."
   with **Try again** (back to step 1) and **Done**. The wording is the same for every direct
   type, so a later direct type needs no new copy. _My call (builder check)._
3. **The Data Portal** — target: the Data Portal heading. "This is the Data Portal. It's
   already filled in, and the preview shows what you'll get."
4. **Preview** — target: the preview (right after the intro, before any choice changes, the user,
   2026-12-08, so people know where to look as they change things). On a phone (stacked columns)
   it's scrolled into view.
5. **When** — target: the When section. **It always shows** (the user, 2026-12-08, so the step
   count never changes mid-tour: "Step 1 of 8" becoming "Step 4 of 9" was confusing). For a
   type without a range (Current conditions, "Can we go outside?", the Forecast), it points at
   the top of the left column and says "This widget always shows the latest data, so there are
   no dates to choose." The Data Portal's own look follows the same rule.
6. **Where** — target: the Where section's **Change**.
7. **What** — target: the What sections. "Pick what data to show. Greyed-out choices say why
   they can't be picked."
8. ▸ **Add** — target: the action bar's **Add to {name}** button. "Happy with it? Press **Add
   to {name}**." The **Download CSV** sentence is shown only when the bar shows that button
   (types with `downloadable: false`, like the Map, have none). If the person uses the split
   button's arrow to add to another dashboard or a **New dashboard**, the tour follows them to
   wherever the widget lands (the add flow already navigates there); that isn't wandering off.
9. **Finish (Save)** — only when chapter 2 is resumed in a Data Portal opened on a widget (its
   bar shows **Save changes**, not **Add to**): the last Data Portal stop points at **Save
   changes** and ends with **Done**. Found by the user, 2026-12-08: after a direct add, **Open
   in Data Portal** then Resume left a Next that did nothing. **No stop ever shows a Next that
   can't move**: when nothing later fits the page, the button is **Done**.
10. **Your new widget** — target: the new widget on the dashboard (it's already focused and
   highlighted by the existing add flow, `GetData.svelte`). "Here it is. Undo removes it, and
   its ⋯ menu changes it later." **Done**. The tour doesn't take focus here: it describes the
   already-focused widget the way a waiting stop does. _My call._

The Data Portal's own first-visit card runs stops 3–7 (in the same order) and a non-waiting last
stop on whichever button the action bar shows: **Add to {name}**, or **Save** when it was opened on
a widget ("Open in Data Portal"), plus **Download CSV** only when shown. All are Next/Back steps.
Reaching the Data Portal stops in chapter 2 marks the Data Portal offer answered, so nobody who has
just done chapter 2 is offered the same stops again. _My call._

## The Map goes through the Data Portal

The user, 2026-12-08 (folded into this work). The Map used to be added directly from **Add
widget** (step 5 spec 1, 2026-11-11, marked there as an implementer's call), with PM2.5 at the
dashboard's place and every monitor type. Few people want exactly that, and
the Map can already be set up in the Data Portal (Show as Map, with its options panel).

- **Add widget → Map opens the Data Portal** with Show as Map, like Chart. The Map loses its
  direct add (`addable`), so it's listed once, through the Data Portal; Notes stay the only
  direct add.
- **A new Map starts at the dashboard's place** (the user): PM2.5 with every monitor type, plus
  smoke and fire as a Map made in the Data Portal (and the starter's Map) has them, at the bar's
  place when the bar shows, else the dashboard's most common single place, else Fresno County;
  not the Data Portal's last draft. (The old direct add had no smoke and fire.) Other types keep
  their usual starting point.
- The starter's Map, Show in…, and Duplicate for another place are unchanged.
- Chapter 2's direct-add branch now applies to Notes only; its wording is unchanged.
- `ARCHITECTURE.md` ("Data Portal", "Widget-type contract") is updated to say so.

## Viewer version (live share links)

On `/shared/:token`. The shared page has no owner check today and shows everyone, the owner
included, the viewer's page (`SharedPage.svelte`), so everyone there gets the viewer version:
it matches what's on screen. No owner check is added. _My call (builder check)._

1. **A shared dashboard** — target: the dashboard's heading. "Someone shared this dashboard
   with you. It updates when they change it."
2. **A widget's menu** — target: the first widget's ⋯ (what a viewer's menu offers).
3. **Make a copy** — target: **Make a copy**. "To keep changes or add widgets, make your own
   copy. The original stays as it is." (Viewers can already change what some tiles show for the
   visit, e.g. the Map's toolbar, `tile-options.svelte.ts`, so "anything" would be wrong.)
4. **Help** — as chapter 1's stop 5, without the chapter 2 offer.

After **Make a copy** lands them on their copy, they're offered chapter 2 (the offer card's
wording for this case: "Want to add a widget to your copy?"), unless they've already done
chapter 2.

## Following the person (the step engine)

- A **step** names its target by a stable hook (a `data-tour` attribute on the real control,
  added to the components that own them), its route, whether it waits for an action, and its
  messages. Steps are data; one engine runs all three flows.
- **Waiting steps** listen for the real event (the menu opening, a route change to the Data
  Portal, the add finishing) and advance. They never press anything for the person.
- **Crossing routes:** the tour's state is held in app memory, not the URL or a document, so a
  reload ends the tour quietly (it can be restarted from Help).
- **Wandering off:** if the person goes somewhere the tour didn't expect (another route,
  Cancel in the Data Portal, closing the Add widget menu without choosing), the stop says so
  and offers **Resume** (back to the stop that fits where they are) and **End tour**. If the
  target is gone for good (the widget was deleted), that stop is skipped.
- **Edits are normal edits.** Chapter 2's add is the ordinary `applyChange` with its undo step
  and, on the starter, the ordinary `copyStarter` hand-off and its toast. The tour adds no
  change kinds and stores nothing in documents.
- **Collisions:** the tour pauses while a dialog the person opened is up (the place picker,
  Rename), and resumes when it closes. Only one tour runs at a time.

## Help menu and "How do I…"

Help gains, above the theme group: **Take the tour** (chapter 1, or the viewer version on a
share link), **How do I add a widget?** (chapter 2; hidden for viewers until they have a
copy), and **How do I…** (opens the list). Help is on every page: chosen away from a
dashboard (the list, Import, the Data Portal), **Take the tour** and **How do I add a widget?**
go home (the last-opened dashboard or the starter) and start there. _My call._

**The list** is a dialog (the app's shadcn Dialog; a full-height sheet on phones), lazy-loaded.
A search field filters questions as you type (matching the question and its steps); questions
are grouped, each a disclosure that opens to two to five numbered steps naming the real
buttons in bold. Where a button sits elsewhere on a phone, the step says so.

**Finding data**

1. See air quality for my school, city or ZIP Code (Change place)
2. Compare two or more places
3. Look at a different date range, or a specific day
4. Get the data as a spreadsheet (Download CSV)

**Changing my dashboard**

5. Add a widget (with a **Show me** that starts chapter 2)
6. Change what a widget shows (Open in Data Portal)
7. Move, resize or rename widgets
8. Undo a mistake, or get back a widget I deleted (Undo; Recently deleted is for dashboards)
9. Make a copy of my dashboard for another place (Duplicate for another place…)
10. Get the original starter dashboard back (New from starter)

**Sharing and keeping**

11. Share my dashboard with others
12. Get alerts when air quality is bad (Notifications…)
13. Keep my dashboards on another device (sign in)
14. Restore an earlier version

**Button names come from the buttons' own messages.** A step reads, for example, "Press
**{button}**." with `{button}` filled from `m.add_widget()`, so a translation can never name a
button differently from the button itself. The same goes for the tour's stops and for the
welcome Note's new line. This settles, for new text, the problem the `DEFERRED.md` entry "The
welcome Note's bold 'Change place' must match the bar's button" describes. _Builder: the
bold rendering of a parameter is the open mechanical question; no raw HTML, no `{@html}`. Two
options: render each step's message through the Notes Markdown renderer (raw HTML off) with
the parameter escaped, or split a step into message parts typed as text/button. Pick one in
the plan._

## The welcome Note

Approved by the user (2026-12-08). `starter_note_welcome` gains a line pointing to **Help** →
**Take the tour** (both names filled from their own messages, per the rule above, if the Note's
message mechanism allows parameters; if not, the existing `DEFERRED.md` entry gains these two
names). It stays a `{ message }` reference, so every copy nobody has edited picks up the new
line and edited copies keep their own text. How the Note is painted doesn't change. Its length
grows by one sentence: re-check that the phone fit (whole rows) and the LCP measurement don't
change for the worse.

## Where "seen" lives

**On the device, not per space** (my call; this corrects what I said in the brainstorm).
Preferences aren't synced to the server (`ARCHITECTURE.md`: server-synced preferences are
deferred), so a per-space flag would offer the tour again every time someone signs in on the
same browser, and sign-out removes a space's preferences. A new small synchronous,
device-local setting in the platform adapter, alongside `DisplayPreferences` (which today holds
only the theme), with a web and a memory implementation and the adapter's contract tests,
holds:

- whether the dashboard offer was answered, and how many visits it has been shown on (0–3),
- whether the Data Portal offer was answered, and its count,
- whether chapter 2 was finished (so a viewer's copy doesn't offer it again).

Only these flags and counts; no timestamps, no step reached, nothing sent anywhere. **Device
flags approved by the user (2026-12-08).** Signing out doesn't reset them (they aren't part of
any space). "Clear browser data" (below) does: it already removes every app key in the
browser's storage (`src/lib/platform/web/storage.ts`), so a new person on this browser starts
fresh. On a shared school computer, the first person's answer hides the card from the next
person; Help → **Take the tour** still works for everyone, and "Clear browser data" brings the
card back.

## "Clear my data" becomes "Clear browser data"

The user, 2026-12-08, folded into this work. "Clear my data" only ever cleared this browser,
never server copies (`ARCHITECTURE.md`), and the new name says so; it's also how the offer card
comes back. The button `clear_data_button` becomes **"Clear browser data…"** and the dialog's
`clear_title` becomes **"Clear browser data?"**; check the dialog's body still reads right under
the new title. Update the tests that find it by name (`privacy-dialog.browser.test.ts`,
`e2e/a11y.spec.ts`, `e2e/backup.spec.ts`, `e2e/safety.spec.ts`, `e2e/csp-walk.ts`), code
comments, `ARCHITECTURE.md`'s mentions, and "How do I…" if any answer names it. Message keys
stay as they are.

## Accessibility

Pattern: each stop is a **non-modal dialog** (WAI-ARIA `role="dialog"` without `aria-modal`):
"unlike most non-modal dialogs, modal dialogs do not provide means for moving keyboard focus
outside the dialog" (W3C APG, Dialog (Modal) Pattern). The page stays usable, because chapter
2 needs the person to press real controls.

- `aria-labelledby` points at the stop's visible heading; "Step N of M" is text.
- **Focus:** when an explaining stop opens, focus moves to its heading (or the dialog); Next,
  Back and End tour are buttons. For a waiting stop, focus moves to the **target control**, and
  the stop's text is attached to it as its description while the stop lasts and announced once
  through a polite live region; the stop's End tour stays reachable from the keyboard. _Builder:
  confirm the exact focus/description mechanics with a screen reader (NVDA + Firefox, VoiceOver
  + Safari) and record the result in the plan's checks._
- **Escape** ends the tour from the stop or the highlighted target (an open dropdown takes the
  first Escape, as now). On ending, focus goes to the current stop's target, or back to where
  it was when the tour started (APG: focus returns to the invoking element).
- **Never timed:** no auto-advance (WCAG 2.2.1). **Never hides focus:** the stop is placed so
  it doesn't cover the focused control (2.4.11); on phones the sheet scrolls the target above
  it.
- **The highlight** is an outline ring from the focus-ring token plus the popover's pointer
  arrow; no dimming overlay (it would read as modal). Never colour alone: the stop's text names
  the control.
- **Reduced motion:** no smooth scrolling, no ring pulse, no popover slide.
- axe checks on a stop and on the "How do I…" dialog, light and dark, desktop and phone.

## Phones

- Below the breakpoint, each stop is a bottom sheet (full width) instead of a side popover; the
  target is scrolled into view above it and ringed.
- The top bar's right-hand buttons wrap to a second row, but they're all present, so chapter 1
  targets the same controls. The Map's narrow toolbar is never a target.
- The Data Portal's columns stack, so the Preview stop scrolls down to it.

## Code shape and size

- The offer check and the Help items are in the initial bundle (small); the tour engine, its
  steps, the cards, and the "How do I…" list and its messages are lazy chunks, loaded on
  **Start tour**, on a Help item, or when the card is about to show (the card itself is small;
  _builder: decide whether the card goes in the initial chunk or loads at idle_).
- New code under `src/lib/tour/` (engine, steps, components) and `src/lib/help/` (the list).
- `data-tour` hooks on: the dashboard picker, the place bar's button, the dashboard ⋯ button,
  widget ⋯ buttons, Undo/Redo, Help, Add widget and its menu, the Data Portal heading, When,
  Where's Change, What, the preview, the action bar's Add button, the shared page's heading and
  Make a copy.

## Testing

- Unit: the step engine (skip rules, waiting steps, wandering off, resume, the viewer flow,
  the flags).
- Browser (Vitest): a stop's focus, Escape, Back/Next, announcements, and the offer card's
  buttons; a test per `data-tour` hook that the target exists where the step expects it.
- E2E (Playwright, all three engines; CI Firefox has no WebGL, so the Map-dependent bits follow
  the existing skips): chapter 1 + chapter 2 on the starter end to end (the copy is made, the
  widget lands, Undo removes it), on a desktop and a phone viewport; the viewer version and the
  offer after Make a copy; the Data Portal card; Help → each item; "How do I…" search; the flags
  surviving a reload; axe as above.
- Lighthouse: the starter's LCP is not worse than the current numbers
  (`docs/reference/lighthouse-2026-11-23.md`).

## DEFERRED.md entries this design adds

- **Guided walkthroughs for "How do I…" tasks** (option C): revisit if people still ask a task
  the written answer covers.
- **Server-synced "seen" flags**: revisit with server-synced preferences.
- **A tour of Analysis**: revisit when Release 3's Analysis view ships.

## DEFERRED.md entries this design touches

- "The welcome Note's bold 'Change place' must match the bar's button": new text uses button
  messages as parameters; the entry stays for the existing Note text unless the Note's line is
  rewritten the same way (see "The welcome Note").
- "The startup chain keeps LCP over 2.5 s on a throttled phone": untouched by design (the card
  shows after paint); re-measure.
- "Crossing the phone breakpoint mid-arrangement can slide widgets on a dashboard with a Note":
  the tour doesn't arrange widgets; the Note's extra line may change its phone rows (re-check).

## Left to the builder

Final wording of every stop and answer (checked against the audience); the bold-parameter
mechanism; whether the card is initial or idle-loaded; exact focus/description mechanics for
waiting stops (verified with screen readers); toast/card placement; the `data-tour` hook
names; how the engine listens for each waiting step's event.
