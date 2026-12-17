<script lang="ts">
	import CheckIcon from "@lucide/svelte/icons/check";
	import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
	import { Select } from "bits-ui";
	import { m } from "$lib/paraglide/messages.js";
	import type { HPIChoice } from "$lib/widgets/map/hpi-choices";
	import { HPI_NONE } from "$lib/widgets/map/options";

	/**
	 * "Shade tracts by": None first, then each HPI meta group's fields under the group's name (a
	 * policy area's indicators indented under its own field); the chosen field's meta summary shows
	 * under the picker.
	 */
	let {
		choices,
		value,
		summary,
		onchange,
		label = m.getdata_hpi_shade_by(),
		none = true,
		placeholder
	}: {
		/** The fields after None, in meta's group order (`hpiChoicesOf`). */
		choices: readonly HPIChoice[];
		/** The field shaded, or `"none"`. */
		value: string;
		/** The chosen field's one-line summary (meta's), if any. */
		summary?: string;
		onchange: (field: string) => void;
		/** The picker's label (default "Shade tracts by"). */
		label?: string;
		/** Offers None first (default); false for a picker that only adds a field. */
		none?: boolean;
		/** Shown when `value` is none of the choices (a picker that adds). */
		placeholder?: string;
	} = $props();

	const uid = $props.id();
	const labelId = `${uid}-label`;
	const valueId = `${uid}-value`;
	const triggerId = `${uid}-trigger`;
	const summaryId = `${uid}-summary`;

	/** The choices in runs of one group (an ungrouped field joins None's run, with no heading). */
	const runs = $derived.by(() => {
		const out: { group?: string; items: HPIChoice[] }[] = [];
		for (const choice of choices) {
			const last = out.at(-1);
			if (last && last.group === choice.group) last.items.push(choice);
			else out.push({ group: choice.group, items: [choice] });
		}
		return out;
	});
	const ungrouped = $derived(runs[0]?.group === undefined ? runs[0].items : []);
	const grouped = $derived(runs.filter((r) => r.group !== undefined));

	const selectedLabel = $derived(
		none && value === HPI_NONE
			? m.map_hpi_none()
			: (choices.find((c) => c.id === value)?.label ?? placeholder ?? value)
	);
</script>

{#snippet item(id: string, label: string, indent: boolean)}
	<Select.Item
		value={id}
		{label}
		class={[
			"data-highlighted:bg-accent data-highlighted:text-accent-foreground flex min-h-6 cursor-default items-start gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none",
			indent && "ps-5"
		]}
	>
		{#snippet children({ selected: on })}
			<span class="flex size-4 shrink-0 items-center">
				{#if on}<CheckIcon class="size-4" aria-hidden="true" />{/if}
			</span>
			<span>{label}</span>
		{/snippet}
	</Select.Item>
{/snippet}

<div class="flex flex-col gap-1">
	<label id={labelId} for={triggerId} class="text-muted-foreground text-xs">
		{label}
	</label>
	<Select.Root type="single" {value} onValueChange={(next) => next && onchange(next)}>
		<Select.Trigger
			id={triggerId}
			aria-labelledby="{labelId} {valueId}"
			aria-describedby={summary ? summaryId : undefined}
			class="border-input bg-card text-foreground flex h-8 w-full max-w-72 items-center justify-between gap-2 rounded-(--radius-control) border px-2.5 text-sm"
		>
			<span id={valueId} class="truncate">{selectedLabel}</span>
			<ChevronDownIcon class="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
		</Select.Trigger>
		<Select.Portal>
			<Select.Content
				sideOffset={4}
				class="border-card-border shadow-card bg-popover text-popover-foreground z-50 max-h-(--bits-select-content-available-height) min-w-(--bits-select-anchor-width) overflow-y-auto rounded-lg border p-1"
			>
				<Select.Viewport>
					<Select.Group>
						{#if none}{@render item(HPI_NONE, m.map_hpi_none(), false)}{/if}
						{#each ungrouped as choice (choice.id)}
							{@render item(choice.id, choice.label, false)}
						{/each}
					</Select.Group>
					{#each grouped as run, i (`${i}-${run.group}`)}
						<Select.Group>
							<Select.GroupHeading class="text-muted-foreground px-1.5 py-1 text-xs font-medium">
								{run.group}
							</Select.GroupHeading>
							{#each run.items as choice (choice.id)}
								{@render item(choice.id, choice.label, !!choice.indent)}
							{/each}
						</Select.Group>
					{/each}
				</Select.Viewport>
			</Select.Content>
		</Select.Portal>
	</Select.Root>
	{#if summary}
		<p id={summaryId} class="text-muted-foreground text-xs" data-hpi-summary>{summary}</p>
	{/if}
</div>
