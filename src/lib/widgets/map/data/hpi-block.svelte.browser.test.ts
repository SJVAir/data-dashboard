import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeRef } from "@sjvair/map-sdk/data";
import type { HPIMeta, HPITractValue, HPIValues, RegionFeature } from "@sjvair/sdk";
import { HPIBlock, type HPIBlockInput, type HPIDeps } from "./hpi-block.svelte";

const square = (x: number) => ({
	type: "Polygon" as const,
	coordinates: [
		[
			[x, 0],
			[x + 1, 0],
			[x + 1, 1],
			[x, 1],
			[x, 0]
		]
	]
});

/** Four tracts: A scored, B not scored, C with no HPI row, D scored with the field blank. */
const CODES = ["A", "B", "C", "D"];
const SHAPES = CODES.map((code, i) => ({
	type: "Feature",
	geometry: square(i),
	properties: { id: `id-${code}`, external_id: code, name: code, type: "tract" }
})) as unknown as RegionFeature[];

const TEXTS = {
	percentile: "Healthier conditions than {percent} of California census tracts",
	field_percentile: "Better than {percent} of California census tracts",
	quartile: { "1": "Least healthy 25%", "2": "Second", "3": "Third", "4": "Healthiest 25%" },
	not_scored: "Not scored.",
	not_covered: "Not covered.",
	no_value: "No value.",
	estimates: "Estimates.",
	no_score_label: "No HPI score"
};

const META = {
	fields: {
		"hpi-score": { column: "hpi", percentile: true },
		"hpi-pm25": { column: "pm25", percentile: true },
		"hpi-white": { column: "pop_white_pct", percentile: false, format: "percent", precision: 0 },
		"hpi-population": { column: "population", percentile: false, format: "number", precision: 0 }
	},
	texts: TEXTS,
	vintage: { data_years: "2015–2019", published: 2022, tract_year: 2020 },
	scales: {},
	outline: { levels: [] }
} as unknown as HPIMeta;

const row = (r: Partial<HPITractValue>): HPITractValue => ({
	name: "HPI name",
	value: null,
	percentile: null,
	scored: true,
	...r
});

const VALUES: Record<string, HPIValues> = {
	"hpi-score": {
		field: "hpi-score",
		tracts: {
			A: row({ value: 0.1, percentile: 0.2, quartile: 1, least_healthy: true }),
			B: row({ scored: false, quartile: null, least_healthy: null }),
			D: row({ value: 0.9, percentile: 0.8, quartile: 4, least_healthy: false })
		}
	},
	"hpi-life-expectancy": {
		field: "hpi-life-expectancy",
		tracts: { A: row({ value: 78.5, percentile: 0.3 }), D: row({ value: 82, percentile: 0.7 }) }
	},
	"hpi-pm25": {
		field: "hpi-pm25",
		tracts: {
			A: row({ value: 12.3, percentile: 0.35 }),
			B: row({ scored: false, value: 10 }),
			D: row({ value: null, percentile: null })
		}
	},
	"hpi-white": {
		field: "hpi-white",
		tracts: { A: row({ value: 0.42, percentile: null }), D: row({ value: 0.1, percentile: null }) }
	},
	"hpi-population": {
		field: "hpi-population",
		tracts: { A: row({ value: 4254, percentile: null }) }
	}
};

function deps(overrides: Partial<HPIDeps> = {}): HPIDeps & { values: ReturnType<typeof vi.fn> } {
	return {
		meta: vi.fn(async () => META),
		values: vi.fn(async (field: string) => VALUES[field]),
		shapes: vi.fn(async () => SHAPES),
		names: vi.fn(async () => (r: { type: string; name: string }) => `Tract ${r.name}`),
		...overrides
	} as HPIDeps & { values: ReturnType<typeof vi.fn> };
}

let blocks: HPIBlock[] = [];
afterEach(() => {
	for (const b of blocks) b.destroy();
	blocks = [];
});

function make(initial: HPIBlockInput, d: HPIDeps = deps()) {
	const input = $state(initial);
	const block = new HPIBlock(() => input, d);
	blocks.push(block);
	return { block, input };
}

/** Lets the block's loads settle. */
async function settle() {
	flushSync();
	for (let i = 0; i < 5; i++) await Promise.resolve();
	await new Promise((r) => setTimeout(r, 0));
	flushSync();
}

const byCode = (block: HPIBlock) =>
	new Map((block.shading?.features?.features ?? []).map((f) => [f.properties.code, f.properties]));

describe("HPIBlock", () => {
	it("shades every tract by the field's percentile, with the server's reason for no figure", async () => {
		const { block } = make({ on: true, field: "hpi-pm25", outline: false });
		await settle();
		expect(block.state).toBe("ready");
		expect(block.shading?.scale).toEqual({ dataset: "hpi", entryType: "hpi-pm25" });
		const props = byCode(block);
		expect([...props.keys()]).toEqual(CODES);
		expect(props.get("A")).toMatchObject({
			refKey: encodeRef({ kind: "region", type: "tract", code: "A" }),
			name: "HPI name",
			value: 0.35,
			valueText: "Better than 35% of California census tracts"
		});
		expect(props.get("A")?.detail).toBeUndefined();
		// Not scored: no figure even with a value.
		expect(props.get("B")).toMatchObject({ value: null, detail: "Not scored." });
		expect(props.get("B")?.valueText).toBeUndefined();
		// No HPI row: named as the regions name it.
		expect(props.get("C")).toMatchObject({
			name: "Tract C",
			value: null,
			detail: "Not covered."
		});
		expect(props.get("D")).toMatchObject({ value: null, detail: "No value." });
	});

	it("shades a share field by its value, reading as a percent", async () => {
		const { block } = make({ on: true, field: "hpi-white", outline: false, units: "%" });
		await settle();
		const props = byCode(block);
		expect(props.get("A")?.value).toBe(0.42);
		expect(props.get("A")?.valueText).toBe("42%");
		expect(props.get("B")).toMatchObject({ value: null, detail: "Not covered." });
	});

	it("reads a number field with the catalog's units", async () => {
		const { block } = make({ on: true, field: "hpi-population", outline: false, units: "people" });
		await settle();
		expect(byCode(block).get("A")?.valueText).toBe("4,254 people");
	});

	it("outlines only the least healthy tracts, on the outline's scale", async () => {
		const { block, input } = make({ on: true, field: "hpi-pm25", outline: false });
		await settle();
		expect(block.outline).toBeNull();
		input.outline = true;
		flushSync();
		const outline = block.outline;
		expect(outline?.scale).toEqual({ dataset: "hpi", entryType: "outline" });
		const features = outline?.features?.features ?? [];
		expect(features.map((f) => f.properties.code)).toEqual(["A"]);
		expect(features[0].properties).toMatchObject({ value: 1, name: "HPI name" });
	});

	it("keeps the outline ready while only the shading loads a new field", async () => {
		let release: (v: HPIValues) => void = () => {};
		const d = deps({
			values: vi.fn((field: string) =>
				field === "hpi-white"
					? new Promise<HPIValues>((resolve) => (release = resolve))
					: Promise.resolve(VALUES[field])
			)
		});
		const { block, input } = make({ on: true, field: "hpi-pm25", outline: true }, d);
		await settle();
		input.field = "hpi-white";
		await settle();
		expect(block.shading?.status).toEqual({ state: "loading" });
		expect(block.outline?.status).toEqual({ state: "ready" });
		expect(block.outline?.features?.features).toHaveLength(1);
		release(VALUES["hpi-white"]);
		await settle();
		expect(block.shading?.status).toEqual({ state: "ready" });
	});

	it("draws only the outline with no field shaded, never fetching a field", async () => {
		const d = deps();
		const { block } = make({ on: true, field: "none", outline: true }, d);
		await settle();
		expect(block.shading).toBeNull();
		expect(block.outline?.features?.features).toHaveLength(1);
		expect(d.values.mock.calls.map((c) => c[0]).sort()).toEqual([
			"hpi-life-expectancy",
			"hpi-score"
		]);
	});

	it("loads nothing while off", async () => {
		const d = deps();
		const { block, input } = make({ on: false, field: "hpi-score", outline: false }, d);
		await settle();
		expect(d.values).not.toHaveBeenCalled();
		expect(block.state).toBe("loading");
		input.on = true;
		await settle();
		expect(block.state).toBe("ready");
	});

	it("goes to error on a failure, and Retry loads again", async () => {
		let fail = true;
		const d = deps({
			shapes: vi.fn(async () => {
				if (fail) throw new Error("down");
				return SHAPES;
			})
		});
		const { block } = make({ on: true, field: "hpi-score", outline: false }, d);
		await settle();
		expect(block.state).toBe("error");
		fail = false;
		block.retry();
		await settle();
		expect(block.state).toBe("ready");
		expect(block.shading?.features?.features).toHaveLength(4);
	});

	it("tells a tract's card its field, rank and life expectancy", async () => {
		const { block } = make({ on: true, field: "hpi-pm25", outline: false });
		expect(block.tract("A")).toBeUndefined();
		await settle();
		expect(block.tract("A")).toEqual({
			name: "HPI name",
			field: { value: 12.3, percentile: 0.35 },
			score: { percentile: 0.2, quartile: 1, least_healthy: true },
			leb: { value: 78.5 },
			scored: true,
			covered: true
		});
		expect(block.tract("B")).toMatchObject({
			scored: false,
			covered: true,
			leb: { value: null }
		});
		expect(block.tract("C")).toMatchObject({ name: "Tract C", scored: false, covered: false });
		expect(block.tract("Z")).toBeUndefined();
	});
});
