import type { TourEvent } from "./events";

/**
 * What the app tells a tour. Tiny on purpose: it ships in the initial bundle, and the app emits
 * through it whether or not the tour (a lazy chunk) is loaded.
 */
type Listener = (event: TourEvent) => void;

const listeners = new Set<Listener>();

/** Tells every listener; does nothing when nobody listens. */
export function emitTour(event: TourEvent): void {
	for (const listener of [...listeners]) listener(event);
}

/** Listens for app events; returns the function that stops listening. */
export function onTour(listener: Listener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
