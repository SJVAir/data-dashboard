import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import type { CatalogEntry } from "$lib/data/metadata";
import { profileFileName } from "$lib/sharing/file-names";
import { attributionLines, downloadProfileCsv, profileCsv } from "./profile-csv";
import { m } from "$lib/paraglide/messages.js";
import { citationText } from "./format";
import { profileOf } from "./profile";

const fake = vi.hoisted(() => ({
	record: null as unknown,
	meta: null as unknown,
	catalog: undefined as unknown
}));
vi.mock("$lib/data", () => ({ getMetadata: () => ({ catalog: async () => fake.catalog }) }));
vi.mock("$lib/data/hpi-meta", () => ({
	hpiMeta: async () => fake.meta,
	hpiTract: async () => fake.record,
	hpiScale: () => null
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
		hpi: 0.21,
		hpi_p: 0.23,
		leb: null,
		leb_p: null,
		housing: 0.1,
		housing_p: 0.2,
		homeownership: 0.6,
		homeownership_p: 0.7,
		population: 4254,
		...over
	}) as unknown as HPITract;

const NOW = new Date("2026-12-15T20:00:00Z");
const CODE = "06019000502";
const quote = (text: string) => `"${text}"`;
const lines = (csv: string) => csv.split("\r\n");

describe("profileCsv", () => {
	it("starts with the credit, dated citation, one line per copyright paragraph, licence and url", () => {
		const out = attributionLines(META, NOW);
		expect(out).toEqual([
			"Data: California Healthy Places Index, Public Health Alliance",
			citationText(META, NOW),
			"Copyright one.",
			'Copyright two, with "quotes".',
			"Used under license",
			"https://healthyplacesindex.org"
		]);
		const csv = profileCsv(META, profileOf(META, tract(), CATALOG), CODE, NOW);
		const top = lines(csv).slice(0, 6);
		expect(top[0]).toBe(quote(m.hpi_profile_credit({ credit: META.attribution.credit })));
		expect(top[0]).toBe('"Data: California Healthy Places Index, Public Health Alliance"');
		expect(top[1]).toBe(quote(citationText(META, NOW)));
		expect(top[3]).toBe('"Copyright two, with ""quotes""."');
		expect(top[5]).toBe('"https://healthyplacesindex.org"');
		expect(lines(csv)[6]).toBe("");
		expect(lines(csv)[7]).toBe("tract,tract_name,group,entry_type,field,value,unit,percentile");
	});

	it("unscored adds the not_scored line and keeps every row with empty ranks", () => {
		const unscored = tract({ hpi_quartile: null, hpi: null, hpi_p: null, housing_p: null });
		const out = lines(profileCsv(META, profileOf(META, unscored, CATALOG), CODE, NOW));
		expect(out[6]).toBe('"HPI does not score this tract."');
		expect(out[7]).toBe("");
		expect(out[8]).toContain("tract,tract_name");
		const rows = out.slice(9, -1);
		expect(rows).toHaveLength(5);
		expect(rows[2]).toContain(",Housing,hpi-housing,");
		expect(rows[2].endsWith(",0.1,score,")).toBe(true);
		expect(rows[0]).toBe(
			'06019000502,"Census Tract 5.02, Fresno County",Overall,hpi-score,Healthy Places Index score,,score,'
		);
	});

	it("not covered has the note and only the header", () => {
		const out = lines(profileCsv(META, null, CODE, NOW));
		expect(out[6]).toBe('"HPI has no row here."');
		expect(out[7]).toBe("");
		expect(out[8]).toBe("tract,tract_name,group,entry_type,field,value,unit,percentile");
		expect(out.slice(9)).toEqual([""]);
	});

	it("rows follow profile order with entry types", () => {
		const out = lines(profileCsv(META, profileOf(META, tract(), CATALOG), CODE, NOW));
		const rows = out.slice(8, -1).map((l) => l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/));
		expect(rows.map((r) => r[3])).toEqual([
			"hpi-score",
			"hpi-life-expectancy",
			"hpi-housing",
			"hpi-homeownership",
			"hpi-population"
		]);
		expect(rows.map((r) => r[2])).toEqual([
			"Overall",
			"Overall",
			"Housing",
			"Housing",
			"About the people"
		]);
		expect(rows[0].slice(5)).toEqual(["0.21", "score", "0.23"]);
		// A blank value and a context field's percentile are empty.
		expect(rows[1].slice(5)).toEqual(["", "years", ""]);
		expect(rows[4].slice(5)).toEqual(["4254", "people", ""]);
		expect(out.at(-1)).toBe("");
	});

	it("a percent field's value is written ×100 beside its %, free of float noise; its percentile stays 0–1", () => {
		const csv = profileCsv(
			META,
			profileOf(META, tract({ homeownership: 0.555, homeownership_p: 0.7 }), CATALOG),
			CODE,
			NOW
		);
		const row = lines(csv).find((l) => l.includes(",hpi-homeownership,"));
		expect(row?.endsWith(",Homeownership,55.5,%,0.7")).toBe(true);
		const tiny = profileCsv(
			META,
			profileOf(META, tract({ homeownership: 0.07 }), CATALOG),
			CODE,
			NOW
		);
		expect(lines(tiny).find((l) => l.includes(",hpi-homeownership,"))).toContain(",7,%,");
		// Every published digit is kept (HPI publishes 15 significant digits).
		const long = profileCsv(
			META,
			profileOf(META, tract({ homeownership: 0.22883487007544 }), CATALOG),
			CODE,
			NOW
		);
		expect(lines(long).find((l) => l.includes(",hpi-homeownership,"))).toContain(
			",22.883487007544,%,"
		);
		// A number field is left as published.
		expect(lines(csv).find((l) => l.includes(",hpi-housing,"))).toContain(",0.1,score,0.2");
	});

	it("drops an empty licence or url from the attribution", () => {
		const meta = {
			...META,
			attribution: { ...META.attribution, license: "", url: " " }
		} as HPIMeta;
		expect(attributionLines(meta, NOW)).toEqual([
			"Data: California Healthy Places Index, Public Health Alliance",
			citationText(meta, NOW),
			"Copyright one.",
			'Copyright two, with "quotes".'
		]);
	});

	it("a value with a comma or quote is quoted", () => {
		const out = profileCsv(META, profileOf(META, tract(), CATALOG), CODE, NOW);
		expect(out).toContain(',"Census Tract 5.02, Fresno County",');
		expect(out).toContain(',"Housing, with care",');
	});
});

describe("profileFileName", () => {
	it("slugs the tract name without dates", () => {
		expect(profileFileName("Census Tract 5.02, Fresno County")).toBe(
			"neighborhood-profile-census-tract-502-fresno-county.csv"
		);
	});
});

describe("downloadProfileCsv", () => {
	const saved: { name: string; contents: string; type: string }[] = [];
	const save = (name: string, contents: string, type: string) => {
		saved.push({ name, contents, type });
	};
	const config = { place: { kind: "region", type: "tract", code: CODE }, layers: [] } as never;
	beforeEach(() => {
		saved.length = 0;
		fake.meta = META;
		fake.catalog = CATALOG;
	});

	it("a tract HPI has no row for saves the note and only the header, named from the code", async () => {
		fake.record = null;
		await downloadProfileCsv(config, save);
		expect(saved).toHaveLength(1);
		expect(saved[0].name).toBe(profileFileName(CODE));
		const out = lines(saved[0].contents);
		expect(out[6]).toBe('"HPI has no row here."');
		expect(out[8]).toBe("tract,tract_name,group,entry_type,field,value,unit,percentile");
		expect(out.slice(9)).toEqual([""]);
	});

	it("an unscored tract saves the note and every row", async () => {
		fake.record = tract({ hpi_quartile: null, hpi: null, hpi_p: null });
		await downloadProfileCsv(config, save);
		expect(saved[0].name).toBe(profileFileName("Census Tract 5.02, Fresno County"));
		const out = lines(saved[0].contents);
		expect(out[6]).toBe('"HPI does not score this tract."');
		expect(out.slice(9, -1)).toHaveLength(5);
	});

	it("throws, saving nothing, when the dataset catalog is unavailable", async () => {
		fake.record = tract();
		fake.catalog = "unavailable";
		await expect(downloadProfileCsv(config, save)).rejects.toThrow();
		expect(saved).toHaveLength(0);
	});
});
