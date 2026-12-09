import { describe, expect, test } from "vitest";
import { FRESH_TOUR_FLAGS, type TourFlags } from "$lib/platform/types";
import {
	MAX_OFFER_VISITS,
	markAnswered,
	markChapter2Done,
	markShown,
	shouldOffer,
	type OfferKind
} from "./flags";

const KINDS: OfferKind[] = ["dashboardOffer", "portalOffer", "copyOffer"];

describe("tour offer flags", () => {
	test("offers until answered", () => {
		for (const kind of KINDS) {
			expect(shouldOffer(FRESH_TOUR_FLAGS, kind)).toBe(true);
			const once = markShown(FRESH_TOUR_FLAGS, kind);
			expect(once[kind]).toEqual({ answered: false, shown: 1 });
			expect(shouldOffer(once, kind)).toBe(true);
		}
	});

	test("stops after 3 shown visits", () => {
		expect(MAX_OFFER_VISITS).toBe(3);
		let flags: TourFlags = FRESH_TOUR_FLAGS;
		for (let i = 0; i < 2; i++) flags = markShown(flags, "portalOffer");
		expect(shouldOffer(flags, "portalOffer")).toBe(true);
		flags = markShown(flags, "portalOffer");
		expect(flags.portalOffer).toEqual({ answered: true, shown: 3 });
		expect(shouldOffer(flags, "portalOffer")).toBe(false);
		// The other offers are untouched.
		expect(shouldOffer(flags, "dashboardOffer")).toBe(true);
		expect(shouldOffer(flags, "copyOffer")).toBe(true);
		// Showing again never counts past the limit.
		expect(markShown(flags, "portalOffer").portalOffer.shown).toBe(3);
	});

	test("answering stops it", () => {
		const flags = markAnswered(FRESH_TOUR_FLAGS, "copyOffer");
		expect(flags.copyOffer).toEqual({ answered: true, shown: 0 });
		expect(shouldOffer(flags, "copyOffer")).toBe(false);
		expect(shouldOffer(flags, "dashboardOffer")).toBe(true);
		const done = markChapter2Done(flags);
		expect(done.chapter2Done).toBe(true);
		expect(done.copyOffer).toEqual({ answered: true, shown: 0 });
	});

	test("doesn't mutate its input", () => {
		const before = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
		const shown = markShown(FRESH_TOUR_FLAGS, "dashboardOffer");
		const answered = markAnswered(shown, "dashboardOffer");
		const done = markChapter2Done(answered);
		expect(FRESH_TOUR_FLAGS).toEqual(before);
		expect(shown.dashboardOffer).toEqual({ answered: false, shown: 1 });
		expect(answered.dashboardOffer).toEqual({ answered: true, shown: 1 });
		expect(answered.chapter2Done).toBe(false);
		expect(done).not.toBe(answered);
		for (const flags of [shown, answered, done]) {
			expect(flags).not.toBe(FRESH_TOUR_FLAGS);
			for (const kind of KINDS) expect(flags[kind]).not.toBe(FRESH_TOUR_FLAGS[kind]);
			// Plain, writable objects (the input was frozen).
			expect(Object.isFrozen(flags)).toBe(false);
			expect(Object.isFrozen(flags.portalOffer)).toBe(false);
		}
	});
});
