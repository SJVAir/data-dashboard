import { describe, expect, it, vi } from "vitest";
import type { AppContext } from "$lib/store/app.svelte";
import { navigate } from "../../../router";
import { HandOffSchema } from "../map/hand-off";
import { openRanked, rankedHandOff } from "./hpi-hand-off";

vi.mock("../../../router", () => ({ navigate: vi.fn(async () => {}) }));

const COUNTY = { kind: "region", type: "county", code: "06019" } as const;
const app = {
	current: {
		session: { doc: { id: "d1", body: { widgets: [{ id: "w1" }] } }, readOnly: false },
		isStarter: false
	}
} as unknown as AppContext;

describe("rankedHandOff", () => {
	it("is the area and the overall score, a valid hand-off", () => {
		const handOff = rankedHandOff(COUNTY);
		expect(HandOffSchema.parse(handOff)).toEqual(handOff);
		expect(handOff).toEqual({
			draft: {
				type: "hpi-ranked",
				data: { place: COUNTY, layers: [{ dataset: "hpi", entryType: "hpi-score" }] }
			},
			leftOut: 0
		});
	});
});

describe("openRanked", () => {
	it("navigates to the dashboard's new widget with the hand-off in state", async () => {
		vi.mocked(navigate).mockClear();
		await openRanked(app, "w1", COUNTY);
		expect(navigate).toHaveBeenCalledWith("/dashboards/:id/widgets/new", {
			params: { id: "d1" },
			state: { getData: rankedHandOff(COUNTY) }
		});
	});
});
