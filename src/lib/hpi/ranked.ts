import type { HPIFieldInfo, HPIMeta, HPITract } from "@sjvair/sdk";
import type { CatalogEntry } from "$lib/data/metadata";
import { compareNames } from "$lib/format";
import { fieldValue, typeText } from "./profile";

export type RankedColumn = { id: string; label: string; units: string; info: HPIFieldInfo };
export type RankedCell = { value: number | null; percentile: number | null };
export type RankedRow = {
	code: string;
	name: string;
	scored: boolean;
	leastHealthy: boolean | null;
	cells: RankedCell[];
};
export type RankedSort = {
	key: { by: "tract" } | { by: "field"; index: number };
	dir: "asc" | "desc";
};

/**
 * The chosen fields as columns, in order; a repeated id is one column, and ids the meta doesn't
 * know are left out.
 */
export function rankedColumns(
	meta: HPIMeta,
	catalog: CatalogEntry[] | undefined,
	fields: string[]
): RankedColumn[] {
	return [...new Set(fields)].flatMap((id) =>
		Object.hasOwn(meta.fields, id) ? [{ id, ...typeText(catalog, id), info: meta.fields[id] }] : []
	);
}

export function rankedRows(tracts: HPITract[], columns: RankedColumn[]): RankedRow[] {
	return tracts.map((tract) => ({
		code: tract.tract,
		name: tract.name,
		scored: tract.hpi_quartile !== null,
		leastHealthy: tract.least_healthy_25pct ?? null,
		cells: columns.map((column) => fieldValue(tract, column.info))
	}));
}

export function defaultSort(columns: RankedColumn[]): RankedSort {
	if (columns.length === 0) return { key: { by: "tract" }, dir: "asc" };
	return { key: { by: "field", index: 0 }, dir: "asc" };
}

export function sortRows(
	rows: RankedRow[],
	columns: RankedColumn[],
	sort: RankedSort
): RankedRow[] {
	const sign = sort.dir === "asc" ? 1 : -1;
	const key = sort.key;
	if (key.by === "tract") {
		return [...rows].sort(
			(a, b) => sign * compareNames(a.name, b.name) || compareNames(a.code, b.code)
		);
	}
	const byPercentile = columns[key.index]?.info.percentile ?? false;
	const read = (row: RankedRow): number | null => {
		const cell = row.cells[key.index];
		return cell ? (byPercentile ? cell.percentile : cell.value) : null;
	};
	return [...rows].sort((a, b) => {
		const x = read(a);
		const y = read(b);
		if (x === null || y === null) {
			if (x !== y) return x === null ? 1 : -1;
		} else if (x !== y) {
			return sign * (x - y);
		}
		return compareNames(a.code, b.code);
	});
}

export function rankedCounts(rows: RankedRow[]): { tracts: number; leastHealthy: number } {
	return {
		tracts: rows.length,
		leastHealthy: rows.filter((row) => row.leastHealthy === true).length
	};
}
