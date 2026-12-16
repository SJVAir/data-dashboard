import type { HPIMeta } from "@sjvair/sdk";
import { cell, plain, type CsvResult } from "$lib/data/csv";
import { getMetadata } from "$lib/data";
import { hpiMeta } from "$lib/data/hpi-meta";
import { hpiTractsIn, withinMode } from "$lib/data/hpi-tracts";
import type { WidgetDataConfig } from "$lib/data/schema";
import type { FileAccess } from "$lib/platform/types";
import { m } from "$lib/paraglide/messages.js";
import { rankedFileName } from "$lib/sharing/file-names";
import { HPI } from "$lib/widgets/hpi-types";
import { rankedOptions } from "$lib/widgets/hpi-ranked/options";
import { attributionLines, fileNumber, quote } from "./csv-shared";
import {
	defaultSort,
	rankedColumns,
	rankedRows,
	sortRows,
	type RankedColumn,
	type RankedRow
} from "./ranked";
import {
	areasInWords,
	missingAreasNote,
	rankedAreaNames,
	rankedAreas,
	rankedNotArea
} from "./ranked-areas";

export type RankedCsvNotes = { leastHealthyOnly: boolean; edge: boolean; missing?: string | null };

/**
 * The list as CSV (RFC 4180, CRLF): HPI's attribution lines, the notes that apply (the switch,
 * the edge, the areas not found), a blank line, a header (`tract`, `tract_name`,
 * `least_healthy_25pct`, then each field's `_value`, `_unit` and `_percentile`) and one row per
 * tract in the order given. Percent values are ×100 as the profile's file writes them;
 * percentiles stay 0–1 (empty for a context field); `least_healthy_25pct` is empty when HPI
 * doesn't score the tract.
 */
export function rankedCsv(
	meta: HPIMeta,
	columns: RankedColumn[],
	rows: RankedRow[],
	notes: RankedCsvNotes,
	now: Date
): string {
	const lines = attributionLines(meta, now).map(quote);
	if (notes.leastHealthyOnly) lines.push(quote(m.hpi_ranked_csv_least_healthy_only()));
	if (notes.edge) lines.push(quote(m.hpi_ranked_edge_note()));
	if (notes.missing) lines.push(quote(notes.missing));
	const num = (n: number | null) => (n === null ? "" : plain(n));
	lines.push(
		"",
		[
			"tract",
			"tract_name",
			"least_healthy_25pct",
			...columns.flatMap((c) => [`${c.id}_value`, `${c.id}_unit`, `${c.id}_percentile`])
		].join(",")
	);
	for (const row of rows) {
		const flag = row.scored && row.leastHealthy !== null ? String(row.leastHealthy) : "";
		lines.push(
			[
				row.code,
				row.name,
				flag,
				...columns.flatMap((c, i) => [
					num(fileNumber(row.cells[i]?.value ?? null, c.info.format)),
					c.units,
					num(row.cells[i]?.percentile ?? null)
				])
			]
				.map(cell)
				.join(",")
		);
	}
	return `${lines.join("\r\n")}\r\n`;
}

/**
 * Saves Ranked tracts' CSV through the platform: exactly the list the widget shows (the same
 * areas, switch and sort). Throws for a school or point place (not an area; never the whole
 * Valley), when the data can't be loaded, or the catalog is unavailable, so a file never has ids
 * for labels.
 */
export async function downloadRankedCsv(
	config: WidgetDataConfig,
	save: FileAccess["save"],
	options?: unknown
): Promise<CsvResult> {
	if (rankedNotArea(config)) throw new Error("A school or point isn't an area");
	const areas = rankedAreas(config);
	const { leastHealthyOnly } = rankedOptions(options);
	const [meta, catalog, listed, names] = await Promise.all([
		hpiMeta(),
		getMetadata().catalog(),
		hpiTractsIn(areas, leastHealthyOnly),
		rankedAreaNames(areas)
	]);
	if (catalog === "unavailable") throw new Error("The dataset catalog is unavailable");
	const known = catalog.find((entry) => entry.id === HPI)?.entryTypes ?? [];
	const fields = config.layers.flatMap((l) =>
		l.dataset === HPI && l.entryType && known.some((t) => t.id === l.entryType) ? [l.entryType] : []
	);
	const columns = rankedColumns(meta, catalog, fields);
	const rows = sortRows(rankedRows(listed.tracts, columns), columns, defaultSort(columns));
	const csv = rankedCsv(
		meta,
		columns,
		rows,
		{
			leastHealthyOnly,
			edge: areas.some((area) => withinMode(area.type) === "overlaps"),
			missing: missingAreasNote(listed.missing, names)
		},
		new Date()
	);
	const label = areas.length === 0 ? m.hpi_ranked_valley() : areasInWords(areas, names);
	save(rankedFileName(label), csv, "text/csv");
	return { skipped: [] };
}
