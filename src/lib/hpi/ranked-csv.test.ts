import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import type { CatalogEntry } from "$lib/data/metadata";
import { m } from "$lib/paraglide/messages.js";
import { attributionLines } from "./csv-shared";
import { rankedColumns, rankedRows, sortRows, defaultSort } from "./ranked";
import { downloadRankedCsv, rankedCsv } from "./ranked-csv";

const fake = vi.hoisted(() => ({
	meta: null as unknown,
	catalog: undefined as unknown,
	found: { tracts: [], missing: [] } as unknown,
	calls: [] as unknown[][]
}));
vi.mock("$lib/data", () => ({
	getMetadata: () => ({ catalog: async () => fake.catalog }),
	getResolvers: () => ({
		regions: {
			resolve: async (_type: string, code: string) => ({ id: code, name: `Name ${code}` })
		}
	})
}));
vi.mock("$lib/data/hpi-meta", () => ({ hpiMeta: async () => fake.meta }));
vi.mock("$lib/data/hpi-tracts", async (orig) => ({
	...(await orig<object>()),
	hpiTractsIn: async (...args: unknown[]) => {
		fake.calls.push(args);
		return fake.found;
	}
}));

const field = (
	column: string,
	role: string,
	group: string,
	percentile = true,
	format = "number"
) => ({
	column,
	role,
	group,
	format,
	precision: 1,
	percentile,
	healthier: percentile ? "higher" : null,
	source: "",
	summary: "",
	description: "",
	link: null
});

const META = {
	attribution: {
		credit: "California Healthy Places Index, Public Health Alliance",
		citation: "HPI 3.0. Accessed {date}.",
		copyright: 'Copyright one.\nCopyright two, with "quotes".\n\n',
		license: "Used under license",
		url: "https://healthyplacesindex.org"
	},
	texts: { not_scored: "HPI does not score this tract.", not_covered: "HPI has no row here." },
	fields: {
		"hpi-score": field("hpi", "overall", "overall"),
		"hpi-life-expectancy": field("leb", "overall", "overall"),
		"hpi-housing": field("housing", "policy-area", "housing"),
		"hpi-homeownership": field("homeownership", "indicator", "housing", true, "percent"),
		"hpi-population": field("population", "context", "context", false)
	},
	groups: [
		{ key: "overall", label: "Overall", entry_types: ["hpi-score", "hpi-life-expectancy"] },
		{
			key: "housing",
			label: "Housing",
			entry_type: "hpi-housing",
			entry_types: ["hpi-homeownership"]
		},
		{ key: "context", label: "About the people", entry_types: ["hpi-population"] }
	],
	scales: {},
	outline: null
} as unknown as HPIMeta;

const CATALOG = [
	{
		id: "hpi",
		label: "HPI",
		geographies: [],
		entryTypes: [
			{ id: "hpi-score", label: "Healthy Places Index score", units: "score" },
			{ id: "hpi-life-expectancy", label: "Life expectancy", units: "years" },
			{ id: "hpi-housing", label: "Housing, with care", units: "score" },
			{ id: "hpi-homeownership", label: "Homeownership", units: "%" },
			{ id: "hpi-population", label: "Population", units: "people" }
		]
	}
] as unknown as CatalogEntry[];

const tract = (over: object = {}) =>
	({
		name: "Census Tract 5.02, Fresno County",
		tract: "06019000502",
		hpi_quartile: 2,
		least_healthy_25pct: false,
		hpi: 0.21,
		hpi_p: 0.23,
		homeownership: 0.555,
		homeownership_p: 0.7,
		population: 4254,
		...over
	}) as unknown as HPITract;

const NOW = new Date("2026-12-15T20:00:00Z");
const lines = (csv: string) => csv.split("\r\n");
const FIELDS = ["hpi-score", "hpi-homeownership", "hpi-population"];
const columns = () => rankedColumns(META, CATALOG, FIELDS);
const rowsOf = (tracts: HPITract[]) => {
	const cols = columns();
	return sortRows(rankedRows(tracts, cols), cols, defaultSort(cols));
};
const csv = (tracts: HPITract[], notes = { leastHealthyOnly: false, edge: false }) =>
	rankedCsv(META, columns(), rowsOf(tracts), notes, NOW);

beforeEach(() => {
	fake.meta = META;
	fake.catalog = CATALOG;
	fake.found = { tracts: [], missing: [] };
	fake.calls = [];
});

describe("rankedCsv", () => {
	it("attribution lines first, then the switch and edge notes", () => {
		const out = lines(csv([tract()], { leastHealthyOnly: true, edge: true }));
		const attribution = attributionLines(META, NOW);
		expect(out.slice(0, attribution.length)).toEqual(
			attribution.map((l) => `"${l.replaceAll('"', '""')}"`)
		);
		const n = attribution.length;
		expect(out[n]).toBe(`"${m.hpi_ranked_csv_least_healthy_only()}"`);
		expect(out[n + 1]).toBe(`"${m.hpi_ranked_edge_note()}"`);
		expect(out[n + 2]).toBe("");
		expect(out[n + 3]).toMatch(/^tract,/);
		const plain = lines(csv([tract()]));
		expect(plain[attribution.length]).toBe("");
	});

	it("the missing-areas note follows the others", () => {
		const note = "Nowhere couldn't be found, so its tracts aren't listed.";
		const out = lines(
			rankedCsv(
				META,
				columns(),
				rowsOf([tract()]),
				{ leastHealthyOnly: true, edge: true, missing: note },
				NOW
			)
		);
		const n = attributionLines(META, NOW).length;
		expect(out[n + 2]).toBe(`"${note}"`);
		expect(out[n + 3]).toBe("");
	});

	it("header names each field's value, unit and percentile", () => {
		const out = lines(csv([tract()]));
		expect(out.find((l) => l.startsWith("tract,"))).toBe(
			"tract,tract_name,least_healthy_25pct," +
				"hpi-score_value,hpi-score_unit,hpi-score_percentile," +
				"hpi-homeownership_value,hpi-homeownership_unit,hpi-homeownership_percentile," +
				"hpi-population_value,hpi-population_unit,hpi-population_percentile"
		);
	});

	it("percent values ×100, percentiles stay 0–1, context percentile empty", () => {
		const out = lines(csv([tract()]));
		const row = out[out.findIndex((l) => l.startsWith("tract,")) + 1];
		expect(row).toBe(
			'06019000502,"Census Tract 5.02, Fresno County",false,0.21,score,0.23,55.5,%,0.7,4254,people,'
		);
	});

	it("rows in the default sort, unscored last", () => {
		const a = tract({ tract: "06019000100", hpi_p: 0.9 });
		const b = tract({ tract: "06019000200", hpi_p: 0.1 });
		const c = tract({ tract: "06019000300", hpi_p: null, hpi: null, hpi_quartile: null });
		const out = lines(csv([a, c, b]));
		const body = out.slice(out.findIndex((l) => l.startsWith("tract,")) + 1, -1);
		expect(body.map((l) => l.split(",")[0])).toEqual(["06019000200", "06019000100", "06019000300"]);
		expect(out.at(-1)).toBe("");
	});

	it("least_healthy empty when unscored, true or false when scored", () => {
		const yes = tract({ tract: "06019000100", least_healthy_25pct: true, hpi_p: 0.1 });
		const no = tract({ tract: "06019000200", least_healthy_25pct: false, hpi_p: 0.5 });
		const none = tract({
			tract: "06019000300",
			least_healthy_25pct: null,
			hpi_quartile: null,
			hpi_p: null
		});
		const out = lines(csv([none, no, yes]));
		const body = out.slice(out.findIndex((l) => l.startsWith("tract,")) + 1, -1);
		expect(body.find((l) => l.startsWith("06019000100"))).toContain(",true,");
		expect(body.find((l) => l.startsWith("06019000200"))).toContain(",false,");
		expect(body.find((l) => l.startsWith("06019000300"))).toMatch(/^06019000300,[^,]*,[^,]*,,/);
	});
});

describe("downloadRankedCsv", () => {
	const save = vi.fn();
	beforeEach(() => save.mockClear());
	const cfg = (data: object) =>
		({
			layers: FIELDS.map((entryType) => ({ dataset: "hpi", entryType })),
			...data
		}) as never;

	it("lists the Valley with no area, notes the switch, names the file", async () => {
		fake.found = { tracts: [tract()], missing: [] };
		await downloadRankedCsv(cfg({}), save, { leastHealthyOnly: true });
		expect(fake.calls[0].slice(0, 2)).toEqual([[], true]);
		const [name, contents, type] = save.mock.calls[0];
		expect(type).toBe("text/csv");
		expect(name).toMatch(/^ranked-tracts-san-joaquin-valley\.csv$/);
		expect(contents).toContain(m.hpi_ranked_csv_least_healthy_only());
		expect(contents).not.toContain(m.hpi_ranked_edge_note());
	});

	it("writes the rows in the default sort, unscored last", async () => {
		fake.found = {
			tracts: [
				tract({ tract: "06019000100", hpi_p: 0.9 }),
				tract({ tract: "06019000300", hpi_p: null, hpi_quartile: null }),
				tract({ tract: "06019000200", hpi_p: 0.1 })
			],
			missing: []
		};
		await downloadRankedCsv(cfg({}), save, {});
		const out = lines(save.mock.calls[0][1]);
		const body = out.slice(out.findIndex((l) => l.startsWith("tract,")) + 1, -1);
		expect(body.map((l) => l.split(",")[0])).toEqual(["06019000200", "06019000100", "06019000300"]);
	});

	it("an edge area adds the edge note; missing areas add their note", async () => {
		fake.found = {
			tracts: [tract()],
			missing: [{ type: "city", code: "gone" }]
		};
		await downloadRankedCsv(
			cfg({
				selection: { ids: ["county:06019", "city:gone"] }
			}),
			save,
			{}
		);
		const contents = save.mock.calls[0][1] as string;
		expect(contents).toContain(m.hpi_ranked_edge_note());
		expect(contents).toContain(m.hpi_ranked_missing({ areas: "Name gone", count: 1 }));
		expect(save.mock.calls[0][0]).toBe("ranked-tracts-name-06019-and-name-gone.csv");
	});

	it("a school or point downloads nothing and asks for no tracts", async () => {
		await expect(
			downloadRankedCsv(cfg({ place: { kind: "point", lat: 36, lon: -119 } }), save, {})
		).rejects.toThrow();
		expect(fake.calls).toHaveLength(0);
		expect(save).not.toHaveBeenCalled();
	});

	it("an unavailable catalog fails rather than writing ids", async () => {
		fake.catalog = "unavailable";
		await expect(downloadRankedCsv(cfg({}), save, {})).rejects.toThrow();
		expect(save).not.toHaveBeenCalled();
	});
});
