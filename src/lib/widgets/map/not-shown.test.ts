import { describe, expect, it } from "vitest";
import { MAP_LEVELS, effectiveResolution, type Effective } from "$lib/data/dataset-rules";
import { mapDatasetCatalog } from "$lib/data/metadata";
import { SDK_DATASET_CATALOG } from "$lib/data/testing/dataset-catalog";
import type { CatalogEntry } from "$lib/data/metadata";
import type { Layer, WidgetDataConfig } from "$lib/data/schema";
import { m } from "$lib/paraglide/messages.js";
import { mapNotShown, notShownNotes } from "./not-shown";

const pm25: Layer = { dataset: "air-quality", entryType: "pm25" };
const smoke: Layer = { dataset: "hms-smoke" };
const fire: Layer = { dataset: "hms-fire" };
const use: Layer = { dataset: "pesticide-use" };
const data = (...layers: Layer[]): WidgetDataConfig => ({ layers });
const at = (misfits: Layer[]): Effective => ({ resolution: "month", automatic: false, misfits });

describe("mapNotShown", () => {
	it("on Now (no effective resolution), only pesticide use isn't drawn", () => {
		expect(mapNotShown(data(pm25, smoke, fire, use), null)).toEqual(["pesticide-use"]);
		expect(mapNotShown(data(pm25, smoke), null)).toEqual([]);
	});
	it("with a range, the place-less misfits' datasets, once each; a pollutant never", () => {
		expect(mapNotShown(data(pm25, smoke, fire, use), at([smoke, fire]))).toEqual([
			"hms-smoke",
			"hms-fire"
		]);
		expect(mapNotShown(data(pm25, use), at([pm25, use, { ...use }]))).toEqual(["pesticide-use"]);
	});
});

describe("notShownNotes", () => {
	const catalog = [
		{ id: "hms-smoke", label: "Wildfire Smoke" },
		{ id: "pesticide-use", label: "Pesticide Use" }
	] as unknown as CatalogEntry[];
	it("names each dataset by the catalog's label, skipping ones it doesn't list", () => {
		expect(notShownNotes(["hms-smoke", "hms-fire", "pesticide-use"], catalog, true)).toEqual([
			{ id: "hms-smoke", message: m.map_layer_not_lined_up({ dataset: "Wildfire Smoke" }) },
			{ id: "pesticide-use", message: m.map_layer_not_lined_up({ dataset: "Pesticide Use" }) }
		]);
		expect(notShownNotes(["hms-smoke"], undefined, true)).toEqual([]);
	});
	it("doesn't point a read-only dashboard at Edit data", () => {
		expect(notShownNotes(["hms-smoke"], catalog, false)).toEqual([
			{ id: "hms-smoke", message: "Wildfire Smoke isn't shown at this data resolution." }
		]);
	});
});

describe("mapNotShown with HPI", () => {
	const hpi: Layer = { dataset: "hpi" };
	const catalog: CatalogEntry[] = [
		...mapDatasetCatalog(SDK_DATASET_CATALOG),
		{
			id: "hpi",
			label: "HPI",
			geographies: [],
			entryTypes: [{ id: "hpi-score", label: "HPI", kind: "other", resolutions: [] }]
		} as unknown as CatalogEntry
	];
	it("never lists an HPI layer, for the effective resolution of a 30-day Map", () => {
		for (const resolution of [undefined, "day" as const]) {
			const effective = effectiveResolution({
				data: { layers: [pm25, hpi], resolution },
				catalog,
				place: "monitors",
				spanDays: 30,
				within: MAP_LEVELS
			});
			expect(mapNotShown(data(pm25, hpi), effective)).toEqual([]);
		}
	});
});
