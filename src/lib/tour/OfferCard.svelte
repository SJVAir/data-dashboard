<script lang="ts">
	import X from "@lucide/svelte/icons/x";
	import { MediaQuery } from "svelte/reactivity";
	import { Button } from "$lib/components/ui/button";
	import { offerClearance, toastClearance } from "$lib/components/ui/sonner/clearance.svelte";
	import { PHONE_QUERY } from "$lib/layout/config";
	import { m } from "$lib/paraglide/messages.js";

	/**
	 * A non-modal offer of the tour. It never takes focus, and sits after the page in tab order.
	 * The host handles the buttons and announces it once.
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

	/**
	 * Never over the controls beneath it (WCAG 2.4.11): on wide screens it sits above a bar pinned
	 * at the bottom (the Data Portal's actions); on phones it's a sheet, the pinned bar sticks above
	 * it, and a spacer lets the page's end scroll clear of it (as the tour's own sheet does).
	 */
	const phone = new MediaQuery(PHONE_QUERY);
	let height = $state(0);
	$effect(() => {
		offerClearance.height = height;
		offerClearance.sheet = phone.current;
	});
	$effect(() => () => {
		offerClearance.height = 0;
		offerClearance.sheet = false;
	});
</script>

{#if phone.current}
	<div aria-hidden="true" data-offer-spacer style:height="{height}px"></div>
{/if}
<!-- svelte-ignore a11y_no_redundant_roles -->
<section
	role="region"
	aria-labelledby={headingId}
	data-tour-offer
	bind:offsetHeight={height}
	style:bottom={phone.current ? undefined : `calc(var(--spacing) * 4 + ${toastClearance.bottom}px)`}
	class="bg-popover text-popover-foreground border-card-border shadow-card fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2.5 rounded-t-lg border-t p-4 pb-[max(--spacing(4),env(safe-area-inset-bottom))] text-sm md:inset-x-auto md:right-4 md:w-80 md:rounded-lg md:border"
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
