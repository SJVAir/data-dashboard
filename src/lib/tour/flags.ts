import type { OfferState, TourFlags } from "$lib/platform/types";

/** The offer cards whose answers are kept per device. */
export type OfferKind = "dashboardOffer" | "portalOffer" | "copyOffer";

/** An offer nobody answers stops after this many visits. */
export const MAX_OFFER_VISITS = 3;

/** A writable copy (the input may be the frozen `FRESH_TOUR_FLAGS`). */
function copy(flags: TourFlags): TourFlags {
	return {
		dashboardOffer: { ...flags.dashboardOffer },
		portalOffer: { ...flags.portalOffer },
		copyOffer: { ...flags.copyOffer },
		chapter2Done: flags.chapter2Done
	};
}

function withOffer(flags: TourFlags, kind: OfferKind, offer: OfferState): TourFlags {
	const next = copy(flags);
	next[kind] = offer;
	return next;
}

/** Whether to show the offer: not answered, and shown on fewer than 3 visits. */
export function shouldOffer(flags: TourFlags, kind: OfferKind): boolean {
	const offer = flags[kind];
	return !offer.answered && offer.shown < MAX_OFFER_VISITS;
}

/** One more visit with the offer shown; the third counts as answered. */
export function markShown(flags: TourFlags, kind: OfferKind): TourFlags {
	const shown = Math.min(flags[kind].shown + 1, MAX_OFFER_VISITS);
	return withOffer(flags, kind, {
		answered: flags[kind].answered || shown >= MAX_OFFER_VISITS,
		shown
	});
}

/** The person answered the offer (either button): it isn't shown again. */
export function markAnswered(flags: TourFlags, kind: OfferKind): TourFlags {
	return withOffer(flags, kind, { ...flags[kind], answered: true });
}

/** Chapter 2 has been done (the copy offer isn't made after that). */
export function markChapter2Done(flags: TourFlags): TourFlags {
	const next = copy(flags);
	next.chapter2Done = true;
	return next;
}
