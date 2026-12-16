import { beforeAll, describe, expect, it } from "vitest";
import { chartType } from "$lib/widgets/chart";
import { hpiProfileType } from "$lib/widgets/hpi-profile";
import { hpiRankedType } from "$lib/widgets/hpi-ranked";
import { DEFAULT_LAYER, DEFAULT_RANGE } from "$lib/widgets/defaults";
import { registerWidgetType } from "$lib/widgets/registry";
import { DraftSchema, type Draft } from "./draft.svelte";
import {
	addHPIField,
	countyToCheck,
	hpiBase,
	moveHPIField,
	removeHPIField,
	toHPIDraft,
	toRankedDraft,
	withoutCounty
} from "./hpi-types";

const SCHOOL = { kind: "location", source: "schools", code: "s1" } as const;
const TRACT = { kind: "region", type: "tract", code: "06019000602" } as const;

beforeAll(() => {
	registerWidgetType(chartType);
	registerWidgetType(hpiProfileType);
	registerWidgetType(hpiRankedType);
});

describe("toHPIDraft", () => {
	it("a Chart of PM2.5 at two counties becomes a profile at the first, with only HPI", () => {
		const draft: Draft = {
			type: "chart",
			data: {
				dateRange: { kind: "trailing", amount: 14, unit: "day" },
				resolution: "day",
				selection: { kind: "regions", ids: ["county:06019", "county:06029"] },
				layers: [
					{ dataset: "air-quality", entryType: "pm25" },
					{ dataset: "forecasts", entryType: "aqi-forecast" }
				]
			},
			thresholds: [{ level: "moderate" }]
		};
		const c = toHPIDraft(draft, hpiProfileType);
		expect(c.draft).toEqual({
			type: "hpi-profile",
			data: {
				place: { kind: "region", type: "county", code: "06019" },
				layers: [{ dataset: "hpi" }]
			}
		});
		expect(DraftSchema.safeParse(c.draft).success).toBe(true);
		expect(c.dropped).toEqual(expect.arrayContaining(["dates", "places", "overlays", "alert"]));
	});

	it("a school stays a school", () => {
		const draft: Draft = {
			type: "current",
			data: {
				place: structuredClone(SCHOOL),
				layers: [{ dataset: "air-quality", entryType: "pm25" }]
			}
		};
		const c = toHPIDraft(draft, hpiProfileType);
		expect(c.draft.data).toEqual({ place: SCHOOL, layers: [{ dataset: "hpi" }] });
		expect(c.dropped).toEqual([]);
	});

	it("a starter's default place is kept, as the now types keep it", () => {
		const draft: Draft = {
			type: "chart",
			data: {
				dateRange: { kind: "trailing", amount: 30, unit: "day" },
				place: { kind: "default-place" },
				layers: [{ dataset: "air-quality", entryType: "pm25" }]
			}
		};
		const c = toHPIDraft(draft, hpiProfileType);
		expect(c.draft.data).toEqual({
			place: { kind: "default-place" },
			layers: [{ dataset: "hpi" }]
		});
		expect(c.dropped).toEqual(["dates"]);
		expect(hpiBase(c.draft).data.place).toEqual({ kind: "default-place" });
	});

	it("a day selection is noted with its days", () => {
		const days = { start: "2026-11-01", end: "2026-11-03" };
		const draft: Draft = {
			type: "month-calendar",
			data: {
				dateRange: { kind: "trailing", amount: 1, unit: "month" },
				timeSubRange: structuredClone(days),
				place: structuredClone(TRACT),
				layers: [{ dataset: "air-quality", entryType: "pm25" }]
			}
		};
		const c = toHPIDraft(draft, hpiProfileType);
		expect(c.dropped).toEqual(expect.arrayContaining(["dates", "selection"]));
		expect(c.selection).toEqual(days);
		expect(c.draft.data).toEqual({ place: TRACT, layers: [{ dataset: "hpi" }] });
	});
});

describe("toRankedDraft", () => {
	const SCORE = [{ dataset: "hpi", entryType: "hpi-score" }];

	it("a Chart at two counties becomes Ranked tracts at both, with the overall score", () => {
		const draft: Draft = {
			type: "chart",
			data: {
				dateRange: { kind: "trailing", amount: 14, unit: "day" },
				timeSubRange: { start: "2026-11-01", end: "2026-11-03" },
				resolution: "day",
				selection: { kind: "regions", ids: ["county:06019", "county:06029"] },
				layers: [
					{ dataset: "air-quality", entryType: "pm25" },
					{ dataset: "forecasts", entryType: "aqi-forecast" }
				]
			},
			thresholds: [{ level: "moderate" }],
			options: { overlayFor: { kind: "region", type: "county", code: "06029" } }
		};
		const c = toRankedDraft(draft);
		expect(c.draft).toEqual({
			type: "hpi-ranked",
			data: {
				selection: { kind: "regions", ids: ["county:06019", "county:06029"] },
				layers: SCORE
			}
		});
		expect(DraftSchema.safeParse(c.draft).success).toBe(true);
		expect(c.dropped).toEqual(expect.arrayContaining(["dates", "selection", "overlays", "alert"]));
		expect(c.dropped).not.toContain("places");
		expect(c.selection).toEqual({ start: "2026-11-01", end: "2026-11-03" });
	});

	it("a profile's tract becomes its county", () => {
		const draft: Draft = {
			type: "hpi-profile",
			data: { place: structuredClone(TRACT), layers: [{ dataset: "hpi" }] }
		};
		expect(countyToCheck(draft)).toEqual({ type: "county", code: "06019" });
		const c = toRankedDraft(draft);
		expect(c.draft).toEqual({
			type: "hpi-ranked",
			data: { place: { kind: "region", type: "county", code: "06019" }, layers: SCORE }
		});
		expect(c.dropped).toEqual([]);
		// None found: no area (every Valley tract), with the county note (not "places").
		const none = withoutCounty(c);
		expect(none.draft).toEqual({ type: "hpi-ranked", data: { layers: SCORE } });
		expect(none.dropped).toEqual(["county"]);
	});

	it("only a profile's tract is checked: a Chart's tract area stays a tract", () => {
		const chart: Draft = {
			type: "chart",
			data: {
				dateRange: { kind: "trailing", amount: 14, unit: "day" },
				place: structuredClone(TRACT),
				layers: [{ dataset: "air-quality", entryType: "pm25" }]
			}
		};
		expect(countyToCheck(chart)).toBeNull();
		expect(toRankedDraft(chart).draft.data.place).toEqual(TRACT);
		const county: Draft = {
			type: "hpi-profile",
			data: {
				place: { kind: "region", type: "county", code: "06019" },
				layers: [{ dataset: "hpi" }]
			}
		};
		expect(countyToCheck(county)).toBeNull();
	});

	it("a school is kept for the Portal to look up its area", () => {
		const draft: Draft = {
			type: "current",
			data: {
				place: structuredClone(SCHOOL),
				layers: [{ dataset: "air-quality", entryType: "pm25" }]
			}
		};
		expect(toRankedDraft(draft).draft.data).toEqual({ place: SCHOOL, layers: SCORE });
	});

	it("a Ranked tracts draft keeps its fields and switch, and only what it uses", () => {
		const draft: Draft = {
			type: "hpi-ranked",
			data: {
				dateRange: { kind: "trailing", amount: 14, unit: "day" },
				selection: { kind: "regions", ids: ["county:06019", "city:0627000"] },
				layers: [
					{ dataset: "hpi", entryType: "hpi-economic" },
					{ dataset: "hpi", entryType: "hpi-score" },
					{ dataset: "hpi", entryType: "hpi-economic" },
					{ dataset: "air-quality", entryType: "pm25" }
				]
			},
			options: { leastHealthyOnly: true }
		};
		const c = toRankedDraft(draft);
		expect(c.draft).toEqual({
			type: "hpi-ranked",
			data: {
				selection: { kind: "regions", ids: ["county:06019", "city:0627000"] },
				layers: [
					{ dataset: "hpi", entryType: "hpi-economic" },
					{ dataset: "hpi", entryType: "hpi-score" }
				]
			},
			options: { leastHealthyOnly: true }
		});
		// The switch off is no options at all.
		const off = toRankedDraft({ ...draft, options: {} as Draft["options"] });
		expect(off.draft.options).toBeUndefined();
	});
});

describe("hpiBase", () => {
	it("keeps every area of a Ranked tracts draft", () => {
		const selection = { kind: "regions" as const, ids: ["county:06019", "county:06029"] };
		const draft: Draft = {
			type: "hpi-ranked",
			data: {
				selection: structuredClone(selection),
				layers: [{ dataset: "hpi", entryType: "hpi-score" }]
			},
			options: { leastHealthyOnly: true }
		};
		expect(hpiBase(draft)).toEqual({
			type: "chart",
			data: { selection, layers: [DEFAULT_LAYER], dateRange: DEFAULT_RANGE }
		});
	});

	it("hpiBase gives a Chart of the default layer and range at the same place", () => {
		const draft: Draft = {
			type: "hpi-profile",
			data: { place: structuredClone(TRACT), layers: [{ dataset: "hpi" }] }
		};
		expect(hpiBase(draft)).toEqual({
			type: "chart",
			data: { place: TRACT, layers: [DEFAULT_LAYER], dateRange: DEFAULT_RANGE }
		});
		// Copies, never the shared defaults.
		const base = hpiBase(draft);
		expect(base.data.layers[0]).not.toBe(DEFAULT_LAYER);
		expect(base.data.dateRange).not.toBe(DEFAULT_RANGE);
		expect(base.data.place).not.toBe(draft.data.place);
	});
});

describe("DraftSchema options", () => {
	const draft = (options: unknown) => ({
		type: "hpi-ranked",
		data: { layers: [{ dataset: "hpi", entryType: "hpi-score" }] },
		options
	});
	it("keeps ranked options, and still keeps a Chart's overlay place", () => {
		expect(DraftSchema.parse(draft({ leastHealthyOnly: true })).options).toEqual({
			leastHealthyOnly: true
		});
		const overlayFor = { kind: "region", type: "county", code: "06019" };
		expect(DraftSchema.parse({ ...draft({ overlayFor }), type: "chart" }).options).toEqual({
			overlayFor
		});
	});
});

describe("Ranked tracts' field ops", () => {
	const ranked = (...ids: string[]): Draft => ({
		type: "hpi-ranked",
		data: { layers: ids.map((entryType) => ({ dataset: "hpi", entryType })) }
	});
	const fieldsOf = (d: Draft) => d.data.layers.map((l) => l.entryType);

	it("add appends, skips duplicates and the ninth", () => {
		const d = ranked("a");
		addHPIField(d, "b");
		addHPIField(d, "a");
		expect(fieldsOf(d)).toEqual(["a", "b"]);
		expect(d.data.layers[1]).toEqual({ dataset: "hpi", entryType: "b" });
		for (const id of ["c", "d", "e", "f", "g", "h", "i", "j"]) addHPIField(d, id);
		expect(fieldsOf(d)).toEqual(["a", "b", "c", "d", "e", "f", "g", "h"]);
	});

	it("remove never leaves zero", () => {
		const d = ranked("a", "b");
		removeHPIField(d, 0);
		expect(fieldsOf(d)).toEqual(["b"]);
		removeHPIField(d, 0);
		expect(fieldsOf(d)).toEqual(["b"]);
		removeHPIField(d, 5);
		expect(fieldsOf(d)).toEqual(["b"]);
	});

	it("move swaps and stops at the ends", () => {
		const d = ranked("a", "b", "c");
		moveHPIField(d, 1, -1);
		expect(fieldsOf(d)).toEqual(["b", "a", "c"]);
		moveHPIField(d, 0, -1);
		expect(fieldsOf(d)).toEqual(["b", "a", "c"]);
		moveHPIField(d, 2, 1);
		expect(fieldsOf(d)).toEqual(["b", "a", "c"]);
		moveHPIField(d, 1, 1);
		expect(fieldsOf(d)).toEqual(["b", "c", "a"]);
	});
});
