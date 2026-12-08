<script lang="ts">
	import LiveRegion from "$lib/components/a11y/LiveRegion.svelte";
	import { buttonVariants } from "$lib/components/ui/button";
	import type { Stop, TourStatus } from "../engine";
	import TourStop from "../TourStop.svelte";

	type Handlers = Partial<
		Record<
			"onnext" | "onback" | "onend" | "onresume" | "onshowme" | "onnotnow" | "ontryagain",
			() => void
		>
	>;

	/** A page with one target button (and the Help button paused stops pin to), and one stop. */
	let {
		stop,
		status = "running",
		handlers = {},
		noAnchor = false,
		canNext
	}: {
		stop: Stop | null;
		status?: TourStatus;
		handlers?: Handlers;
		noAnchor?: boolean;
		canNext?: boolean;
	} = $props();

	let target = $state<HTMLButtonElement | null>(null);
	let help = $state<HTMLButtonElement | null>(null);
	const noop = () => {};
</script>

<main class="flex flex-col items-start gap-8 p-8">
	<button bind:this={help} class={buttonVariants({ variant: "ghost" })} data-tour="help"
		>Help</button
	>
	<button
		bind:this={target}
		class={buttonVariants({ variant: "outline" })}
		data-tour="add-widget"
		aria-describedby="existing-description"
	>
		Add widget
	</button>
	<p id="existing-description">Adds a widget.</p>
</main>
{#if target && help}
	<TourStop
		{stop}
		anchor={noAnchor ? null : status === "paused" ? help : target}
		{status}
		{canNext}
		onnext={handlers.onnext ?? noop}
		onback={handlers.onback ?? noop}
		onend={handlers.onend ?? noop}
		onresume={handlers.onresume ?? noop}
		onshowme={handlers.onshowme ?? noop}
		onnotnow={handlers.onnotnow ?? noop}
		ontryagain={handlers.ontryagain ?? noop}
	/>
{/if}
<LiveRegion />
