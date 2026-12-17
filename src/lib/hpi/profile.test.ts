import { describe, expect, it } from "vitest";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import type { CatalogEntry } from "$lib/data/metadata";
import { fieldValue, profileOf } from "./profile";

const field = (column: string, role: string, group: string, percentile = true) => ({
	column,
	role,
	group,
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
	fields: {
		"hpi-score": field("hpi", "overall", "overall"),
		"hpi-life-expectancy": field("leb", "overall", "overall"),
		"hpi-housing": field("housing", "policy-area", "housing"),
		"hpi-homeownership": field("homeownership", "indicator", "housing"),
		"hpi-economic": field("economic", "policy-area", "economic"),
		"hpi-employed": field("employed", "indicator", "economic"),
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
		{
			key: "economic",
			label: "Economic",
			entry_type: "hpi-economic",
			entry_types: ["hpi-employed"]
		},
		{ key: "context", label: "About the people", entry_types: ["hpi-population"] }
	],
	scales: { "hpi-score": { name: "score scale" } },
	outline: null
} as unknown as HPIMeta;

const CATALOG = [
	{
		id: "hpi",
		label: "HPI",
		geographies: [],
		entryTypes: [
			{ id: "hpi-score", label: "HPI score", units: "" },
			{ id: "hpi-population", label: "Population", units: "people" }
		]
	}
] as unknown as CatalogEntry[];

const TRACT = {
	name: "Census Tract 1, Fresno County",
	tract: "06019000100",
	hpi_quartile: 2,
	hpi: 0.5,
	hpi_p: 0.35,
	leb: 78.2,
	leb_p: 0.4,
	housing: 0.1,
	housing_p: 0.2,
	homeownership: 0.6,
	homeownership_p: 0.7,
	economic: null,
	economic_p: null,
	employed: 0.9,
	employed_p: 0.8,
	population: 4254
} as unknown as HPITract;

describe("fieldValue", () => {
	it("reads the column and its percentile", () => {
		expect(fieldValue(TRACT, META.fields["hpi-score"])).toEqual({ value: 0.5, percentile: 0.35 });
	});
	it("reads an unknown column as blank", () => {
		expect(fieldValue(TRACT, { ...META.fields["hpi-score"], column: "nope" })).toEqual({
			value: null,
			percentile: null
		});
	});
	it("reads a null as blank", () => {
		expect(fieldValue(TRACT, META.fields["hpi-economic"])).toEqual({
			value: null,
			percentile: null
		});
	});
	it("gives a context field no percentile", () => {
		expect(fieldValue(TRACT, META.fields["hpi-population"])).toEqual({
			value: 4254,
			percentile: null
		});
	});
});

describe("profileOf", () => {
	const profile = profileOf(META, TRACT, CATALOG);

	it("orders areas by meta and nests their indicators", () => {
		expect(profile.areas.map((a) => a.key)).toEqual(["housing", "economic"]);
		expect(profile.areas[0].row.id).toBe("hpi-housing");
		expect(profile.areas[0].indicators.map((r) => r.id)).toEqual(["hpi-homeownership"]);
		expect(profile.areas[0].indicators[0].percentile).toBe(0.7);
		expect(profile.overall?.id).toBe("hpi-score");
		expect(profile.lifeExpectancy?.value).toBe(78.2);
		expect(profile.name).toBe("Census Tract 1, Fresno County");
		expect(profile.code).toBe("06019000100");
		expect(profile.scored).toBe(true);
		expect(profile.quartile).toBe(2);
	});

	it("puts context last with its group label", () => {
		expect(profile.context.label).toBe("About the people");
		expect(profile.context.rows.map((r) => r.id)).toEqual(["hpi-population"]);
		expect(profile.context.rows[0].value).toBe(4254);
	});

	it("takes labels and units from the catalog, else the id", () => {
		expect(profile.overall?.label).toBe("HPI score");
		expect(profile.context.rows[0].units).toBe("people");
		expect(profile.areas[0].row.label).toBe("hpi-housing");
		expect(profile.areas[0].row.units).toBe("");
		expect(profileOf(META, TRACT, undefined).overall?.label).toBe("hpi-score");
	});

	it("gives each row its meta scale, or null when meta has none", () => {
		expect(profile.overall?.scale).toEqual({ name: "score scale" });
		expect(profile.lifeExpectancy?.scale).toBeNull();
	});

	it("skips an id the meta's fields lack", () => {
		const ghost = {
			...META,
			groups: [
				...META.groups.slice(0, 2),
				{ key: "ghost", label: "Ghost", entry_type: "hpi-ghost", entry_types: [] },
				{ ...META.groups[3], entry_types: ["hpi-ghost", "hpi-population"] }
			]
		} as unknown as HPIMeta;
		const p = profileOf(ghost, TRACT, CATALOG);
		expect(p.areas.map((a) => a.key)).toEqual(["housing"]);
		expect(p.context.rows.map((r) => r.id)).toEqual(["hpi-population"]);
	});

	it("is not scored without a quartile", () => {
		const p = profileOf(META, { ...TRACT, hpi_quartile: null } as unknown as HPITract, CATALOG);
		expect(p.scored).toBe(false);
		expect(p.quartile).toBeNull();
	});
});
