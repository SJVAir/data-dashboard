<script lang="ts">
	import { Button } from "$lib/components/ui/button";
	import { offerClearance, toastClearance } from "$lib/components/ui/sonner/clearance.svelte";
	import { m } from "$lib/paraglide/messages.js";
	import type { AddTarget } from "./add";
	import TargetMenu from "./TargetMenu.svelte";

	let {
		blocked,
		downloading,
		ondownload,
		oncancel,
		add,
		onsave
	}: {
		/** Why the draft can't be added, saved or downloaded, when it can't. */
		blocked?: string;
		/** A CSV of the draft is being prepared. */
		downloading: boolean;
		/** "Download CSV", for a downloadable type (none otherwise). */
		ondownload?: () => void;
		oncancel: () => void;
		/** "Add to {name}" with the other dashboards in its menu, when given. */
		add?: {
			selected: AddTarget;
			others: AddTarget[];
			busy: boolean;
			onadd: (targetId: string) => void;
		};
		/** Shown as "Save changes" when given. */
		onsave?: () => void;
	} = $props();

	const uid = $props.id();
	const reasonId = `${uid}-blocked`;
	const describedBy = $derived(blocked ? reasonId : undefined);

	// Toasts sit above the bar, so none covers "Add to …" or the other actions.
	let height = $state(0);
	$effect(() => {
		toastClearance.bottom = height;
		return () => {
			toastClearance.bottom = 0;
		};
	});
</script>

<!-- On phones the tour's offer card is a sheet across the bottom: the bar sticks above it. -->
<div
	bind:offsetHeight={height}
	style:bottom={offerClearance.sheet ? `${offerClearance.height}px` : undefined}
	data-tour-pinned="bottom"
	class="bg-card border-card-border sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t px-3 py-2"
>
	{#if blocked}
		<p id={reasonId} class="text-muted-foreground mr-auto text-sm">{blocked}</p>
	{/if}
	<Button variant="ghost" onclick={oncancel}>{m.get_data_cancel()}</Button>
	{#if ondownload}
		<Button
			variant="outline"
			data-tour="portal-download"
			disabled={downloading || !!blocked}
			aria-describedby={describedBy}
			onclick={ondownload}
		>
			{m.get_data_download_csv()}
		</Button>
	{/if}
	{#if onsave}
		<Button
			data-tour="portal-save"
			disabled={!!blocked}
			aria-describedby={describedBy}
			onclick={onsave}
		>
			{m.get_data_save()}
		</Button>
	{:else if add}
		<TargetMenu {...add} busy={add.busy || !!blocked} describedby={describedBy} />
	{/if}
</div>
