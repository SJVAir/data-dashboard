<script lang="ts">
	import type { Scale } from "@sjvair/sdk";
	import { levelFor, mapScaleLevels } from "$lib/data/metadata";
	import { m } from "$lib/paraglide/messages.js";

	// A rank as a bar: the fill's length is the percentile and its colour the scale's level for
	// it, outlined, on a neutral track. Meta's percentile words are always beside it, so colour is
	// never the only carrier; the level's label is in its accessible name (the label, the level
	// and the words), not repeated as visible text (the user, 2026-12-15).
	let {
		percentile,
		scale,
		label,
		text
	}: {
		/** 0–1. */
		percentile: number;
		scale: Scale | null;
		/** The field's label, for the accessible name. */
		label: string;
		/** The percentile in meta's words. */
		text: string;
	} = $props();

	const level = $derived(levelFor(mapScaleLevels(scale?.levels), percentile));
	const width = $derived(`${Math.min(100, Math.max(0, percentile * 100))}%`);
	const name = $derived(
		level
			? m.hpi_profile_bar_label({ label, level: level.label, text })
			: m.label_join({ first: label, second: text })
	);
</script>

<div class="flex min-w-0 flex-col gap-0.5" data-profile-bar>
	<div role="img" aria-label={name} class="bg-muted h-2.5 w-full overflow-hidden rounded-full">
		<div
			class={["h-full rounded-full", level?.color ? "" : "bg-foreground/60"]}
			style:width
			style:background-color={level?.color ?? undefined}
			style:outline-style="solid"
			style:outline-width="var(--swatch-outline-width)"
			style:outline-color="var(--swatch-outline-color)"
			style:outline-offset="calc(var(--swatch-outline-width) * -1)"
		></div>
	</div>
	<p class="text-xs">{text}</p>
</div>
