import { describe, expect, it, vi } from "vitest";

vi.mock("$lib/data", () => ({
	getMetadata: () => ({
		catalog: async () => [{ id: "air-quality", monitorTypes: ["airnow", "purpleair"] }]
	})
}));
vi.mock("$lib/safety/report", () => ({ report: vi.fn() }));
import type { ChosenPlace } from "$lib/data/schema";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { DEFAULT_PLACE } from "$lib/widgets/defaults";
import { MAP_TYPE } from "$lib/widgets/map/options";
import { mapStartDraft } from "./map-start";
import { hasSmokeAndFire } from "./map";

const TULARE: ChosenPlace = { kind: "region", type: "county", code: "06107" };
const KERN: ChosenPlace = { kind: "region", type: "county", code: "06029" };

function widget(id: string, place: ChosenPlace): WidgetInstance {
	return {
		id,
		type: "chart",
		title: null,
		rect: { x: 0, y: 0, w: 4, h: 4 },
		data: { place, layers: [{ dataset: "air-quality", entryType: "pm25" }] }
	} as unknown as WidgetInstance;
}

function doc(widgets: WidgetInstance[], bar?: ChosenPlace): Dashboard {
	return {
		id: "d",
		name: "D",
		body: { widgets, ...(bar ? { placeBar: { place: bar } } : {}) }
	} as unknown as Dashboard;
}

describe("mapStartDraft", () => {
	it("is a Map of PM2.5 with every monitor type, smoke and fire", async () => {
		const draft = await mapStartDraft(doc([]));
		expect(draft.type).toBe(MAP_TYPE);
		expect(draft.data.layers[0]).toMatchObject({
			dataset: "air-quality",
			entryType: "pm25",
			monitorTypes: ["airnow", "purpleair"]
		});
		expect(hasSmokeAndFire(draft.data)).toBe(true);
		expect(draft.data.dateRange).toBeUndefined();
	});

	it("starts at the bar's place when the bar shows", async () => {
		const draft = await mapStartDraft(
			doc([widget("a", TULARE), widget("b", KERN), widget("c", KERN)], TULARE)
		);
		expect(draft.data.place).toEqual(TULARE);
	});

	it("else at the dashboard's most common place", async () => {
		const draft = await mapStartDraft(
			doc([widget("a", TULARE), widget("b", KERN), widget("c", TULARE)])
		);
		expect(draft.data.place).toEqual(TULARE);
	});

	it("else at the default place", async () => {
		expect((await mapStartDraft(doc([]))).data.place).toEqual(DEFAULT_PLACE);
	});
});
