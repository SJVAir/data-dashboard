<script lang="ts">
	import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
	import type { HPIMeta } from "@sjvair/sdk";
	import Toggletip from "$lib/components/Toggletip.svelte";
	import { percentileText, valueText } from "$lib/hpi/format";
	import type { Profile } from "$lib/hpi/profile";
	import { m } from "$lib/paraglide/messages.js";
	import ProfileBar from "./ProfileBar.svelte";

	// One policy area: a disclosure heading (its label), the summary's toggletip, its rank as a
	// bar with words, and below, once opened, its indicators (label, value, rank in words). Open
	// or closed is view state, never saved.
	let { meta, area }: { meta: HPIMeta; area: Profile["areas"][number] } = $props();

	const uid = $props.id();
	let open = $state(false);
</script>

<li class="flex flex-col gap-1" data-profile-area={area.key}>
	<div class="flex items-center gap-1">
		<h4 class="text-sm font-medium">
			<button
				type="button"
				aria-expanded={open}
				aria-controls={`${uid}-indicators`}
				class="hover:bg-secondary focus-visible:ring-ring -mx-1 inline-flex min-h-6 items-center gap-1 rounded-(--radius-control) px-1 outline-hidden focus-visible:ring-2"
				onclick={() => (open = !open)}
			>
				<ChevronRightIcon
					aria-hidden="true"
					class={[
						"duration-fast ease-standard size-4 shrink-0 transition-transform motion-reduce:transition-none",
						open && "rotate-90"
					]}
				/>
				{area.label}
			</button>
		</h4>
		{#if area.row.info.summary}
			<Toggletip label={m.hpi_profile_about({ label: area.label })} text={area.row.info.summary} />
		{/if}
	</div>
	{#if area.row.percentile !== null}
		<ProfileBar
			percentile={area.row.percentile}
			scale={area.row.scale}
			label={area.label}
			text={percentileText(meta, area.row.id, area.row.percentile)}
		/>
	{:else}
		<p class="text-muted-foreground text-xs">{meta.texts.no_value}</p>
	{/if}
	<div id={`${uid}-indicators`}>
		{#if open}
			<ul
				class="animate-in fade-in-0 slide-in-from-top-1 duration-fast ease-standard border-border ml-2 flex flex-col gap-2 border-l py-1 pl-3 motion-reduce:animate-none"
			>
				{#each area.indicators as row (row.id)}
					<li class="flex flex-col text-xs" data-profile-indicator={row.id}>
						<div class="flex items-center gap-1">
							<span class="font-medium">{row.label}</span>
							{#if row.info.summary}
								<Toggletip
									label={m.hpi_profile_about({ label: row.label })}
									text={row.info.summary}
								/>
							{/if}
						</div>
						{#if row.value !== null}
							<span>{valueText(row.info, row.value, row.units)}</span>
							{#if row.percentile !== null}
								<span class="text-muted-foreground"
									>{percentileText(meta, row.id, row.percentile)}</span
								>
							{/if}
						{:else}
							<span class="text-muted-foreground">{meta.texts.no_value}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</li>
