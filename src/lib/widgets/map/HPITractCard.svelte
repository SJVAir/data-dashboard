<script lang="ts">
	import type { HPIMeta } from "@sjvair/sdk";
	import { HPI_LIFE_EXPECTANCY, HPI_NONE, HPI_SCORE } from "./data/hpi-block.svelte";
	import type { HPITractInfo } from "./data/hpi-block.svelte";
	import { percentileText, valueText } from "./data/hpi-block.svelte";

	// A Healthy Places Index tract's card: its name, the shaded field (its value with units and
	// precision, and its percentile in the server's words), the overall rank and quartile words,
	// and life expectancy. A tract with no row or no score shows the server's reason and no ranks.
	// Every label and sentence is the catalog's or HPI meta's. On hover (map-sdk's non-interactive
	// tooltip) it is the same summary; pinned or focused it takes focus as a target.
	let {
		info,
		meta,
		field,
		label,
		interactive
	}: {
		info: HPITractInfo;
		meta: HPIMeta;
		/** The shaded field's id. */
		field: string;
		/** A field's catalog label and units, if the catalog lists it. */
		label: (id: string) => { label: string; units?: string } | undefined;
		/** The pinned or focused card; false for the hover tooltip's static form. */
		interactive: boolean;
	} = $props();

	const focusTarget = $derived(interactive ? { tabindex: -1 } : {});

	const fieldInfo = $derived(Object.hasOwn(meta.fields, field) ? meta.fields[field] : undefined);
	const byPercentile = $derived(fieldInfo?.percentile ?? false);
	const fieldLabel = $derived(label(field));
	const figure = $derived(info.field.value);
	// The overall score's own row is the rank below, and life expectancy has its own row, so neither is shown twice.
	const showField = $derived(
		field !== HPI_SCORE &&
			field !== HPI_NONE &&
			field !== HPI_LIFE_EXPECTANCY &&
			fieldLabel !== undefined
	);
	// An unscored tract still shows a context field's value (a share or count has no score).
	const fieldShown = $derived(info.scored || !byPercentile);

	const leb = $derived(label(HPI_LIFE_EXPECTANCY));
	const lebInfo = $derived(
		Object.hasOwn(meta.fields, HPI_LIFE_EXPECTANCY) ? meta.fields[HPI_LIFE_EXPECTANCY] : undefined
	);
	const quartileWords = $derived(
		info.score.quartile === null ? null : meta.texts.quartile[String(info.score.quartile) as "1"]
	);
	const scoreLabel = $derived(label(HPI_SCORE));
</script>

<div
	{...focusTarget}
	class={[
		"flex flex-col gap-2",
		interactive &&
			"focus-visible:ring-ring rounded-sm focus-visible:ring-2 focus-visible:outline-none"
	]}
	data-hpi-card={interactive ? "tract" : "tract-hover"}
>
	<h3 class="font-semibold">{info.name}</h3>
	{#if !info.covered}
		<p class="text-sm">{meta.texts.not_covered}</p>
	{:else}
		{#if !info.scored}
			<p class="text-sm">{meta.texts.not_scored}</p>
		{/if}
		{#if showField && fieldShown}
			<div class="text-sm" data-hpi-card-field>
				<p class="font-medium">{fieldLabel?.label}</p>
				{#if figure !== null}
					<p>{valueText(fieldInfo, figure, fieldLabel?.units ?? "")}</p>
					{#if byPercentile && info.field.percentile !== null}
						<p class="text-muted-foreground">
							{percentileText(meta, field, info.field.percentile)}
						</p>
					{/if}
				{:else}
					<p class="text-muted-foreground">{meta.texts.no_value}</p>
				{/if}
			</div>
		{/if}
		{#if info.scored && info.score.percentile !== null}
			<div class="text-sm" data-hpi-card-rank>
				{#if scoreLabel}<p class="font-medium">{scoreLabel.label}</p>{/if}
				<p>{percentileText(meta, HPI_SCORE, info.score.percentile)}</p>
				{#if quartileWords}<p class="text-muted-foreground">{quartileWords}</p>{/if}
			</div>
		{/if}
		{#if info.leb.value !== null && leb}
			<div class="text-sm" data-hpi-card-leb>
				<p class="font-medium">{leb.label}</p>
				<p>{valueText(lebInfo, info.leb.value, leb.units ?? "")}</p>
			</div>
		{/if}
	{/if}
</div>
