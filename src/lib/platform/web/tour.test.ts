import { describe, expect, test } from "vitest";
import { FRESH_TOUR_FLAGS } from "../types";
import { createWebTour, TOUR_KEY } from "./tour";

function fakeStorage(value: string | null): Storage {
	const map = new Map<string, string>();
	if (value !== null) map.set(TOUR_KEY, value);
	return {
		getItem: (k: string) => map.get(k) ?? null,
		setItem: (k: string, v: string) => void map.set(k, v)
	} as unknown as Storage;
}

describe("web tour flags", () => {
	test("reads garbage as fresh", () => {
		expect(createWebTour(fakeStorage("{")).read()).toEqual(FRESH_TOUR_FLAGS);
		expect(createWebTour(fakeStorage('{"dashboardOffer":1}')).read()).toEqual(FRESH_TOUR_FLAGS);
		expect(createWebTour(null).read()).toEqual(FRESH_TOUR_FLAGS);
		expect(createWebTour(fakeStorage(null)).read()).toEqual(FRESH_TOUR_FLAGS);
	});

	test("shown is clamped to 0–3", () => {
		const raw = JSON.stringify({
			...FRESH_TOUR_FLAGS,
			dashboardOffer: { answered: false, shown: 9 },
			portalOffer: { answered: false, shown: -2 }
		});
		const flags = createWebTour(fakeStorage(raw)).read();
		expect(flags.dashboardOffer.shown).toBe(3);
		expect(flags.portalOffer.shown).toBe(0);
	});

	test("write then read round-trips", () => {
		const storage = fakeStorage(null);
		const flags = {
			dashboardOffer: { answered: true, shown: 2 },
			portalOffer: { answered: false, shown: 1 },
			copyOffer: { answered: true, shown: 0 },
			chapter2Done: true
		};
		createWebTour(storage).write(flags);
		expect(createWebTour(storage).read()).toEqual(flags);
	});

	test("one invalid offer resets all flags to fresh", () => {
		const raw = JSON.stringify({
			dashboardOffer: { answered: true, shown: 2 },
			portalOffer: { answered: "yes", shown: 1 },
			copyOffer: { answered: true, shown: 0 },
			chapter2Done: true
		});
		expect(createWebTour(fakeStorage(raw)).read()).toEqual(FRESH_TOUR_FLAGS);
	});

	test("blocked writes are dropped silently", () => {
		const blocked = {
			getItem: () => null,
			setItem: () => {
				throw new Error("blocked");
			}
		} as unknown as Storage;
		expect(() => createWebTour(blocked).write(FRESH_TOUR_FLAGS)).not.toThrow();
	});
});
