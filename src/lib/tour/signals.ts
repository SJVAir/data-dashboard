import { report } from "$lib/safety/report";
import type { TourEvent } from "./events";

type Listener = (event: TourEvent) => void;

const listeners = new Set<Listener>();

/**
 * Tells every listener; does nothing when nobody listens. A listener that throws is reported and
 * skipped: a tour bug must never break the app action that emitted (an add, a copy).
 * Tiny on purpose: it ships in the initial bundle, and the app emits through it whether or not
 * the tour (a lazy chunk) is loaded.
 */
export function emitTour(event: TourEvent): void {
	for (const listener of [...listeners]) {
		try {
			listener(event);
		} catch (error) {
			report(error, { operation: "tour-listener" });
		}
	}
}

/** Listens for app events; returns the function that stops listening. */
export function onTour(listener: Listener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
