<script lang="ts">
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import { Collapsible } from "bits-ui";
	import { howTo } from "$lib/components/dialogs/lazy.svelte";
	import { Button } from "$lib/components/ui/button";
	import * as Dialog from "$lib/components/ui/dialog";
	import { Input } from "$lib/components/ui/input";
	import { toNoteBlocks } from "$lib/notes/markdown";
	import { m } from "$lib/paraglide/messages.js";
	import { startTour } from "$lib/tour/launch.svelte";
	import NoteBlocks from "$lib/widgets/notes/NoteBlocks.svelte";
	import { isActive } from "../../router";
	import { matchHowTos, type HowToGroup } from "./howto";

	const GROUPS: { id: HowToGroup; heading: () => string }[] = [
		{ id: "data", heading: () => m.howto_group_data() },
		{ id: "dashboard", heading: () => m.howto_group_dashboard() },
		{ id: "keep", heading: () => m.howto_group_keep() }
	];

	let query = $state("");
	const shown = $derived(matchHowTos(query));
	const searched = $derived(query.trim() !== "");

	// Each opening starts with an empty search.
	$effect(() => {
		if (!howTo.open) query = "";
	});

	// A share link has nothing to add a widget to until there's a copy (as Help's own item).
	const shared = $derived(isActive("/shared/:token"));

	function showMe() {
		howTo.open = false;
		startTour("chapter2");
	}
</script>

<Dialog.Root bind:open={howTo.open}>
	<Dialog.Content
		data-how-to
		class="flex max-h-[85dvh] flex-col max-md:top-0 max-md:left-0 max-md:h-dvh max-md:max-h-none max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none max-md:border-0 md:max-w-xl"
	>
		<Dialog.Header>
			<Dialog.Title>{m.howto_title()}</Dialog.Title>
		</Dialog.Header>
		<Input
			type="search"
			aria-label={m.howto_search()}
			placeholder={m.howto_search()}
			bind:value={query}
		/>
		<!-- Rendered empty first, so a change is announced. -->
		<p role="status" data-how-to-status class="text-muted-foreground text-sm">
			{#if searched && shown.length === 0}{m.howto_no_match({ query: query.trim() })}{/if}
		</p>
		<div class="grid min-h-0 gap-4 overflow-y-auto">
			{#each GROUPS as group (group.id)}
				{@const items = shown.filter((item) => item.group === group.id)}
				{#if items.length > 0}
					<section class="grid gap-1">
						<h3 class="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
							{group.heading()}
						</h3>
						{#each items as item (item.id)}
							<Collapsible.Root class="border-card-border rounded-md border">
								<h4 class="text-sm font-medium">
									<Collapsible.Trigger
										class="hover:bg-muted flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left"
									>
										{item.question()}
										<ChevronDown aria-hidden="true" class="size-4 shrink-0" />
									</Collapsible.Trigger>
								</h4>
								<Collapsible.Content class="grid gap-2 px-3 pb-3 text-sm">
									<NoteBlocks blocks={toNoteBlocks(item.answer())} />
									{#if item.showMe && !shared}
										<div>
											<Button variant="outline" size="sm" onclick={showMe}>
												{m.tour_show_me()}
											</Button>
										</div>
									{/if}
								</Collapsible.Content>
							</Collapsible.Root>
						{/each}
					</section>
				{/if}
			{/each}
		</div>
	</Dialog.Content>
</Dialog.Root>
