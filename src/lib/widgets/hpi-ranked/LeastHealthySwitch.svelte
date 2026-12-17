<script lang="ts">
	import { m } from "$lib/paraglide/messages.js";

	// "Only the least healthy 25% of California tracts": a real switch (a checkbox with the switch role), the widget's one
	// toolbar control. Where its change goes (saved, held for the visit, the draft) is the caller's.
	let {
		checked,
		disabled = false,
		onchange
	}: { checked: boolean; disabled?: boolean; onchange: (on: boolean) => void } = $props();
</script>

<label
	class={[
		"text-muted-foreground flex w-fit items-center gap-1.5 text-xs",
		disabled ? "cursor-default opacity-70" : "cursor-pointer"
	]}
>
	<input
		type="checkbox"
		role="switch"
		{checked}
		{disabled}
		onchange={(e) => onchange(e.currentTarget.checked)}
		class="bg-input checked:bg-primary focus-visible:outline-ring before:bg-background duration-fast ease-standard relative h-4 w-7 shrink-0 cursor-[inherit] appearance-none rounded-full outline-1 -outline-offset-1 outline-(--swatch-outline-color) transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-3 before:rounded-full before:transition-transform checked:before:translate-x-3 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none motion-reduce:before:transition-none"
	/>
	<span>{m.hpi_ranked_least_healthy_only()}</span>
</label>
