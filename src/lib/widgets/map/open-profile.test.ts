import { describe, expect, it, vi } from "vitest";
import type { AppContext } from "$lib/store/app.svelte";
import { HPI } from "$lib/widgets/hpi-types";
import { navigate } from "../../../router";
import { HandOffSchema } from "./hand-off";
import { openProfile, profileHandOff } from "./open-profile";

vi.mock("../../../router", () => ({ navigate: vi.fn(async () => {}) }));

const appWith = (readOnly: unknown = false) =>
	({
		current: {
			session: { doc: { id: "d1", body: { widgets: [{ id: "w1" }] } }, readOnly },
			isStarter: false
		}
	}) as unknown as AppContext;

describe("profileHandOff", () => {
	it("is one tract and the HPI dataset, a valid hand-off", () => {
		const handOff = profileHandOff("06019000100");
		expect(HandOffSchema.parse(handOff)).toEqual(handOff);
		expect(handOff).toEqual({
			draft: {
				type: "hpi-profile",
				data: {
					place: { kind: "region", type: "tract", code: "06019000100" },
					layers: [{ dataset: HPI }]
				}
			},
			leftOut: 0
		});
	});
});

describe("openProfile", () => {
	it("navigates to the dashboard's new widget with the hand-off in state", async () => {
		vi.mocked(navigate).mockClear();
		await openProfile(appWith(), "w1", "06019000100");
		expect(navigate).toHaveBeenCalledWith("/dashboards/:id/widgets/new", {
			params: { id: "d1" },
			state: { getData: profileHandOff("06019000100") }
		});
	});

	it("a read-only dashboard goes to /data with skip", async () => {
		vi.mocked(navigate).mockClear();
		await openProfile(appWith("newer"), "w1", "06019000100");
		expect(navigate).toHaveBeenCalledWith("/data", {
			state: { getData: { ...profileHandOff("06019000100"), skip: "d1" } }
		});
	});
});
