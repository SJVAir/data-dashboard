<script lang="ts">
	import Plus from "@lucide/svelte/icons/plus";
	import { addWidget, startGetData } from "$lib/actions/dashboard";
	import { buttonVariants } from "$lib/components/ui/button";
	import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
	import { m } from "$lib/paraglide/messages.js";
	import { useApp } from "$lib/store/app.svelte";
	import { emitTour } from "$lib/tour/signals";
	import { addWidgetEntries } from "$lib/widgets/registry";

	let { variant = "outline" }: { variant?: "outline" | "default" } = $props();

	const app = useApp();
	// Types register when the app starts, before this renders.
	// Data types open Get data unless they're also addable; the others are added directly.
	// A running tour hears the choice, so the menu closing before the Data Portal's chunk (or a
	// direct add's lookup) is done isn't taken for wandering off.
	const types = addWidgetEntries().map(({ type, direct }) => ({
		type,
		run: () => {
			emitTour({ kind: "add-type-chosen" });
			let adding: void | Promise<unknown> = undefined;
			try {
				adding = direct ? addWidget(app, type.type) : startGetData(app, type.type);
			} finally {
				// Even when the add throws: the tour mustn't wait on a choice that came to nothing.
				void Promise.resolve(adding).finally(() => emitTour({ kind: "add-type-done" }));
			}
		}
	}));
</script>

<!-- The types that can be added (in registration order); until one registers, nothing can be, so it's disabled. -->
<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={buttonVariants({ variant })}
		data-tour="add-widget"
		disabled={types.length === 0}
	>
		<Plus aria-hidden="true" />
		{m.add_widget()}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="min-w-48" data-tour="add-widget-menu">
		{#each types as { type, run } (type.type)}
			<DropdownMenu.Item onSelect={run}>
				<type.icon aria-hidden="true" />
				{type.label()}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
