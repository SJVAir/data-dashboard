<script lang="ts">
	import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
	import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
	import type { HPIMeta } from "@sjvair/sdk";
	import { percentileText, valueText } from "$lib/hpi/format";
	import { sortRows, type RankedColumn, type RankedRow, type RankedSort } from "$lib/hpi/ranked";
	import { m } from "$lib/paraglide/messages.js";

	// The ranked tracts as a real table: a caption, column headers as sort buttons (aria-sort on
	// the sorted one), one row per tract with its name as a row header. The sort is the parent's
	// view state (never saved; kept when the data reloads, reset when the columns change). Every
	// row is shown: about a thousand at most.
	let {
		meta,
		columns,
		rows,
		caption,
		leastHealthyText,
		sort,
		onsort,
		onopen
	}: {
		meta: HPIMeta;
		columns: RankedColumn[];
		rows: RankedRow[];
		caption: string;
		/** The ⚑'s words, for screen readers (meta's wording for the least healthy quarter). */
		leastHealthyText: string;
		sort: RankedSort;
		onsort: (sort: RankedSort) => void;
		/** Opens a tract's profile; none where hand-offs are hidden (names are plain text). */
		onopen?: (code: string) => void;
	} = $props();

	const sorted = $derived(sortRows(rows, columns, sort));

	function same(a: RankedSort["key"], b: RankedSort["key"]): boolean {
		return a.by === b.by && (a.by === "tract" || (b.by === "field" && a.index === b.index));
	}

	/** A header's sort: the sorted one turns around; another starts ascending (least healthy first). */
	function sortBy(key: RankedSort["key"]): void {
		onsort(
			same(sort.key, key) ? { key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
		);
	}

	function ariaSort(key: RankedSort["key"]): "ascending" | "descending" | undefined {
		if (!same(sort.key, key)) return undefined;
		return sort.dir === "asc" ? "ascending" : "descending";
	}
</script>

{#snippet header(key: RankedSort["key"], label: string, sticky: boolean)}
	{@const state = ariaSort(key)}
	<th
		scope="col"
		aria-sort={state}
		class={[
			"bg-card border-border sticky top-0 border-b px-2 py-1 text-left align-bottom font-medium",
			sticky ? "left-0 z-20" : "z-10"
		]}
	>
		<button
			type="button"
			class="hover:bg-secondary focus-visible:ring-ring -mx-1 inline-flex min-h-6 items-center gap-1 rounded-(--radius-control) px-1 text-left outline-hidden focus-visible:ring-2"
			onclick={() => sortBy(key)}
		>
			{label}
			{#if state === "ascending"}
				<ArrowUpIcon aria-hidden="true" class="size-3.5 shrink-0" />
			{:else if state === "descending"}
				<ArrowDownIcon aria-hidden="true" class="size-3.5 shrink-0" />
			{/if}
		</button>
	</th>
{/snippet}

{#snippet name(row: RankedRow)}
	{#if row.leastHealthy}<span aria-hidden="true" class="mr-1">⚑</span
		>{/if}{row.name}{#if row.leastHealthy}<span class="sr-only"> {leastHealthyText}</span>{/if}
{/snippet}

<table class="w-full border-separate border-spacing-0 text-xs">
	<caption class="sr-only">{caption}</caption>
	<thead>
		<tr>
			{@render header({ by: "tract" }, m.hpi_ranked_tract(), true)}
			{#each columns as column, index (column.id)}
				{@render header({ by: "field", index }, column.label, false)}
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each sorted as row (row.code)}
			<tr data-ranked-tract={row.code}>
				<th
					scope="row"
					class="bg-card border-border sticky left-0 z-10 min-w-32 border-b px-2 py-1 text-left align-top font-normal"
				>
					{#if onopen}
						<button
							type="button"
							class="text-primary hover:bg-secondary focus-visible:ring-ring -mx-1 rounded-(--radius-control) px-1 text-left underline-offset-2 outline-hidden hover:underline focus-visible:ring-2"
							onclick={() => onopen(row.code)}
						>
							{@render name(row)}
						</button>
					{:else}
						{@render name(row)}
					{/if}
				</th>
				{#each columns as column, index (column.id)}
					{@const cell = row.cells[index]}
					<td class="border-border border-b px-2 py-1 align-top">
						{#if cell && cell.value !== null}
							<span class="flex flex-col">
								{#if column.info.percentile && cell.percentile !== null}
									<span>{percentileText(meta, column.id, cell.percentile)}</span>
								{/if}
								<span class={column.info.percentile ? "text-muted-foreground" : ""}>
									{valueText(column.info, cell.value, column.units)}
								</span>
							</span>
						{:else}
							<span class="text-muted-foreground">
								{row.scored ? meta.texts.no_value : meta.texts.no_score_label}
							</span>
						{/if}
					</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>
