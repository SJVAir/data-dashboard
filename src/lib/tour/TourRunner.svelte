<script lang="ts">
	import { onMount, untrack } from "svelte";
	import { on } from "svelte/events";
	import { announce } from "$lib/a11y/announcer.svelte";
	import { lazyDialogOpen } from "$lib/components/dialogs/lazy.svelte";
	import { fullscreenOpen } from "$lib/layout/fullscreen-view.svelte";
	import { m } from "$lib/paraglide/messages.js";
	import { useApp } from "$lib/store/app.svelte";
	import { isActive, route } from "../../router";
	import { createTour, type FlowId, type Stop, type Tour, type TourEnv } from "./engine";
	import type { RouteKind } from "./events";
	import { markAnswered, markChapter2Done } from "./flags";
	import { onTour } from "./signals";
	import { targetSelector, type TargetId } from "./targets";
	import TourStop from "./TourStop.svelte";

	/**
	 * Runs one tour over the live page: turns the router, the DOM and app signals into the engine's
	 * env and events, and shows the current stop. Its state is only in memory (a reload ends it).
	 * `onend` is called once, when the tour ends.
	 */
	let { flow, onend }: { flow: FlowId; onend: () => void } = $props();

	const app = useApp();

	/** How long a paused state waits before showing (picking a type closes the Add widget menu
	 * just before the route changes, which isn't wandering off). */
	const PAUSE_DELAY_MS = 300;

	let tour: Tour = createTour(untrack(() => flow));
	/** The widget the last add produced (cleared when a tour starts). */
	let addedWidgetId: string | undefined;
	/** Where focus was when the tour started (it goes back there if the target is gone). */
	const startFocus =
		document.activeElement instanceof HTMLElement && document.activeElement !== document.body
			? document.activeElement
			: null;
	let finished = false;
	let lastRoute: RouteKind = untrack(routeKind);
	let menuOpen = false;
	let portalAnswered = false;
	let chapter2Marked = false;

	// What's shown: the stop and its target (or the paused state, pinned to Help), or nothing.
	let stop = $state.raw<Stop | null>(null);
	let anchor = $state.raw<HTMLElement | null>(null);
	let paused = $state(false);
	let canBack = $state(false);
	let canNext = $state(true);
	/** Whether a stop (or the paused state) is on screen. */
	let showing = $state(false);
	/**
	 * The stop showing now is the one shown before a wait (a dialog or fullscreen): it doesn't take
	 * focus or announce again.
	 */
	let restored = $state(false);
	/** The last shown stop's key (`TourStop`'s: id and step, or "paused"). */
	let lastKey: string | null = null;
	/** The last stop's target (the paused state's fallback anchor if Help isn't found). */
	let lastTarget: HTMLElement | null = null;
	let pauseTimer: ReturnType<typeof setTimeout> | undefined;

	function routeKind(): RouteKind {
		if (isActive("/") || isActive("/dashboards/:id")) return "dashboard";
		if (isActive("/shared/:token")) return "shared";
		if (
			isActive("/dashboards/:id/widgets/new") ||
			isActive("/dashboards/:id/widgets/:widgetId/edit") ||
			isActive("/data")
		) {
			return "portal";
		}
		return "other";
	}

	/** The first match of a target's hook. */
	function find(target: TargetId): HTMLElement | null {
		return document.querySelector<HTMLElement>(targetSelector(target, { addedWidgetId }));
	}

	/** On the page, rendered, and not inside an inert or hidden ancestor. */
	function exists(target: TargetId): boolean {
		const el = find(target);
		return !!el && el.getClientRects().length > 0 && !el.closest("[inert], [hidden]");
	}

	function env(): TourEnv {
		return {
			route: routeKind(),
			starter: app.current.isStarter,
			portalAction: exists("portal-save") ? "save" : "add",
			portalDownload: exists("portal-download"),
			portalHasWhen: exists("portal-when"),
			portalAddLabel: find("portal-add")?.textContent?.trim() ?? "",
			addedWidgetId,
			exists
		};
	}

	/**
	 * A dialog the person opened is up (not the stop), or a widget is fullscreen (it keeps Tab
	 * inside itself and takes the first Escape): the tour waits until it closes.
	 */
	function waiting(): boolean {
		// A dialog that loads on its first opening counts from the opening, before it's on the page.
		if (fullscreenOpen() || lazyDialogOpen()) return true;
		return !!document.querySelector(
			'[role="dialog"][data-state="open"]:not([data-tour-stop]), [role="alertdialog"][data-state="open"]'
		);
	}

	/** The stop's popover is open (a bits-ui escape layer; the phone sheet isn't one). */
	function stopLayerOpen(): boolean {
		return !!document.querySelector('[data-tour-stop][data-state="open"]');
	}

	/**
	 * Another bits-ui layer (menu, dialog, popover, select) is open and takes Escape first. bits-ui
	 * keeps its open escape layers in this global registry (shared across copies of the library).
	 */
	function otherLayersOpen(): boolean {
		const layers = (globalThis as { bitsEscapeLayers?: Map<unknown, unknown> }).bitsEscapeLayers;
		return (layers?.size ?? 0) > (stopLayerOpen() ? 1 : 0);
	}

	/**
	 * The key was pressed in the stop or on its highlighted target (or with nothing focused): only
	 * that Escape ends the tour, not one meant for another control on the page (a search box, a
	 * keyboard move).
	 */
	function fromStopOrTarget(event: Event): boolean {
		const from = event.target;
		if (!(from instanceof Element) || from === document.body) return true;
		if (from.closest("[data-tour-stop]")) return true;
		return !!anchor?.contains(from);
	}

	function sameStop(a: Stop | null, b: Stop | null): boolean {
		return JSON.stringify(a) === JSON.stringify(b);
	}

	/** Tells the tour the Add widget menu opened or closed (its trigger's `data-state`). */
	function watchMenu() {
		const open = find("add-widget")?.getAttribute("data-state") === "open";
		if (open === menuOpen) return;
		menuOpen = open;
		tour.handle({ kind: open ? "add-menu-open" : "add-menu-closed" }, env());
	}

	function remember(shown: Stop, e: TourEnv) {
		const flags = app.platform.tour;
		if (!portalAnswered && shown.id.startsWith("c2-") && e.route === "portal") {
			portalAnswered = true;
			flags.write(markAnswered(flags.read(), "portalOffer"));
		}
		if (!chapter2Marked && (shown.id === "c2-new-widget" || shown.id === "c2-direct")) {
			chapter2Marked = true;
			flags.write(markChapter2Done(flags.read()));
		}
	}

	/** Reads the page and the tour, and updates what's shown (only what changed). */
	function refresh() {
		if (finished) return;
		watchMenu();
		const status = tour.status();
		if (status === "ended") return finish(acting ? "done" : "quiet");
		if (status === "running") {
			clearTimeout(pauseTimer);
			pauseTimer = undefined;
			paused = false;
		} else if (!paused && pauseTimer === undefined) {
			// Shown after a moment, if still paused (a route change may resume it first).
			pauseTimer = setTimeout(() => {
				pauseTimer = undefined;
				if (tour.status() !== "paused") return;
				paused = true;
				refresh();
			}, PAUSE_DELAY_MS);
		}
		const e = env();
		let nextStop: Stop | null = null;
		let nextAnchor: HTMLElement | null = null;
		let nextShowing = false;
		if (waiting()) {
			// Nothing shows until the person's dialog (or the fullscreen widget) closes.
		} else if (paused) {
			// Pinned to Help; else the last stop's target; else a sheet with no anchor.
			nextStop = stop;
			nextAnchor = find("help") ?? (lastTarget?.isConnected ? lastTarget : null);
			nextShowing = true;
		} else if (status === "running") {
			// Null while running: the page isn't ready yet; a later change shows it.
			nextStop = tour.stop(e);
			nextAnchor = nextStop ? find(nextStop.target) : null;
			if (!nextAnchor) nextStop = null;
			if (nextStop) remember(nextStop, e);
			nextShowing = nextStop !== null;
		}
		if (nextShowing) {
			const key = paused ? "paused" : `${nextStop!.id}:${nextStop!.step}`;
			if (!showing) restored = key === lastKey;
			lastKey = key;
		}
		if (nextShowing && !paused) lastTarget = nextAnchor;
		if (!sameStop(stop, nextStop)) stop = nextStop;
		if (anchor !== nextAnchor) anchor = nextAnchor;
		if (showing !== nextShowing) showing = nextShowing;
		const back = !paused && nextStop !== null && tour.canBack(e);
		if (canBack !== back) canBack = back;
		const forward = !paused && nextStop !== null && tour.canNext(e);
		if (canNext !== forward) canNext = forward;
	}

	/** Re-reads the page at most once per frame (DOM changes come in bursts). */
	let frame = 0;
	function schedule() {
		if (frame || finished) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			refresh();
		});
	}

	/** Controls that can take focus (disabled ones are skipped by `focus()` itself). */
	const FOCUSABLE =
		'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

	/**
	 * Focuses `el`, or else its first descendant that takes focus (a group's button), and says
	 * whether focus landed. Some targets are sections or headings that can't take focus.
	 */
	function takeFocus(el: HTMLElement | null | undefined): boolean {
		if (!el?.isConnected) return false;
		for (const candidate of [el, ...el.querySelectorAll<HTMLElement>(FOCUSABLE)]) {
			candidate.focus({ preventScroll: true });
			if (document.activeElement === candidate) return true;
		}
		return false;
	}

	/**
	 * Ends the tour. How it ended decides focus:
	 * - "asked" (End tour, Escape, Not now) and "done" (Done, or Resume with nothing left): focus
	 *   to the current stop's target (or a control inside it) if still there, else where focus was
	 *   at the start, else Help (when that was a Help menu item that has closed, or the target
	 *   can't take focus). Only "asked" announces that the tour ended.
	 * - "quiet" (the tour ended itself: Save changes, Make a copy, an add, leaving a Done stop):
	 *   focus stays where the app put it (the saved widget, the copy), unless it was in the stop
	 *   or nowhere, when it goes where an asked end's would.
	 */
	function finish(how: "asked" | "done" | "quiet") {
		if (finished) return;
		finished = true;
		tour.end();
		clearTimeout(pauseTimer);
		cancelAnimationFrame(frame);
		const target = paused ? null : anchor;
		const active = document.activeElement;
		const lost =
			!active ||
			active === document.body ||
			!!document.querySelector("[data-tour-stop]")?.contains(active);
		stop = null;
		anchor = null;
		if (how !== "quiet" || lost) {
			for (const el of [target, startFocus, find("help")]) if (takeFocus(el)) break;
		}
		if (how === "asked") announce(m.tour_ended({ help: m.help_menu() }));
		onend();
	}

	/** Starts chapter 2 in place of this tour (Show me, Try again). */
	function startChapter2() {
		tour = createTour("chapter2");
		addedWidgetId = undefined;
		chapter2Marked = false;
		paused = false;
		refresh();
	}

	/** The person's own action on the stop (Next or Done, Back, Resume): its end isn't quiet. */
	let acting = false;
	function act(action: (e: TourEnv) => void) {
		acting = true;
		try {
			action(env());
			refresh();
		} finally {
			acting = false;
		}
	}

	// Route changes: the tour hears a change of route kind; any navigation re-reads the page.
	$effect(() => {
		void route.pathname;
		const kind = routeKind();
		untrack(() => {
			if (kind !== lastRoute) {
				lastRoute = kind;
				tour.handle({ kind: "route", route: kind }, env());
			}
			schedule();
		});
	});

	// A widget going fullscreen (or leaving it) and a dialog opening or closing: re-read now, not on
	// the next frame. A stop's popover marks every Escape handled (bits-ui's layer), so one still up
	// while a widget is fullscreen would swallow the Escape that exits it.
	$effect(() => {
		void fullscreenOpen();
		void lazyDialogOpen();
		untrack(refresh);
	});

	onMount(() => {
		const offSignals = onTour((event) => {
			if (event.kind === "widget-added") addedWidgetId = event.widgetId;
			tour.handle(event, env());
			refresh();
		});
		// Escape in the stop or on its target ends the tour, unless another menu or dialog, or a
		// fullscreen widget (the tour waits then, so no stop's layer marks the key handled), was
		// open to take it. That's checked before any handler runs: bits-ui's layers hear Escape one
		// after another, and a menu that closes on it leaves its layer before the stop's layer hears
		// the same key. The stop's own layer marks the key handled, so default-prevented counts
		// only without it.
		let othersOpen = false;
		const offCapture = on(
			window,
			"keydown",
			(event: KeyboardEvent) => {
				if (event.key === "Escape") othersOpen = fullscreenOpen() || otherLayersOpen();
			},
			{ capture: true }
		);
		const offKeys = on(window, "keydown", (event: KeyboardEvent) => {
			if (event.key !== "Escape" || othersOpen || !fromStopOrTarget(event)) return;
			if (!event.defaultPrevented || stopLayerOpen()) finish("asked");
		});
		// What the targets and dialogs need: nodes coming and going, open/closed state (bits-ui's
		// `data-state`, `<details open>`), and hiding (`hidden`, `inert`). Not `class`, which changes
		// constantly while a chart or map animates; a layout that hides a target by width alone
		// changes on resize.
		const observer = new MutationObserver(schedule);
		observer.observe(document.body, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ["data-state", "open", "hidden", "inert"]
		});
		const offResize = on(window, "resize", schedule);
		refresh();
		return () => {
			offSignals();
			offKeys();
			offCapture();
			offResize();
			observer.disconnect();
			cancelAnimationFrame(frame);
			clearTimeout(pauseTimer);
			finished = true;
		};
	});
</script>

{#if showing}
	<TourStop
		{stop}
		{anchor}
		status={paused ? "paused" : "running"}
		{canBack}
		{canNext}
		{restored}
		onnext={() => act((e) => tour.next(e))}
		onback={() => act((e) => tour.back(e))}
		onend={() => finish("asked")}
		onresume={() => {
			paused = false;
			act((e) => tour.resume(e));
		}}
		onshowme={startChapter2}
		onnotnow={() => finish("asked")}
		ontryagain={startChapter2}
	/>
{/if}
