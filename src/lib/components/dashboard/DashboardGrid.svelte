<script lang="ts">
	import { getContext, onDestroy, setContext, untrack } from "svelte";
	import { on } from "svelte/events";
	import { MediaQuery } from "svelte/reactivity";
	import { toast } from "svelte-sonner";
	import { announce } from "$lib/a11y/announcer.svelte";
	import { dashboardActions } from "$lib/actions/dashboard";
	import { historyActions } from "$lib/actions/global";
	import { menuScope } from "$lib/actions/scope";
	import type { MenuProvider } from "$lib/actions/types";
	import { widgetTitle } from "$lib/actions/widget";
	import ContextMenuHost from "$lib/components/menu/ContextMenuHost.svelte";
	import { m } from "$lib/paraglide/messages.js";
	import type { Dashboard, Rect } from "$lib/documents/schema";
	import {
		ARRANGEMENT_KEY,
		ARRANGEMENT_PROBE_KEY,
		Arrangement
	} from "$lib/layout/arrangement.svelte";
	import { GRID_COLUMNS, PHONE_QUERY } from "$lib/layout/config";
	import { Flip, flipRect } from "$lib/layout/flip";
	import { requestFocus } from "$lib/layout/focus-request.svelte";
	import {
		checkDeepLink,
		exitPlan,
		FULLSCREEN_PARAM,
		FULLSCREEN_STATE,
		fullscreenId
	} from "$lib/layout/fullscreen";
	import { holdFullscreen } from "$lib/layout/fullscreen-view.svelte";
	import { shownLayout } from "$lib/layout/items";
	import { PHONE_FIT_KEY, PhoneFit } from "$lib/layout/phone-fit.svelte";
	import { taskbarWidgets } from "$lib/layout/windowing";
	import { loadLazy } from "$lib/safety/lazy";
	import { STARTER_ID } from "$lib/starter/starter";
	import { watchesThresholds } from "$lib/thresholds/watched";
	import { useApp } from "$lib/store/app.svelte";
	import {
		TILE_OPTIONS_KEY,
		TILE_OPTIONS_PROBE_KEY,
		ViewerChanges,
		type TileOptionsContext
	} from "$lib/widgets/shared/tile-options.svelte";
	import { navigate, route } from "../../../router";
	import AddWidgetButton from "./AddWidgetButton.svelte";
	import BasedOnLine from "./BasedOnLine.svelte";
	import { publishDashboardMenu } from "./dashboard-menu.svelte";
	import EmptyState from "./EmptyState.svelte";
	import PlaceBar from "./PlaceBar.svelte";
	import Taskbar from "./Taskbar.svelte";
	import WidgetFrame from "./WidgetFrame.svelte";

	let {
		view,
		viewerChanges
	}: {
		/**
		 * View mode: show this document read-only (someone else's, on the shared page), ignoring
		 * the app's current dashboard. Nothing arranges, and the only action is Fullscreen.
		 */
		view?: Dashboard;
		/** View mode: where the viewer's tile changes are held for the visit (the page owns it). */
		viewerChanges?: ViewerChanges;
	} = $props();

	const app = useApp();
	const dashboard = dashboardActions(app);
	const history = historyActions(app);
	// Not bubbled: a widget's menu lists only its own actions.
	const actions: MenuProvider = (ctx) => [...dashboard(ctx), ...history(ctx)];

	// In view mode there's no session: the document is shown, never edited.
	const session = $derived(view ? null : app.current.session);
	const editable = $derived(session && !session.readOnly ? session : null);
	// An "unkept" session is valid, only read-only: its tiles are shown the way a view's are.
	const unkept = $derived(session?.readOnly === "unkept" ? session : null);
	/** Shown read-only: someone else's document, or one's own that couldn't be backed up first. */
	const viewing = $derived(!!view || !!unkept);
	/** The document whose widgets are shown: the view's, or the session's (editable or unkept). */
	const doc = $derived(view ?? editable?.doc ?? unkept?.doc ?? null);
	/** The shown widgets, read by its frames and taskbar in place of the app's session. */
	const viewWidgets = $derived(viewing && doc ? () => doc.body.widgets : undefined);

	// A tile's own changes (the Map's toolbar): saved with undo on an editable dashboard, held for
	// the visit on a read-only view. One stable object with getters, read once by each widget.
	// A read-only "unkept" session (its tiles shown read-only) gets its own per session id.
	const unkeptId = $derived(unkept ? unkept.doc.id : null);
	// Made here only when the page passes none (a view) or for an unkept session.
	const ownChangesFor = $derived(view ? (viewerChanges ? null : "view") : unkeptId);
	const ownChanges = $derived(ownChangesFor ? new ViewerChanges() : null);
	const shownChanges = $derived(view && viewerChanges ? viewerChanges : ownChanges);
	const tileOptionsContext = {
		get mode() {
			return shownChanges ? "view" : "edit";
		},
		get changes() {
			return shownChanges;
		},
		session: () => app.current.session
	} as TileOptionsContext;
	setContext(TILE_OPTIONS_KEY, tileOptionsContext);
	getContext<((ctx: TileOptionsContext) => void) | undefined>(TILE_OPTIONS_PROBE_KEY)?.(
		tileOptionsContext
	);
	// A live update: held changes for widgets no longer shown are forgotten.
	$effect(() => {
		const changes = shownChanges;
		const shownDoc = doc ?? session?.doc;
		if (changes && shownDoc) untrack(() => changes.prune(shownDoc));
	});

	// The threshold watcher (its own chunk), loaded once some widget has an alert level. It runs
	// here, not in the tiles, since minimized widgets aren't on the grid.
	// Once loaded for a dashboard it stays while that dashboard is shown, so it sees its last
	// watched widget go (and drops its "last told").
	let watchedDoc = $state<string | null>(null);
	const anyWatched = $derived(!!doc?.body.widgets.some(watchesThresholds));
	$effect.pre(() => {
		if (doc && anyWatched) watchedDoc = doc.id;
	});
	const watching = $derived(!!doc && (anyWatched || watchedDoc === doc.id));
	// One load shared; a failed one isn't kept (the next showing tries again), and a chunk that's
	// gone offers a reload (`loadLazy`).
	let watcherModule: Promise<typeof import("$lib/thresholds/ThresholdWatcher.svelte")> | undefined;
	const loadWatcher = () =>
		(watcherModule ??= loadLazy(() => import("$lib/thresholds/ThresholdWatcher.svelte")).catch(
			(error: unknown) => {
				watcherModule = undefined;
				throw error;
			}
		));

	const phone = new MediaQuery(PHONE_QUERY);
	// On a phone a Note grows to fit its text (its frame reports the rows): display only. A
	// phone resize grows from those rows.
	const phoneFit = new PhoneFit();
	setContext(PHONE_FIT_KEY, phoneFit);
	// The active widget's title, kept from pickup on: when it goes, it's no longer in the document.
	let activeTitle = "";
	const arrangement = new Arrangement(
		() => editable,
		() => (phone.current ? 1 : GRID_COLUMNS),
		{
			onGone: () => announce(m.layout_gone({ title: activeTitle })),
			span: (id, h) => phoneFit.span(id, h)
		}
	);
	setContext(ARRANGEMENT_KEY, arrangement);
	getContext<((arrangement: Arrangement) => void) | undefined>(ARRANGEMENT_PROBE_KEY)?.(
		arrangement
	);
	onDestroy(() => arrangement.dispose());

	// The shown (tidied) layout, always in desktop coordinates and in reading order, so the
	// single-column layout and the tab order follow it.
	const shown = $derived(doc ? shownLayout(doc.body.widgets) : []);
	const byId = $derived(new Map(doc?.body.widgets.map((w) => [w.id, w]) ?? []));
	// Each widget's place: the arrangement's preview while one is in progress, else the shown
	// layout. On a phone each widget is placed on explicit rows (its height, or a Note's rows
	// for its text, in the placed layout's reading order), so the drop target can overlay a slot
	// without moving the others.
	const places = $derived.by(() => {
		// Rebuilt whole on every change, never mutated after.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const out = new Map<string, { rect: Rect; phoneRow: number; phoneSpan: number }>();
		let phoneRow = 0;
		// The phone query is read only while some Note has rows: otherwise crossing the breakpoint
		// would re-render the grid on the new layout, using up the FLIP's breakpoint jump before
		// the next real change (which would then slide everything).
		const fitting = phoneFit.size > 0 && phone.current;
		for (const item of arrangement.preview ?? shown) {
			const phoneSpan = fitting ? phoneFit.span(item.id, item.rect.h) : item.rect.h;
			out.set(item.id, { rect: item.rect, phoneRow, phoneSpan });
			phoneRow += phoneSpan;
		}
		return out;
	});
	// The DOM keeps the shown layout's order while arranging (only the places change): moving
	// the focused widget's element would drop its focus. It reorders once the drop lands.
	const placed = $derived(
		shown.flatMap((item) => {
			const widget = byId.get(item.id);
			const place = places.get(item.id);
			return widget && place ? [{ widget, ...place }] : [];
		})
	);
	const minimized = $derived(doc ? taskbarWidgets(doc.body.widgets) : []);
	const active = $derived(arrangement.active);
	const target = $derived(active ? placed.find((p) => p.widget.id === active.id) : undefined);

	$effect.pre(() => {
		const widget = active && byId.get(active.id);
		if (widget) activeTitle = widgetTitle(widget);
	});

	// Widgets that change place or size animate there (FLIP), except one the pointer is moving
	// (it follows the pointer; a pointer resize animates each snap).
	let grid = $state<HTMLElement | null>(null);
	const flip = new Flip();
	// The widget being arranged, kept for the update that ends it (a cancel resizes it back).
	let arranged: string | null = null;
	// A Note growing to fit its text isn't a move: the widgets it pushes down jump, not slide.
	let fitVersion = 0;
	$effect.pre(() => {
		void placed;
		untrack(() => {
			// Only on a phone: a change seen late (a Note's rows cleared on leaving the phone
			// width) must not make a desktop move jump.
			const fitted = arrangement.columns === 1 && phoneFit.version !== fitVersion;
			fitVersion = phoneFit.version;
			flip.measure(grid, arrangement.columns, fitted);
		});
	});
	$effect(() => {
		void placed;
		untrack(() => {
			const a = arrangement.active;
			const skip = a && a.input !== "keyboard" && a.mode === "move" ? a.id : null;
			flip.play(grid, { skip, sized: a?.id ?? arranged });
			arranged = a?.id ?? null;
		});
	});

	// Fullscreen: `?widget=<id>` on this page's own URL. A view, never an edit.
	const requested = $derived.by(() => {
		// Read raw from the URL; the router's search is the reactive trigger.
		void route.search;
		return fullscreenId(location.search);
	});
	// The session is this page's: the dashboard in the route, or on `/` the starter or its copy.
	// Until then a previous page's session may still be current, and isn't checked against.
	const loaded = $derived.by(() => {
		if (view) return true;
		if (!session) return false;
		const id = route.params.id;
		if (id) return session.doc.id === id;
		return app.current.isStarter || session.doc.copiedFrom === STARTER_ID;
	});
	const check = $derived(
		requested
			? checkDeepLink(
					view
						? { doc: view, readOnly: false }
						: unkept
							? { doc: unkept.doc, readOnly: false }
							: session,
					loaded,
					requested
				)
			: null
	);
	const shownId = $derived(check === "show" ? requested : null);
	const shownWidget = $derived(shownId ? byId.get(shownId) : undefined);

	// The top bar's ⋯ opens this dashboard's menu: published once there's a session (not in a view).
	$effect(() => {
		if (view || !session) return;
		return publishDashboardMenu(actions, () => !!shownId);
	});

	/** This page's path, without the query (so without `widget`). */
	const here = () => route.pathname as "/";

	/** Opened here (not a deep link's page load, which isn't announced). */
	function openFullscreen(id: string): void {
		if (arrangement.active) arrangement.cancel();
		if (requested === id) return;
		const widget = byId.get(id);
		if (widget) announce(m.widget_fullscreen_entered({ title: widgetTitle(widget) }));
		void navigate(here(), {
			search: { [FULLSCREEN_PARAM]: id },
			state: FULLSCREEN_STATE,
			scrollToTop: false
		});
	}

	// The `widget` this page is leaving (until the URL drops it), so it's left only once.
	let leaving: string | null = null;
	$effect(() => {
		if (requested !== leaving) leaving = null;
	});

	/** Back if this page pushed the entry, else replace it without `widget`. */
	function exitFullscreen(): void {
		if (!requested || leaving === requested) return;
		leaving = requested;
		if (exitPlan(route.state).kind === "back") window.history.back();
		else void navigate(here(), { replace: true, scrollToTop: false });
	}

	// A link to a widget that isn't here, or one deleted in another tab: leave, with a notice. (This
	// tab's own Delete leaves first, so it gets only its own toast.) On a read-only page (no widgets
	// shown) it's dropped silently.
	$effect(() => {
		const result = check;
		const id = requested;
		if (result !== "missing" && result !== "read-only") return;
		untrack(() => {
			if (leaving === id) return;
			exitFullscreen();
			if (result === "missing") toast(m.fullscreen_widget_missing());
		});
	});

	// Where a fullscreen widget starts: the dashboard area's top (notice bars can move it), or
	// once the page is scrolled past that, the bottom of the top bar, which stays on screen.
	let root = $state<HTMLElement | null>(null);
	function measureTop(): void {
		if (!root) return;
		const area = root.closest("main") ?? root;
		// Where the bar is (or is about to be) held: its own place, or the viewport's top.
		const bar = document.querySelector("[data-top-bar]")?.getBoundingClientRect();
		const barBottom = bar ? Math.max(0, bar.top) + bar.height : 0;
		const top = Math.max(barBottom, area.getBoundingClientRect().top);
		root.style.setProperty("--fullscreen-top", `${top}px`);
	}
	$effect(() => {
		if (!shownId) return;
		return holdFullscreen();
	});
	$effect(() => {
		if (!shownId || !root) return;
		const area = root.closest("main") ?? root;
		const observer = new ResizeObserver(measureTop);
		for (const el of area.parentElement?.children ?? []) if (el !== area) observer.observe(el);
		const offs = [on(window, "scroll", measureTop), on(window, "resize", measureTop)];
		return () => {
			observer.disconnect();
			for (const off of offs) off();
		};
	});

	const frameOf = (id: string | null) =>
		id ? (root?.querySelector<HTMLElement>(`[data-flip-id="${CSS.escape(id)}"]`) ?? null) : null;

	// Entering and leaving fullscreen: grow from (or shrink back to) the grid cell, then move
	// focus to the title bar, or on leaving to the taskbar item of a minimized widget.
	let lastShown: string | null = null;
	// Whether the shown widget was minimized, and whether focus was in its frame, before an update
	// (another tab's minimize or restore moves it to the other frame, so it's mounted again).
	let lastMinimized = false;
	let focusWasIn = false;
	// Boxes measured before the DOM update and read once after it: not state.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const from = new Map<string, DOMRect>();
	$effect.pre(() => {
		const next = shownId;
		void shownWidget?.minimized;
		untrack(() => {
			from.clear();
			const el = frameOf(lastShown);
			focusWasIn = !!el && el.contains(document.activeElement);
			if (next === lastShown) return;
			for (const id of [lastShown, next]) {
				const el = frameOf(id);
				if (id && el) from.set(id, el.getBoundingClientRect());
			}
		});
	});
	$effect(() => {
		const next = shownId;
		const nowMinimized = !!shownWidget?.minimized;
		untrack(() => {
			const prev = lastShown;
			const moved = nowMinimized !== lastMinimized;
			lastMinimized = nowMinimized;
			if (next === prev) {
				// Moved to the other frame: put focus back in it.
				if (next && moved && focusWasIn) requestFocus({ kind: "title", id: next });
				return;
			}
			lastShown = next;
			if (next) measureTop();
			for (const [id, rect] of from) {
				const el = frameOf(id);
				if (el) flipRect(el, rect);
			}
			from.clear();
			if (next) requestFocus({ kind: "title", id: next });
			// Not when the route has moved on to another dashboard (it isn't this page's widget).
			else if (prev && loaded) {
				const widget = byId.get(prev);
				if (widget) requestFocus({ kind: widget.minimized ? "taskbar" : "title", id: prev });
			}
		});
	});
</script>

{#if view || session}
	<ContextMenuHost>
		<!-- In view mode the dashboard has no actions (its widgets' Fullscreen is their own). -->
		<div
			bind:this={root}
			class="flex min-h-full flex-col gap-4 p-4"
			{@attach view ? undefined : menuScope(actions)}
		>
			{#if !view}
				<BasedOnLine inert={!!shownId} />
			{/if}
			{#if session?.readOnly}
				<p role="status" class="bg-muted rounded-lg px-4 py-2 text-sm">
					{session.readOnly === "newer"
						? m.doc_readonly_newer()
						: session.readOnly === "unkept"
							? m.doc_readonly_unkept()
							: m.doc_readonly_invalid()}
				</p>
			{/if}
			<!-- A newer or invalid read-only document may not be valid, so its widgets aren't rendered. -->
			{#if !session?.readOnly || unkept}
				<!-- "Showing … · Change place": the starter's, and its copies'. A view only shows it. -->
				{#if doc}
					<PlaceBar {doc} editable={!viewing && !!editable} inert={!!shownId} />
				{/if}
				{#if doc && watching}
					{#await loadWatcher() then { default: ThresholdWatcher }}
						{#key doc.id}
							<ThresholdWatcher docId={doc.id} widgets={doc.body.widgets} space={app.space} />
						{/key}
					{:catch}
						<!-- Nothing: `loadLazy` has offered a reload. -->
					{/await}
				{/if}
				{#if placed.length === 0}
					<div class="contents" inert={!!shownId}>
						<EmptyState allMinimized={minimized.length > 0} readOnly={viewing} />
						<Taskbar
							widgets={minimized}
							onfullscreen={openFullscreen}
							readOnly={viewing}
							{viewWidgets}
						/>
					</div>
				{:else}
					<div
						bind:this={grid}
						class="grid auto-rows-[var(--grid-row-height)] grid-cols-1 gap-(--grid-gap) md:grid-cols-[repeat(12,minmax(0,1fr))]"
					>
						{#each placed as { widget, rect, phoneRow, phoneSpan } (widget.id)}
							<WidgetFrame
								{widget}
								{rect}
								{phoneRow}
								{phoneSpan}
								fullscreen={widget.id === shownId}
								inert={!!shownId && widget.id !== shownId}
								readOnly={viewing}
								{viewWidgets}
								onfullscreen={() => openFullscreen(widget.id)}
								onexit={exitFullscreen}
							/>
						{/each}
						{#if target}
							<!-- Where the active widget will land: an outline, not a tint. -->
							<div
								aria-hidden="true"
								data-testid="drop-target"
								class="border-ring pointer-events-none [grid-column:1/-1] [grid-row:var(--frame-prow)] rounded-lg border-2 border-dashed md:[grid-column:var(--frame-col)] md:[grid-row:var(--frame-row)]"
								style:--frame-col="{target.rect.x + 1} / span {target.rect.w}"
								style:--frame-row="{target.rect.y + 1} / span {target.rect.h}"
								style:--frame-prow="{target.phoneRow + 1} / span {target.phoneSpan}"
							></div>
						{/if}
					</div>
					{#if !viewing}
						<div inert={!!shownId}>
							<AddWidgetButton />
						</div>
					{/if}
					<div class="contents" inert={!!shownId}>
						<Taskbar
							widgets={minimized}
							onfullscreen={openFullscreen}
							readOnly={viewing}
							{viewWidgets}
						/>
					</div>
				{/if}
				<!-- A minimized widget has no frame in the grid to lift, so it gets its own. It's an
				     each item, like the grid's frames, so while the frame is torn down (Chromium fires
				     blur then, when it has focus) it still has its widget. -->
				{#each shownWidget?.minimized ? [shownWidget] : [] as lifted (lifted.id)}
					<WidgetFrame
						widget={lifted}
						rect={lifted.rect}
						phoneRow={0}
						fullscreen={true}
						readOnly={viewing}
						{viewWidgets}
						onfullscreen={() => {}}
						onexit={exitFullscreen}
					/>
				{/each}
			{/if}
		</div>
	</ContextMenuHost>
{/if}
