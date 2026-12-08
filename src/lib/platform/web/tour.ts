import { z } from "$lib/zod";
import { FRESH_TOUR_FLAGS, type TourFlags, type TourFlagStorage } from "../types";

export const TOUR_KEY = "sjvair-workspace:tour";

const offer = z.object({
	answered: z.boolean(),
	shown: z.number().transform((n) => Math.min(3, Math.max(0, Math.trunc(n))))
});

const schema = z.object({
	dashboardOffer: offer,
	portalOffer: offer,
	copyOffer: offer,
	chapter2Done: z.boolean()
});

function fresh(): TourFlags {
	return structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
}

/** The tour's per-device flags in `localStorage`; anything invalid or unreadable reads as fresh. */
export function createWebTour(storage: Storage | null): TourFlagStorage {
	return {
		read() {
			if (!storage) return fresh();
			try {
				const raw = storage.getItem(TOUR_KEY);
				if (raw === null) return fresh();
				const parsed = schema.safeParse(JSON.parse(raw));
				return parsed.success ? parsed.data : fresh();
			} catch {
				return fresh();
			}
		},
		write(flags) {
			if (!storage) return;
			try {
				storage.setItem(TOUR_KEY, JSON.stringify(flags));
			} catch {
				// Blocked or full: the flags just won't survive a reload.
			}
		}
	};
}
