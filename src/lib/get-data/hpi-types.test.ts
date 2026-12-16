import { beforeAll, describe, expect, it } from "vitest";
import { chartType } from "$lib/widgets/chart";
import { hpiProfileType } from "$lib/widgets/hpi-profile";
import { DEFAULT_LAYER, DEFAULT_RANGE } from "$lib/widgets/defaults";
import { registerWidgetType } from "$lib/widgets/registry";
import { DraftSchema, type Draft } from "./draft.svelte";
import { hpiBase, toHPIDraft } from "./hpi-types";

const SCHOOL = { kind: "location", source: "schools", code: "s1" } as const;
const TRACT = { kind: "region", type: "tract", code: "06019000602" } as const;

beforeAll(() => {
	registerWidgetType(chartType);
	registerWidgetType(hpiProfileType);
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

describe("hpiBase", () => {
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
