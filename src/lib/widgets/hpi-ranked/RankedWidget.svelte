<script lang="ts">
	import type { HPIMeta } from "@sjvair/sdk";
	import { getContext, untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import { openPlacePicker } from "$lib/components/dialogs/lazy.svelte";
	import { Button } from "$lib/components/ui/button";
	import { getMetadata, getResolvers } from "$lib/data";
	import { hpiMeta } from "$lib/data/hpi-meta";
	import { hpiTractsIn, withinMode, type TractsIn } from "$lib/data/hpi-tracts";
	import type { CatalogEntry } from "$lib/data/metadata";
	import type { QueryState } from "$lib/data/types";
	import type { WidgetInstance } from "$lib/documents/schema";
	import { formatList, formatNumber } from "$lib/format";
	import {
		defaultSort,
		rankedColumns,
		rankedCounts,
		rankedRows,
		type RankedSort
	} from "$lib/hpi/ranked";
	import { m } from "$lib/paraglide/messages.js";
	import { fromWhere } from "$lib/places/selection";
	import { report } from "$lib/safety/report";
	import { useApp } from "$lib/store/app.svelte";
	import { HPI } from "../hpi-types";
	import { openProfile } from "../shared/hpi-hand-off";
	import HpiCredit from "../shared/HpiCredit.svelte";
	import {
		changeTileOptions,
		isPreview,
		tileOptions,
		useTileOptions
	} from "../shared/tile-options.svelte";
	import { PLACE_VIEWER_KEY, type PlaceViewer } from "../shared/viewer";
	import WidgetSkeleton from "../shared/WidgetSkeleton.svelte";
	import WidgetState from "../shared/WidgetState.svelte";
	import { setGeneratedTitle } from "../titles.svelte";
	import { rankedOptions } from "./options";
	import LeastHealthySwitch from "./LeastHealthySwitch.svelte";
	import RankedTable from "./RankedTable.svelte";

	let { widget }: { widget: WidgetInstance } = $props();

	const app = useApp();
	/** Where the switch's changes go: saved (edit), held for the visit (view) or the draft. */
	const tileOptionsContext = useTileOptions();
	/** The Data Portal's preview (or no context): tract names don't open profiles (D23). */
	const preview = isPreview(tileOptionsContext);
	const editable = $derived(!!app.current.session && !app.current.session.readOnly);
	const viewer = getContext<PlaceViewer | undefined>(PLACE_VIEWER_KEY) ?? "owner";

	type Area = { type: string; code: string };

	/** The chosen areas (a Chart's `place` or `selection`); none is every Valley tract. */
	const areas = $derived<Area[]>(
		fromWhere(widget.data).flatMap((p) =>
			p.kind === "region" ? [{ type: p.type, code: p.code }] : []
		)
	);
	const areasKey = $derived(JSON.stringify(areas));
	/**
	 * A school or point (which the Data Portal turns into its area): not an area, so it lists
	 * nothing and says so, never every Valley tract.
	 */
	const notArea = $derived.by(() => {
		const place = widget.data.place;
		return place?.kind === "location" || place?.kind === "point" ? place : null;
	});
	const notAreaKey = $derived(JSON.stringify(notArea));
	/** The school's or point's name; `undefined` while resolving. */
	let notAreaName = $state.raw<string | undefined>();
	/** The chosen HPI fields, in column order. */
	const fields = $derived(
		widget.data.layers.flatMap((l) => (l.dataset === HPI && l.entryType ? [l.entryType] : []))
	);
	const leastHealthyOnly = $derived(
		rankedOptions(tileOptions(tileOptionsContext, widget)).leastHealthyOnly
	);

	/** Meta and the catalog: what the columns are made from. */
	let base = $state.raw<{ meta: HPIMeta; catalog: CatalogEntry[] } | undefined>();
	/** The listed tracts; `undefined` while loading. */
	let listed = $state.raw<TractsIn | undefined>();
	/** The areas' names, by `type:code` (the code when the resolver has none); `undefined` while resolving. */
	let names = $state.raw<Map<string, string> | undefined>();
	/** Failures (meta or the catalog; a list), wrapped so any rejection value counts. */
	let baseFailure = $state.raw<{ error: unknown } | null>(null);
	let listFailure = $state.raw<{ error: unknown } | null>(null);
	const failure = $derived(baseFailure ?? listFailure);
	let tries = $state(0);

	const areaKey = (area: Area) => `${area.type}:${area.code}`;

	$effect(() => {
		void tries;
		const abort = new AbortController();
		const { signal } = abort;
		base = undefined;
		baseFailure = null;
		Promise.all([hpiMeta(signal), getMetadata().catalog(signal)])
			.then(([meta, catalog]) => {
				if (signal.aborted) return;
				if (catalog === "unavailable") throw new Error("The dataset catalog is unavailable");
				base = { meta, catalog };
			})
			.catch((error: unknown) => {
				if (!signal.aborted) baseFailure = { error };
			});
		return () => abort.abort();
	});

	// A new area set or switch: a new list, and the old request is abandoned (a stale answer never
	// replaces a newer one).
	$effect(() => {
		void areasKey;
		void leastHealthyOnly;
		void tries;
		void notAreaKey;
		const list = untrack(() => areas);
		const only = untrack(() => leastHealthyOnly);
		const abort = new AbortController();
		const { signal } = abort;
		listed = undefined;
		listFailure = null;
		if (untrack(() => notArea)) return;
		hpiTractsIn(list, only, signal)
			.then((found) => {
				if (!signal.aborted) listed = found;
			})
			.catch((error: unknown) => {
				if (!signal.aborted) listFailure = { error };
			});
		return () => abort.abort();
	});

	$effect(() => {
		void areasKey;
		const list = untrack(() => areas);
		const abort = new AbortController();
		const { signal } = abort;
		names = undefined;
		Promise.all(
			list.map(async (area) => {
				const found = await getResolvers()
					.regions.resolve(area.type, area.code, signal)
					.catch(() => null);
				return [areaKey(area), found && found !== "unsupported" ? found.name : area.code] as const;
			})
		).then((pairs) => {
			if (!signal.aborted) names = new Map(pairs);
		});
		return () => abort.abort();
	});

	$effect(() => {
		void notAreaKey;
		const place = untrack(() => notArea);
		const abort = new AbortController();
		const { signal } = abort;
		notAreaName = undefined;
		if (!place) return;
		if (place.kind === "point") {
			notAreaName =
				place.label ??
				(viewer === "shared" ? m.hpi_ranked_point_shared() : m.hpi_ranked_point_mine());
			return;
		}
		getResolvers()
			.locations.resolve(place.source, place.code, signal)
			.catch(() => null)
			.then((found) => {
				if (!signal.aborted) notAreaName = found?.name ?? place.code;
			});
		return () => abort.abort();
	});

	/** The areas in words ("Fresno and Clovis"), or the Valley wording with none. */
	const areasText = $derived.by(() => {
		if (areas.length === 0) return m.hpi_ranked_valley();
		if (!names) return null;
		return formatList(areas.map((area) => names!.get(areaKey(area)) ?? area.code));
	});

	$effect(() => {
		if (notArea) setGeneratedTitle(widget.id, m.widget_hpi_ranked_title());
		else if (areasText) setGeneratedTitle(widget.id, areasText);
	});

	/** The fields both meta and the catalog know, as columns. */
	const columns = $derived.by(() => {
		if (!base) return [];
		const known = base.catalog.find((entry) => entry.id === HPI)?.entryTypes ?? [];
		const usable = fields.filter((id) => known.some((type) => type.id === id));
		return rankedColumns(base.meta, base.catalog, usable);
	});
	const columnsKey = $derived(columns.map((c) => c.id).join(","));
	/**
	 * The reader's sort: view state, never saved. Kept across reloads (the switch, the areas, Retry);
	 * back to the columns' default sort when the columns change.
	 */
	let chosenSort = $state.raw<{ columns: string; sort: RankedSort } | null>(null);
	const sort = $derived(
		chosenSort && chosenSort.columns === columnsKey ? chosenSort.sort : defaultSort(columns)
	);
	/** The ⚑'s words: meta's for the least healthy quarter, else the dashboard's. */
	const leastHealthyText = $derived.by(() => {
		const words: Record<string, string> | undefined = base?.meta.texts.quartile;
		return words && Object.hasOwn(words, "1") && words["1"]
			? words["1"]
			: m.hpi_ranked_least_healthy();
	});
	const rows = $derived(listed ? rankedRows(listed.tracts, columns) : []);
	const counts = $derived(rankedCounts(rows));
	const edge = $derived(areas.some((area) => withinMode(area.type) === "overlaps"));
	const missingText = $derived(
		listed && listed.missing.length > 0
			? m.hpi_ranked_missing({
					areas: formatList(listed.missing.map((a) => names?.get(areaKey(a)) ?? a.code)),
					count: listed.missing.length
				})
			: null
	);

	/** The shared states: an error, loading, nothing to show. */
	const shared = $derived.by<QueryState | null>(() => {
		if (failure !== null) return { status: "error", error: failure.error };
		if (!base) return { status: "loading" };
		if (columns.length === 0) return { status: "idle" };
		return null;
	});

	function setLeastHealthyOnly(on: boolean): void {
		const current = tileOptions(tileOptionsContext, widget);
		const next: Record<string, unknown> = { ...current };
		if (on) next.leastHealthyOnly = true;
		else delete next.leastHealthyOnly;
		changeTileOptions(tileOptionsContext, widget, Object.keys(next).length ? next : undefined, [
			"leastHealthyOnly"
		]);
	}

	let opening = false;
	async function open(code: string): Promise<void> {
		if (opening) return;
		opening = true;
		try {
			await openProfile(app, widget.id, code);
		} catch (error) {
			report(error);
			toast.error(m.hpi_show_in_failed());
		} finally {
			opening = false;
		}
	}
</script>

{#snippet none()}{/snippet}

{#snippet message(text: string)}
	<p class="text-muted-foreground flex h-full items-center justify-center p-2 text-center text-sm">
		{text}
	</p>
{/snippet}

{#if notArea && !baseFailure}
	<div class="flex h-full flex-col items-center justify-center gap-2 px-2 text-center">
		{#if notAreaName !== undefined}
			<p class="text-muted-foreground text-sm" data-ranked-not-area>
				{m.hpi_ranked_not_area({ place: notAreaName })}
			</p>
			{#if editable}
				<Button
					size="sm"
					variant="outline"
					onclick={() => openPlacePicker({ widgetId: widget.id })}
				>
					{m.hpi_ranked_change_place()}
				</Button>
			{/if}
		{:else}
			<WidgetSkeleton />
		{/if}
	</div>
{:else if shared}
	<WidgetState
		state={shared}
		{widget}
		onretry={() => tries++}
		idleText={m.widget_empty_add_layers()}
		children={none}
	/>
{:else if base}
	<div class="flex h-full flex-col gap-2 p-1 text-sm" data-ranked>
		<header class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
			{#if areasText}<h3 class="font-semibold">{areasText}</h3>{/if}
			{#if listed}
				<p class="text-muted-foreground text-xs">
					{m.hpi_ranked_counts({
						tracts: formatNumber(counts.tracts),
						tractsValue: counts.tracts,
						leastHealthy: formatNumber(counts.leastHealthy)
					})}
				</p>
			{/if}
		</header>
		<LeastHealthySwitch
			checked={leastHealthyOnly}
			disabled={!tileOptionsContext}
			onchange={setLeastHealthyOnly}
		/>
		<div class="min-h-0 flex-1 overflow-auto">
			{#if !listed || !areasText}
				<WidgetSkeleton />
			{:else if rows.length === 0}
				{@render message(
					leastHealthyOnly ? m.hpi_ranked_none_least_healthy() : m.hpi_ranked_none()
				)}
			{:else}
				<RankedTable
					meta={base.meta}
					{columns}
					{rows}
					caption={areas.length === 0
						? m.hpi_ranked_caption_valley()
						: m.hpi_ranked_caption({ areas: areasText })}
					{leastHealthyText}
					{sort}
					onsort={(next) => (chosenSort = { columns: columnsKey, sort: next })}
					onopen={preview ? undefined : (code) => void open(code)}
				/>
			{/if}
		</div>
		{#if edge || missingText}
			<div class="text-muted-foreground flex flex-col gap-0.5 text-xs">
				{#if edge}<p>{m.hpi_ranked_edge_note()}</p>{/if}
				{#if missingText}<p data-ranked-missing>{missingText}</p>{/if}
			</div>
		{/if}
		<HpiCredit meta={base.meta} />
	</div>
{/if}
