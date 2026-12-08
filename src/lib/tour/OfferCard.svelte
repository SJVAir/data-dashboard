<script lang="ts">
	import { onMount } from "svelte";
	import X from "@lucide/svelte/icons/x";
	import { announce } from "$lib/a11y/announcer.svelte";
	import { Button } from "$lib/components/ui/button";
	import { m } from "$lib/paraglide/messages.js";

	/**
	 * A non-modal offer of the tour. It never takes focus, and sits after the page in tab order.
	 * Start and the close buttons are the host's to handle.
	 */
	let {
		heading,
		body,
		startLabel,
		onstart,
		ondismiss
	}: {
		heading: string;
		body: string;
		startLabel: string;
		onstart: () => void;
		ondismiss: () => void;
	} = $props();

	const headingId = $props.id();

	onMount(() => {
		announce(`${heading} ${body}`);
	});
</script>

<section
	aria-labelledby={headingId}
	data-tour-offer
	class="bg-popover text-popover-foreground border-card-border shadow-card fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2.5 rounded-t-lg border-t p-4 pb-[max(--spacing(4),env(safe-area-inset-bottom))] text-sm md:inset-x-auto md:right-4 md:bottom-4 md:w-80 md:rounded-lg md:border"
>
	<div class="flex items-start justify-between gap-2">
		<h2 id={headingId} class="text-base font-semibold">{heading}</h2>
		<Button variant="ghost" size="icon-sm" aria-label={m.tour_offer_close()} onclick={ondismiss}>
			<X aria-hidden="true" />
		</Button>
	</div>
	<p>{body}</p>
	<div class="flex justify-end gap-2">
		<Button variant="ghost" onclick={ondismiss}>{m.tour_offer_no()}</Button>
		<Button onclick={onstart}>{startLabel}</Button>
	</div>
</section>
