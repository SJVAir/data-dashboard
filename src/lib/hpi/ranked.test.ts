import { describe, expect, it } from "vitest";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import type { CatalogEntry } from "$lib/data/metadata";
import {
	defaultSort,
	rankedColumns,
	rankedCounts,
	rankedRows,
	sortRows,
	type RankedSort
} from "./ranked";

const field = (column: string, percentile: boolean) => ({
	column,
	role: percentile ? "indicator" : "context",
	group: "g",
	format: "number",
	precision: 1,
	percentile,
	healthier: percentile ? "higher" : null,
	source: "",
	summary: "",
	description: "",
	link: null
});
const META = {
	fields: { "hpi-score": field("hpi", true), "hpi-population": field("population", false) },
	groups: []
} as unknown as HPIMeta;
const CATALOG = [
	{ id: "hpi", entryTypes: [{ id: "hpi-score", label: "HPI score", units: "pts" }] }
] as unknown as CatalogEntry[];

const tract = (
	code: string,
	name: string,
	p: number | null,
	pop: number | null,
	q = 1,
	lh = true
) =>
	({
		tract: code,
		name,
		hpi: p === null ? null : p * 100,
		hpi_p: p,
		population: pop,
		hpi_quartile: q === 0 ? null : q,
		least_healthy_25pct: lh
	}) as unknown as HPITract;

describe("rankedColumns with a repeated field", () => {
	it("makes one column for an id it has already emitted", () => {
		const c = rankedColumns(META, CATALOG, ["hpi-score", "hpi-score", "hpi-population"]);
		expect(c.map((x) => x.id)).toEqual(["hpi-score", "hpi-population"]);
	});
});

const cols = rankedColumns(META, CATALOG, ["hpi-score", "hpi-population"]);
const codes = (rows: { code: string }[]) => rows.map((r) => r.code);

describe("ranked rows", () => {
	it("columns follow field order", () => {
		const c = rankedColumns(META, CATALOG, ["hpi-population", "hpi-score"]);
		expect(c.map((x) => x.id)).toEqual(["hpi-population", "hpi-score"]);
		expect(c[1]).toMatchObject({ label: "HPI score", units: "pts" });
		expect(c[0]).toMatchObject({ label: "hpi-population", units: "" });
	});
	it("unknown field is left out", () => {
		expect(rankedColumns(META, CATALOG, ["nope", "hpi-score"]).map((x) => x.id)).toEqual([
			"hpi-score"
		]);
	});
	it("rows read values through each column", () => {
		const [row] = rankedRows([tract("1", "A", 0.2, 50, 0, false)], cols);
		expect(row).toMatchObject({ code: "1", name: "A", scored: false, leastHealthy: false });
		expect(row.cells).toEqual([
			{ value: 20, percentile: 0.2 },
			{ value: 50, percentile: null }
		]);
	});
	it("default sort is the first field, least healthy first", () => {
		const rows = rankedRows([tract("1", "A", 0.9, 1), tract("2", "B", 0.1, 1)], cols);
		const sort = defaultSort(cols);
		expect(sort).toEqual({ key: { by: "field", index: 0 }, dir: "asc" });
		expect(codes(sortRows(rows, cols, sort))).toEqual(["2", "1"]);
	});
	it("default sort with no columns is by tract", () => {
		expect(defaultSort([])).toEqual({ key: { by: "tract" }, dir: "asc" });
	});
	it("nulls last in both directions", () => {
		const rows = rankedRows(
			[tract("1", "A", null, 1), tract("2", "B", 0.5, 1), tract("3", "C", 0.1, 1)],
			cols
		);
		const s = (dir: "asc" | "desc"): RankedSort => ({ key: { by: "field", index: 0 }, dir });
		expect(codes(sortRows(rows, cols, s("asc")))).toEqual(["3", "2", "1"]);
		expect(codes(sortRows(rows, cols, s("desc")))).toEqual(["2", "3", "1"]);
	});
	it("a field with percentiles sorts by percentile, not value", () => {
		const a = { ...tract("1", "A", 0.9, 1), hpi: 10 } as unknown as HPITract;
		const b = { ...tract("2", "B", 0.1, 1), hpi: 90 } as unknown as HPITract;
		const rows = rankedRows([a, b], cols);
		expect(codes(sortRows(rows, cols, defaultSort(cols)))).toEqual(["2", "1"]);
	});
	it("context field sorts by value", () => {
		const rows = rankedRows([tract("1", "A", 0.1, 30), tract("2", "B", 0.2, 10)], cols);
		expect(codes(sortRows(rows, cols, { key: { by: "field", index: 1 }, dir: "asc" }))).toEqual([
			"2",
			"1"
		]);
	});
	it("tract names sort numerically (Census Tract 2 before 10)", () => {
		const rows = rankedRows(
			[tract("a", "Census Tract 10", 0, 0), tract("b", "Census Tract 2", 0, 0)],
			cols
		);
		expect(codes(sortRows(rows, cols, { key: { by: "tract" }, dir: "asc" }))).toEqual(["b", "a"]);
		expect(codes(sortRows(rows, cols, { key: { by: "tract" }, dir: "desc" }))).toEqual(["a", "b"]);
	});
	it("ties by code", () => {
		const rows = rankedRows([tract("2", "A", 0.5, 1), tract("1", "B", 0.5, 1)], cols);
		for (const dir of ["asc", "desc"] as const) {
			expect(codes(sortRows(rows, cols, { key: { by: "field", index: 0 }, dir }))).toEqual([
				"1",
				"2"
			]);
		}
	});
	it("tract sort ties by code", () => {
		const rows = rankedRows([tract("2", "Same", 0, 0), tract("1", "Same", 0, 0)], cols);
		for (const dir of ["asc", "desc"] as const) {
			expect(codes(sortRows(rows, cols, { key: { by: "tract" }, dir }))).toEqual(["1", "2"]);
		}
	});
	it("unknown least_healthy_25pct gives null", () => {
		const t = { ...tract("1", "A", 0, 0) } as unknown as Record<string, unknown>;
		delete t.least_healthy_25pct;
		expect(rankedRows([t as unknown as HPITract], cols)[0].leastHealthy).toBeNull();
	});
	it("counts", () => {
		const rows = rankedRows(
			[tract("1", "A", 0, 0, 1, true), tract("2", "B", 0, 0, 1, false)],
			cols
		);
		expect(rankedCounts(rows)).toEqual({ tracts: 2, leastHealthy: 1 });
	});
});
