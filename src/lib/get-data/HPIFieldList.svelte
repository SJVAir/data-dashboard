<script lang="ts">
	import { tick } from "svelte";
	import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
	import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
	import XIcon from "@lucide/svelte/icons/x";
	import { Button } from "$lib/components/ui/button";
	import { LIMITS } from "$lib/data/schema";
	import { formatNumber } from "$lib/format";
	import { m } from "$lib/paraglide/messages.js";
	import type { HPIChoice } from "$lib/widgets/map/hpi-choices";
	import HPIFieldPicker from "./HPIFieldPicker.svelte";

	/**
	 * Ranked tracts' fields: the chosen HPI fields in column order, each with Move up, Move down and
	 * Remove (named for the field), then an "Add a field" picker of the fields not chosen (hidden at
	 * the most). Every change is announced, and focus stays on a sensible control.
	 */
	let {
		fields,
		choices,
		onadd,
		onremove,
		onmove
	}: {
		/** The chosen fields' ids, in column order. */
		fields: readonly string[];
		/** Every field offered, in meta's group order (`hpiChoicesOf`). */
		choices: readonly HPIChoice[];
		onadd: (id: string) => void;
		onremove: (index: number) => void;
		onmove: (index: number, by: -1 | 1) => void;
	} = $props();

	const labelOf = (id: string) => choices.find((c) => c.id === id)?.label ?? id;
	const unchosen = $derived(choices.filter((c) => !fields.includes(c.id)));
	const full = $derived(fields.length >= LIMITS.LAYERS_MAX);

	let root = $state<HTMLElement>();
	let status = $state("");

	/** Focus a row's control, or the add picker when the row (or control) is gone or disabled. */
	function focusControl(id: string | undefined, control: string) {
		const el =
			id !== undefined
				? root?.querySelector<HTMLButtonElement>(
						`[data-field="${CSS.escape(id)}"] [data-${control}]`
					)
				: null;
		if (el && !el.disabled) el.focus();
		else {
			// The add picker, or (every field chosen) the list's first enabled control.
			(
				root?.querySelector<HTMLElement>("[data-add] button") ??
				root?.querySelector<HTMLElement>("[data-field] button:not(:disabled)")
			)?.focus();
		}
	}

	/** Announces `text`; the same text again is cleared first, so it is read again. */
	async function announce(text: string) {
		status = "";
		await tick();
		status = text;
	}

	async function move(index: number, by: -1 | 1) {
		const id = fields[index];
		onmove(index, by);
		await tick();
		const position = fields.indexOf(id);
		announce(
			m.get_data_hpi_field_moved({
				field: labelOf(id),
				position: formatNumber(position + 1),
				count: formatNumber(fields.length)
			})
		);
		// Keep the same button; at an end it's now disabled, so the other move button.
		const same = by < 0 ? "up" : "down";
		const other = by < 0 ? "down" : "up";
		const el = root?.querySelector<HTMLButtonElement>(
			`[data-field="${CSS.escape(id)}"] [data-${same}]`
		);
		focusControl(id, el && !el.disabled ? same : other);
	}

	async function remove(index: number) {
		const id = fields[index];
		onremove(index);
		await tick();
		announce(m.get_data_hpi_field_removed({ field: labelOf(id) }));
		// The field that took its place, else the one before it.
		const next = fields[Math.min(index, fields.length - 1)];
		focusControl(next, "remove");
	}

	async function add(id: string) {
		onadd(id);
		await tick();
		const position = fields.indexOf(id);
		if (position < 0) return;
		announce(
			m.get_data_hpi_field_added({
				field: labelOf(id),
				position: formatNumber(position + 1)
			})
		);
		// The picker hides at the most, or when every field is chosen: keep focus in the list.
		if (full || !unchosen.length) focusControl(id, "up");
	}
</script>

<div bind:this={root} class="flex flex-col gap-2">
	<ol class="flex flex-col gap-1" aria-label={m.get_data_hpi_fields_label()}>
		{#each fields as id, index (id)}
			{@const name = labelOf(id)}
			<li
				data-field={id}
				class="border-card-border flex items-center gap-1 rounded-(--radius-control) border px-2 py-1 text-sm"
			>
				<span class="min-w-0 flex-1">{name}</span>
				<Button
					variant="ghost"
					size="icon-sm"
					data-up
					disabled={index === 0}
					aria-label={m.get_data_hpi_move_up({ field: name })}
					onclick={() => move(index, -1)}
				>
					<ArrowUpIcon class="size-4" aria-hidden="true" />
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					data-down
					disabled={index === fields.length - 1}
					aria-label={m.get_data_hpi_move_down({ field: name })}
					onclick={() => move(index, 1)}
				>
					<ArrowDownIcon class="size-4" aria-hidden="true" />
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					data-remove
					disabled={fields.length <= 1}
					aria-label={m.get_data_hpi_remove_field({ field: name })}
					onclick={() => remove(index)}
				>
					<XIcon class="size-4" aria-hidden="true" />
				</Button>
			</li>
		{/each}
	</ol>
	{#if full}
		<p class="text-muted-foreground text-xs">
			{m.get_data_hpi_fields_full({ max: formatNumber(LIMITS.LAYERS_MAX) })}
		</p>
	{:else if unchosen.length}
		<div data-add>
			<HPIFieldPicker
				choices={unchosen}
				value=""
				none={false}
				label={m.get_data_hpi_add_field()}
				placeholder={m.get_data_hpi_add_field()}
				onchange={add}
			/>
		</div>
	{/if}
	<div role="status" class="sr-only">{status}</div>
</div>
