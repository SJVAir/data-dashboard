<script lang="ts">
	import { untrack, type Snippet } from "svelte";
	import { shapesPlugin, type MapContext } from "@sjvair/map-sdk";
	import type { DataSource } from "@sjvair/map-sdk/data";
	import type { HPIProps } from "../data/hpi-block.svelte";
	import { beforeIn } from "./order";

	/**
	 * The Healthy Places Index's two plugins, added while drawn; renders nothing. `hpi` shades every
	 * tract under the air-quality fill (a tract with no figure is an outline labelled with the
	 * server's `no_score_label`, its reason the `detail`); `hpi-outline` draws the least healthy 25%
	 * of tracts as unfilled edges over the fill, taking no pointer and listing nothing (the shading
	 * lists every tract already).
	 */
	let {
		map,
		shading,
		outline,
		label,
		outlineLabel,
		noFigureLabel,
		drawn,
		loads,
		note
	}: {
		map: MapContext;
		/** The shaded tracts; null with no field shaded. */
		shading: DataSource<HPIProps> | null;
		/** The least healthy tracts; null with the outline off. */
		outline: DataSource<HPIProps> | null;
		/** The shaded field's label (the catalog's); none, no shading. */
		label: string | undefined;
		/** The outline's label (the server's words for the least healthy quartile); none, no outline. */
		outlineLabel: string | undefined;
		/** The no-figure row's label (the server's `no_score_label`). */
		noFigureLabel: string | undefined;
		/** Whether HPI is on the map. */
		drawn: boolean;
		/** Whether the tile loads its data. */
		loads: boolean;
		/** The legend's note (the server's estimates text, the data years and the credit). */
		note: Snippet;
	} = $props();

	$effect(() => {
		const current = map;
		const source = shading;
		const layerLabel = label;
		const noFigure = noFigureLabel;
		const legendNote = note;
		if (!source || !layerLabel || !loads || !drawn) return;
		const plugin = shapesPlugin<HPIProps>({
			id: "hpi",
			source,
			layerLabel,
			mode: "choropleth",
			selectable: false,
			noFigure: "outline",
			...(noFigure && { noFigureLabel: noFigure }),
			legendDisplay: "blocks",
			legendNote,
			detail: (props) => props.detail,
			valueText: (props) => props.valueText
		});
		untrack(() => current.addPlugin(plugin, beforeIn(current, plugin.id)));
		return () => current.removePlugin(plugin.id);
	});

	$effect(() => {
		const current = map;
		const source = outline;
		const layerLabel = outlineLabel;
		// With no field shaded the outline's section carries the note.
		const legendNote = shading ? undefined : note;
		if (!source || !layerLabel || !loads || !drawn) return;
		const plugin = shapesPlugin<HPIProps>({
			id: "hpi-outline",
			source,
			layerLabel,
			mode: "choropleth",
			style: "outline",
			selectable: false,
			pickable: false,
			listed: false,
			...(legendNote && { legendNote })
		});
		untrack(() => current.addPlugin(plugin, beforeIn(current, plugin.id)));
		return () => current.removePlugin(plugin.id);
	});
</script>
