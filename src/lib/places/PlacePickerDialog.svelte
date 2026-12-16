<script module lang="ts">
	/** How long a live-link lookup of "your location"'s region may take before it counts as failed. */
	const LOOKUP_TIMEOUT_MS = 20_000;
</script>

<script lang="ts">
	import { untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import { announce } from "$lib/a11y/announcer.svelte";
	import { placePicker } from "$lib/components/dialogs/lazy.svelte";
	import { Button } from "$lib/components/ui/button";
	import * as Dialog from "$lib/components/ui/dialog";
	import { onlyTracts } from "$lib/widgets/hpi-types";
	import { getMetadata, getResolvers, placeRegion } from "$lib/data";
	import type { CatalogEntry } from "$lib/data/metadata";
	import type { ChosenPlace, PlaceRef, WidgetDataConfig } from "$lib/data/schema";
	import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
	import { formatNumber } from "$lib/format";
	import { requestFocus } from "$lib/layout/focus-request.svelte";
	import { m } from "$lib/paraglide/messages.js";
	import { report } from "$lib/safety/report";
	import { useApp } from "$lib/store/app.svelte";
	import type { DocumentSession } from "$lib/store/document-session.svelte";
	import { calendarInput } from "$lib/calendars/input";
	import { isCalendarType } from "$lib/calendars/types";
	import { DEFAULT_LAYER } from "$lib/widgets/defaults";
	import { getWidgetType, placeLimit } from "$lib/widgets/registry";
	import { offersNow } from "$lib/widgets/time";
	import {
		nowInput,
		mainLayer,
		wherePurpose,
		widgetInputs,
		widgetPlaceKind
	} from "$lib/widgets/shared/input";
	import { pickedData, replacedMonitor } from "./apply";
	import type { PlaceDirectory } from "./directory";
	import { directoryFor, resolvePicks, type Resolvers } from "./host";
	import PlacePicker from "./PlacePicker.svelte";
	import { addRecent, readRecent } from "./recent";
	import { areasOnly, barChange, othersCount, widgetPlace } from "./replace";
	import { regionName as nameOf } from "./region-name";
	import { fromWhere, type PickerMode, type Picks } from "./selection";
	import { isPlaceRef, sameRef, type PlaceOption, type PointPlace } from "./types";

	const app = useApp();

	type Ready = {
		/** `null`: the dashboard's place (its "Change place" bar). */
		widgetId: string | null;
		directory: PlaceDirectory;
		resolvers: Resolvers;
		catalog: CatalogEntry[] | undefined;
		max: number;
		purpose: { dataset: string; entryType: string };
		mode: PickerMode;
		/**
		 * What the picker offers: areas only for a Chart or Table (decision 2), else the full Where;
		 * only monitors when it replaces a gone monitor (`gone`).
		 */
		offer: "where" | "areas" | "monitors";
		/** The widget's searched monitors no longer listed: the pick replaces the first one. */
		gone?: string[];
		initial: Picks;
		known: PlaceOption[];
		recent: PlaceOption[];
		/** The dashboard's place: how many widgets show other places ("Also change…"). */
		others: number;
		/** A pick for a copy: Done hands the place here and changes nothing. */
		pick: ((place: ChosenPlace) => void) | null;
	};

	let ready = $state.raw<Ready | null>(null);
	let content = $state<HTMLElement | null>(null);
	let phase = $state<"loading" | "failed" | "ready">("loading");
	/** A live-link Done looking up the region "your location" is saved as. */
	let lookup = $state<"idle" | "looking" | "failed">("idle");
	/** Kept mounted through the close animation; unmounted once closed. */
	let mounted = $state(false);
	/** The dashboard's place: also switch the widgets showing other places. */
	let alsoOthers = $state(false);
	/** The picks of a Done whose lookup failed, for Retry. */
	let pending: Picks | null = null;
	/** Counts Done presses, so only the latest one applies. */
	let doneRun = 0;
	/** This opening's work; aborted when the dialog closes. */
	let controller: AbortController | null = null;

	const showPicker = $derived(mounted && phase === "ready" && ready !== null);
	const failed = $derived(phase === "failed");

	const title = $derived(
		ready?.offer === "monitors"
			? m.get_data_monitors_dialog_title_single()
			: ready?.mode.kind === "multiple"
				? m.place_picker_dialog_title_multiple()
				: m.place_picker_dialog_title()
	);

	// Each opening starts fresh; closing aborts whatever it was doing.
	$effect(() => {
		const open = placePicker.open;
		void placePicker.opening;
		untrack(() => {
			controller?.abort();
			controller = null;
			if (!open) return;
			controller = new AbortController();
			mounted = true;
			void load(controller.signal);
		});
	});
	$effect(() => () => controller?.abort());

	/** The editable session and the widget in it, read when needed. */
	function find(): { session: DocumentSession; widget: WidgetInstance } | null {
		const session = app.current.session;
		const id = placePicker.widgetId;
		if (!session || session.readOnly || !id) return null;
		const widget = session.doc.body.widgets.find((w) => w.id === id);
		return widget ? { session, widget } : null;
	}

	/**
	 * The bar's dashboard and place, read when needed: the current editable session (the starter,
	 * or a dashboard with a bar).
	 */
	function findDashboard(): { session: DocumentSession; place: ChosenPlace } | null {
		const session = app.current.session;
		if (!session || session.readOnly || placePicker.widgetId !== null) return null;
		const bar = session.doc.body.placeBar;
		return bar ? { session, place: bar.place } : null;
	}

	/**
	 * The first widget the bar's change switches (at the bar's place), for a point's lookup on a
	 * live link (saved as its region, which a Chart or Table can show too).
	 */
	function firstSwitching(doc: Dashboard, place: ChosenPlace): WidgetInstance | undefined {
		return doc.body.widgets.find((w) => {
			const at = widgetPlace(w);
			return at !== null && at !== "mixed" && sameRef(at, place);
		});
	}

	function close(): void {
		placePicker.open = false;
	}

	async function load(signal: AbortSignal): Promise<void> {
		phase = "loading";
		ready = null;
		lookup = "idle";
		pending = null;
		alsoOthers = false;
		try {
			const metadata = getMetadata();
			const resolvers = getResolvers();
			const directory = directoryFor(metadata, resolvers.regions);
			const found = await metadata.catalog(signal);
			const catalog = found === "unavailable" ? undefined : found;
			if (signal.aborted) return;
			const pick = placePicker.pick;
			if (pick) {
				await loadPick({ directory, resolvers, catalog }, pick, signal);
				return;
			}
			if (placePicker.widgetId === null) {
				await loadDashboard({ directory, resolvers, catalog }, signal);
				return;
			}
			const target = find();
			const max = target ? placeLimit(getWidgetType(target.widget.type)) : 0;
			// A widget with no layers (a Note) has no Where.
			if (!target || max < 1 || target.widget.data.layers.length === 0) {
				close();
				return;
			}
			// A Forecast strip has no pollutant: its places are picked as PM2.5's are.
			const purpose = wherePurpose(target.widget.data, catalog);
			if (placePicker.monitor) {
				await loadMonitor({ directory, resolvers, catalog }, target.widget, purpose, signal);
				return;
			}
			const { entryType } = purpose;
			const initial = fromWhere(target.widget.data);
			const recentRefs = await readRecent(app.platform, app.space).catch((error: unknown) => {
				report(error);
				return [];
			});
			const picks = await resolvePicks(
				initial,
				recentRefs,
				{ directory, resolvers, entryType },
				signal
			);
			if (signal.aborted) return;
			ready = {
				widgetId: target.widget.id,
				directory,
				resolvers,
				catalog,
				max,
				purpose,
				mode: max > 1 ? { kind: "multiple", max } : { kind: "single" },
				offer: areasOnly(target.widget.type) ? "areas" : "where",
				others: 0,
				pick: null,
				...picks
			};
			phase = "ready";
		} catch (error) {
			if (signal.aborted) return;
			report(error);
			phase = "failed";
		}
	}

	/**
	 * Choose another for a widget's gone searched monitor: monitors only (those measuring its
	 * pollutant), one pick, which replaces the gone monitor.
	 */
	async function loadMonitor(
		ctx: Pick<Ready, "directory" | "resolvers" | "catalog">,
		widget: WidgetInstance,
		purpose: Ready["purpose"],
		signal: AbortSignal
	): Promise<void> {
		const listed = new Set((await getMetadata().monitors(signal)).map((mon) => mon.id));
		const saved = widget.data.layers.flatMap((l) => l.monitors ?? []);
		const gone = saved.filter((id) => !listed.has(id));
		const recentRefs = await readRecent(app.platform, app.space).catch((error: unknown) => {
			report(error);
			return [];
		});
		const picks = await resolvePicks(
			[],
			recentRefs,
			{ directory: ctx.directory, resolvers: ctx.resolvers, entryType: purpose.entryType },
			signal
		);
		if (signal.aborted) return;
		ready = {
			...ctx,
			widgetId: widget.id,
			max: 1,
			purpose,
			mode: { kind: "single" },
			offer: "monitors",
			gone,
			others: 0,
			pick: null,
			...picks
		};
		phase = "ready";
	}

	/** The dashboard's place: one place, picked as PM2.5's are (as a new widget's). */
	async function loadDashboard(
		ctx: Pick<Ready, "directory" | "resolvers" | "catalog">,
		signal: AbortSignal
	): Promise<void> {
		const target = findDashboard();
		if (!target) {
			close();
			return;
		}
		const entryType = DEFAULT_LAYER.entryType as string;
		const recentRefs = await readRecent(app.platform, app.space).catch((error: unknown) => {
			report(error);
			return [];
		});
		const picks = await resolvePicks(
			[target.place],
			recentRefs,
			{ directory: ctx.directory, resolvers: ctx.resolvers, entryType },
			signal
		);
		if (signal.aborted) return;
		ready = {
			...ctx,
			widgetId: null,
			max: 1,
			purpose: { dataset: DEFAULT_LAYER.dataset, entryType },
			mode: { kind: "single" },
			offer: "where",
			// The starter's widgets all show its place; only a copy can have others.
			others: app.current.isStarter ? 0 : othersCount(target.session.doc, target.place),
			pick: null,
			...picks
		};
		phase = "ready";
	}

	/** A pick for a copy: one place, picked as PM2.5's are, starting from nothing picked. */
	async function loadPick(
		ctx: Pick<Ready, "directory" | "resolvers" | "catalog">,
		pick: (place: ChosenPlace) => void,
		signal: AbortSignal
	): Promise<void> {
		const entryType = DEFAULT_LAYER.entryType as string;
		const recentRefs = await readRecent(app.platform, app.space).catch((error: unknown) => {
			report(error);
			return [];
		});
		const picks = await resolvePicks(
			[],
			recentRefs,
			{ directory: ctx.directory, resolvers: ctx.resolvers, entryType },
			signal
		);
		if (signal.aborted) return;
		ready = {
			...ctx,
			widgetId: null,
			max: 1,
			purpose: { dataset: DEFAULT_LAYER.dataset, entryType },
			mode: { kind: "single" },
			offer: "where",
			others: 0,
			pick,
			...picks
		};
		phase = "ready";
	}

	/**
	 * The data with its Where swapped for `point`, and no monitors: the lookup is of the point's
	 * region, never a monitor's.
	 */
	function withPoint(data: WidgetDataConfig, point: PointPlace): WidgetDataConfig {
		// eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped from the copy
		const { place, selection, layers, ...rest } = data;
		const bare = layers.map((l) => {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped from the copy
			const { monitors, monitorTypes, ...layer } = l;
			return layer;
		});
		return { ...rest, layers: bare, place: point };
	}

	/** Whether a widget of `type` is single-place: a picked place replaces its monitor. */
	function onePlace(type: string): boolean {
		return placeLimit(getWidgetType(type)) === 1;
	}

	/** Runs `lookup` with a signal that aborts with `signal` or after the timeout. */
	async function timedLookup<T>(
		signal: AbortSignal,
		lookup: (timed: AbortSignal) => Promise<T>
	): Promise<T> {
		const timed = new AbortController();
		const stop = () => timed.abort();
		signal.addEventListener("abort", stop, { once: true });
		const timer = setTimeout(stop, LOOKUP_TIMEOUT_MS);
		try {
			return await lookup(timed.signal);
		} finally {
			clearTimeout(timer);
			signal.removeEventListener("abort", stop);
		}
	}

	/** The region the widget would use for `point`, aborted with the dialog or after a timeout. */
	async function regionOf(
		ctx: Pick<Ready, "catalog">,
		widgetType: string,
		data: WidgetDataConfig,
		point: PointPlace,
		signal: AbortSignal
	): Promise<{ type: string; code: string } | null> {
		// A Neighborhood profile shows one tract: its point's region is that tract.
		if (onlyTracts(widgetType)) {
			const { tractAt } = await import("$lib/data/hpi-tract");
			return timedLookup(signal, async (timed) => {
				const code = await tractAt(point.lat, point.lon, timed);
				return code ? { type: "tract", code } : null;
			});
		}
		if (data.layers.length === 0) return null;
		// A widget with no main layer (a Forecast strip's) is looked up as a PM2.5 one at the place.
		const pointData = withPoint(data, point);
		const lookup = mainLayer(pointData, ctx.catalog)
			? pointData
			: { ...pointData, layers: [{ ...DEFAULT_LAYER }] };
		// A now tile reads the layer's hourly averages, not 30 days of them; a Map frames its places
		// the same way, with a range or not. A calendar reads one daily row per day.
		const type = getWidgetType(widgetType);
		const input = isCalendarType(widgetType)
			? calendarInput(lookup, ctx.catalog, widgetType)
			: type && offersNow(type)
				? nowInput(lookup, mainLayer(lookup, ctx.catalog))
				: widgetInputs({ type: widgetType, data: lookup }, ctx.catalog, widgetPlaceKind(lookup))
						.main;
		if (!input) return null;
		return timedLookup(signal, (timed) => placeRegion(input, timed));
	}

	async function done(picked: Picks): Promise<void> {
		if (ready?.offer === "monitors") {
			doneMonitor(ready, picked);
			return;
		}
		// This picker offers Where places only, never monitors.
		const picks = picked.filter(isPlaceRef);
		const ctx = ready;
		const signal = controller?.signal;
		if (!ctx || !signal || signal.aborted) return;
		const run = ++doneRun;
		const stale = () => signal.aborted || run !== doneRun;
		if (ctx.pick) {
			// The copy is the person's own and not shared yet: "your location" is kept as it is
			// (sharing swaps it for its region on the way out).
			const place = picks[0];
			void remember(picks);
			close();
			if (place && place.kind !== "default-place") ctx.pick(place);
			return;
		}
		if (ctx.widgetId === null) {
			await doneDashboard(ctx, picks, signal, stale);
			return;
		}
		const target = find();
		if (!target) {
			close();
			return;
		}
		pending = picks;
		// Read now, not at opening: a link turned on meanwhile counts. A live link without "Share my
		// exact location" gets the point's region.
		const state = app.sync?.states[target.session.doc.id];
		const liveLink = !!state?.shareToken && !state.shareExact;
		lookup = liveLink && picks[0]?.kind === "point" ? "looking" : "idle";
		let result: Awaited<ReturnType<typeof pickedData>>;
		try {
			result = await pickedData(target.widget.data, picks, {
				liveLink,
				onePlace: onePlace(target.widget.type),
				regionOf: (point) => regionOf(ctx, target.widget.type, target.widget.data, point, signal)
			});
		} catch {
			if (stale()) return;
			lookup = "failed";
			return;
		}
		if (stale()) return;
		const saved = result?.savedAsRegion ?? null;
		let regionName: string | null = null;
		if (saved) {
			regionName = await nameOf(ctx.resolvers.regions, saved, signal);
			if (stale()) return;
		}
		// Applied to the widget as it is now (an edit made meanwhile isn't undone).
		let applied = false;
		const latest = find();
		if (latest && result) {
			const final = saved ? [{ kind: "region" as const, ...saved }] : picks;
			const next = await pickedData(latest.widget.data, final, {
				liveLink: false,
				onePlace: onePlace(latest.widget.type),
				regionOf: async () => null
			});
			if (stale()) return;
			if (next) {
				latest.session.apply({
					op: "setWidgetData",
					target: { widgetId: latest.widget.id },
					from: latest.widget.data,
					to: next.data
				});
				applied = true;
			}
		}
		void remember(picks);
		close();
		// Said only when it was saved (an edit made meanwhile may already have made it so).
		if (applied && regionName) {
			const text = m.place_picker_saved_as_region({ region: regionName });
			toast(text);
			// The toast's own region is cut off by this dialog until it has gone.
			announce(text, { onlyInDialog: true });
		}
	}

	/** A monitor picked for a gone one: it replaces it in one undoable edit. */
	function doneMonitor(ctx: Ready, picked: Picks): void {
		const ref = picked.find((p) => p.kind === "monitor");
		const target = find();
		if (ref?.kind === "monitor" && target) {
			const next = replacedMonitor(
				target.widget.data,
				ctx.gone ?? [],
				ref.id,
				onePlace(target.widget.type)
			);
			if (next) {
				target.session.apply({
					op: "setWidgetData",
					target: { widgetId: target.widget.id },
					from: target.widget.data,
					to: next
				});
			}
			void remember([ref]);
		}
		close();
	}

	/**
	 * The bar's Done. On the starter: its place changes (every widget, no copy, no undo; a starter
	 * already handing off changes its copy). On a dashboard with a bar: the widgets at the bar's
	 * place (and, when asked, the others) switch in one undoable edit. A point on a live link
	 * without "Share my exact location" is saved as its region, looked up as the first switching
	 * widget reads it.
	 */
	async function doneDashboard(
		ctx: Ready,
		picks: PlaceRef[],
		signal: AbortSignal,
		stale: () => boolean
	): Promise<void> {
		const pick = picks[0];
		const target = findDashboard();
		if (!target || !pick || pick.kind === "default-place") {
			close();
			return;
		}
		if (app.current.isStarter) {
			void remember(picks);
			close();
			await app.changeStarterPlace(pick);
			return;
		}
		pending = picks;
		const { session } = target;
		const state = app.sync?.states[session.doc.id];
		const liveLink = !!state?.shareToken && !state.shareExact;
		let place: ChosenPlace = pick;
		let regionName: string | null = null;
		if (liveLink && pick.kind === "point") {
			lookup = "looking";
			const widget = firstSwitching(session.doc, target.place);
			let region: { type: string; code: string } | null;
			try {
				region = widget ? await regionOf(ctx, widget.type, widget.data, pick, signal) : null;
			} catch {
				// Failed or aborted: Retry offers another try.
				region = null;
			}
			if (stale()) return;
			if (!region) {
				lookup = "failed";
				return;
			}
			place = { kind: "region", type: region.type, code: region.code };
			regionName = await nameOf(ctx.resolvers.regions, region, signal);
			if (stale()) return;
		}
		// Applied to the dashboard as it is now (an edit made meanwhile isn't undone).
		let applied = false;
		const latest = findDashboard();
		if (latest && !app.current.isStarter) {
			const change = barChange(latest.session.doc, place, { others: alsoOthers });
			if (change) {
				latest.session.apply(change);
				applied = true;
			}
		}
		void remember(picks);
		close();
		if (applied && regionName) {
			const text = m.place_picker_saved_as_region({ region: regionName });
			toast(text);
			announce(text, { onlyInDialog: true });
		}
	}

	/** Adds the picks to Recent, the first newest ("your location" never is). */
	async function remember(picks: Picks): Promise<void> {
		try {
			for (const ref of [...picks].reverse()) await addRecent(app.platform, app.space, ref);
		} catch (error) {
			report(error);
		}
	}

	function retry(): void {
		if (pending) void done(pending);
	}

	/** The search box when the picker is already shown; else the dialog, until the picker focuses it. */
	function onOpenAutoFocus(event: Event): void {
		event.preventDefault();
		(content?.querySelector<HTMLElement>("[role=combobox]") ?? content)?.focus();
	}

	function onCloseAutoFocus(event: Event): void {
		event.preventDefault();
		const opener = placePicker.opener;
		if (opener?.isConnected) opener.focus();
		else if (placePicker.widgetId) requestFocus({ kind: "title", id: placePicker.widgetId });
	}
</script>

<Dialog.Root
	bind:open={placePicker.open}
	onOpenChangeComplete={(open) => {
		if (!open) mounted = false;
	}}
>
	<Dialog.Content
		bind:ref={content}
		tabindex={-1}
		data-place-picker-dialog
		class="flex max-h-[85dvh] flex-col overflow-y-auto max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0 sm:max-w-lg"
		{onOpenAutoFocus}
		{onCloseAutoFocus}
	>
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			<!-- A live-link Done's lookup: rendered empty first, so its messages are announced. -->
			<div class="flex flex-wrap items-center gap-2 text-sm">
				<p role="status">
					{#if lookup === "looking"}{m.place_picker_dialog_looking_up()}{:else if lookup === "failed"}{m.place_picker_dialog_lookup_failed()}{/if}
				</p>
				{#if lookup === "failed"}
					<Button variant="outline" size="xs" onclick={retry}>{m.place_picker_retry()}</Button>
				{/if}
			</div>
		</Dialog.Header>
		{#if showPicker && ready}
			{#if ready.widgetId === null && ready.others > 0}
				<!-- Before the search: a single pick is Done, so this is set first. -->
				<label class="flex items-center gap-2 text-sm">
					<input type="checkbox" bind:checked={alsoOthers} class="accent-primary size-4 shrink-0" />
					{m.place_picker_also_change({
						count: formatNumber(ready.others),
						countValue: ready.others
					})}
				</label>
			{/if}
			<PlacePicker
				directory={ready.directory}
				purpose={ready.purpose}
				mode={ready.mode}
				offer={ready.offer}
				initial={ready.initial}
				known={ready.known}
				recent={ready.recent}
				locate={(signal) => app.platform.geolocation.locate(signal)}
				pointKeys={(lat, lon, signal) => ready!.resolvers.points.keys(lat, lon, signal)}
				ondone={(picks) => void done(picks)}
				oncancel={close}
			/>
		{/if}
		<!-- One persistent status for loading and failure, so either is announced. -->
		<div class={["flex flex-wrap items-center gap-2 text-sm", showPicker && "sr-only"]}>
			<p role="status" data-place-picker-load-status class={[!failed && "text-muted-foreground"]}>
				{#if failed}{m.place_picker_dialog_failed()}{:else if !showPicker}{placePicker.monitor
						? m.get_data_monitors_dialog_loading()
						: m.place_picker_dialog_loading()}{/if}
			</p>
			{#if failed}
				<Button
					variant="outline"
					size="xs"
					onclick={() => controller && void load(controller.signal)}
				>
					{m.place_picker_retry()}
				</Button>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
