<script lang="ts">
	import App from "../../../App.svelte";
	import type { FlowId } from "../engine";
	import TourRunner from "../TourRunner.svelte";

	/** The whole app with a tour running over it (until it ends, as the host will mount it). */
	let { flow, onend }: { flow: FlowId; onend: () => void } = $props();
	let running = $state(true);
</script>

<App />
{#if running}
	<TourRunner
		{flow}
		onend={() => {
			running = false;
			onend();
		}}
	/>
{/if}
