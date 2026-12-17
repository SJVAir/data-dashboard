<script lang="ts">
	import { chartXRange } from "$lib/charts/series";
	import type { ChartStrip } from "$lib/charts/strips";
	import { chartThreshold } from "$lib/charts/threshold-line";
	import TimeChart from "$lib/charts/TimeChart.svelte";
	import { layerKind } from "$lib/data/layer-kind";
	import { unavailableMessage } from "$lib/data/messages";
	import type { QueryData } from "$lib/data/types";
	import type { WidgetInstance } from "$lib/documents/schema";
	import { m } from "$lib/paraglide/messages.js";
	import { useApp } from "$lib/store/app.svelte";
	import { DataWidget, type WidgetOverlay } from "../shared/data-widget.svelte";
	import { idleTypesNote, misfitNotes } from "../shared/misfit-notes";
	import { widgetPlaceKind } from "../shared/input";
	import { lineRefs, overlayPlaceFor, sharedSource } from "../shared/overlays";
	import { sourceLabel } from "../shared/source-label";
	import WidgetState from "../shared/WidgetState.svelte";
	import { idleText, offersChoosePlace } from "../shared/idle-text";
	import { isDraft, useTileOptions } from "../shared/tile-options.svelte";
	import { openPlacePicker } from "$lib/components/dialogs/lazy.svelte";
	import { placeLabel } from "../title";

	let { widget }: { widget: WidgetInstance } = $props();

	const app = useApp();
	/** In the Data Portal's preview, the idle text names its What section. */
	const inPreview = isDraft(useTileOptions());
	/** Whether notes can point at Edit data: the dashboard isn't read-only. */
	const editable = $derived(!!app.current.session && !app.current.session.readOnly);

	const w = new DataWidget(() => widget);

	/** The pesticide-use dataset: its empty range has its own wording (nothing was reported). */
	const PESTICIDE_USE = "pesticide-use";
	const pesticideMain = $derived(w.picked.layer?.dataset === PESTICIDE_USE);

	/** The saved threshold line: none when Off, and none (with a note) when its key left the scale. */
	const threshold = $derived(chartThreshold(widget.thresholds, w.levelList));

	/** The widget's whole date range (and sub-range), up to when the data was fetched. */
	function xRange(data: QueryData) {
		const input = w.picked.input;
		if (!input) return undefined;
		return chartXRange(
			input.dateRange,
			input.timeSubRange,
			data.resolution,
			new Date(data.fetchedAt)
		);
	}

	/**
	 * What the Chart draws for each overlay: a level overlay as one place's day bands, a number
	 * overlay as one place's strip (the saved "Overlay for" place, or the first, when the places'
	 * overlays differ), every one at the dataset's resolution. A level overlay with none or that
	 * failed gets a note; a number overlay shows why in its strip's place, so the main chart is
	 * never affected. Overlays still loading, not fetched (a misfit: `misfitNotes` says why), or
	 * whose dataset the catalog doesn't list, show nothing yet.
	 */
	function drawn(overlays: WidgetOverlay[], main: QueryData) {
		const bands = [];
		const strips: ChartStrip[] = [];
		const notes: string[] = [];
		const input = w.picked.input;
		for (const o of overlays) {
			const meta = o.meta?.entryType;
			const layer = meta?.label;
			if (!meta || !layer || !input) continue;
			const s = o.state;
			const number = layerKind(o.layer, w.catalog) === "number";
			const strip = (extra: Partial<ChartStrip>): ChartStrip => ({
				name: layer,
				label: layer,
				unit: meta.units,
				chart: meta.chart === "bar" ? "bar" : "line",
				precision: meta.precision,
				yMin: meta.yMin,
				points: [],
				resolution: main.resolution,
				...extra
			});
			if (s.status === "error" || s.status === "unavailable") {
				if (number) {
					const message =
						s.status === "error" ? m.chart_overlay_failed({ layer }) : unavailableMessage(s.reason);
					strips.push(strip({ message }));
				} else notes.push(m.chart_overlay_failed({ layer }));
				continue;
			}
			if (s.status !== "ready") continue;
			const { places, series } = s.data;
			const key = sharedSource(series)
				? (places[0]?.place ?? "")
				: overlayPlaceFor(widget.options, places, lineRefs(input.layer));
			const info = places.find((p) => p.place === key);
			if (!info) continue;
			const place = placeLabel(info, w.viewer);
			const points = series.find((x) => x.place === key)?.points ?? [];
			if (number) {
				const name = sourceLabel(layer, info, place);
				if (points.length === 0) {
					const message =
						o.layer.dataset === PESTICIDE_USE
							? m.data_none_pesticides()
							: m.chart_overlay_none({ layer, place });
					strips.push(strip({ name, message }));
					continue;
				}
				strips.push(strip({ name, points }));
				continue;
			}
			if (points.length === 0) {
				notes.push(m.chart_overlay_none({ layer, place }));
				continue;
			}
			bands.push({
				name: m.chart_overlay_key({ layer, place }),
				layer,
				levels: o.levels,
				points
			});
		}
		return { bands, strips, notes };
	}
</script>

<div class="flex h-full flex-col">
	<div class="min-h-0 flex-1">
		<WidgetState
			state={w.shown}
			{widget}
			retired={w.retired}
			pollutant={w.meta?.entryType.label}
			onretry={w.retry}
			onchoose={offersChoosePlace(w.picked.empty)
				? () => openPlacePicker({ widgetId: widget.id })
				: undefined}
			emptyText={pesticideMain ? m.data_none_pesticides() : undefined}
			idleText={idleText(w.picked.empty, inPreview)}
		>
			{#snippet children(data)}
				{@const overlays = drawn(w.overlays, data)}
				<TimeChart
					{data}
					levels={w.levelList}
					unit={w.meta?.entryType.units ?? ""}
					placeNames={new Map(data.places.map((p) => [p.place, placeLabel(p, w.viewer)]))}
					xRange={xRange(data)}
					precision={w.meta?.entryType.precision ?? null}
					yMin={w.meta?.entryType.yMin ?? null}
					overlays={overlays.bands}
					notes={[
						...misfitNotes(
							w.overlays,
							w.picked.effective,
							editable,
							widgetPlaceKind(widget.data),
							w.catalog
						),
						...(idleTypesNote(widget.data, w.catalog, editable) ?? []),
						...overlays.notes,
						...(threshold.missing ? [m.chart_level_line_missing()] : [])
					]}
					threshold={threshold.line}
					strips={overlays.strips}
					mainChart={w.meta?.entryType.chart === "bar" ? "bar" : "line"}
					aggregate={w.meta ? w.meta.entryType.aggregate : "mean"}
					entryLabel={w.meta?.entryType.label ?? ""}
					figureLabel={w.figureLabel(data)}
					source={(name, place) =>
						sourceLabel(
							name,
							data.places.find((p) => p.place === place)
						)}
				/>
			{/snippet}
		</WidgetState>
	</div>
</div>
