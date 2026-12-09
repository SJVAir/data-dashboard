import { isActive, navigate } from "../../router";
import type { FlowId } from "./engine";
import type { OfferKind } from "./flags";

/**
 * What the tour is doing, for the host: the running flow (one runner is mounted per `run`) and
 * the offer card on screen. Tiny on purpose: it ships in the initial bundle, and the runner and
 * the card are lazy chunks.
 */
export const tourState = $state<{
	running: FlowId | null;
	offer: OfferKind | null;
	run: number;
	/** The Help button is ringed (for 2 s after an offer is dismissed). */
	helpRing: boolean;
}>({
	running: null,
	offer: null,
	run: 0,
	helpRing: false
});

/** The offers that have already counted a visit on this page load (once per kind). */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not rendered
const countedThisLoad = new Set<OfferKind>();

/** Whether `kind` already counted this page load; the first call per load counts it. */
export function countVisit(kind: OfferKind): boolean {
	if (countedThisLoad.has(kind)) return false;
	countedThisLoad.add(kind);
	return true;
}

/** Whether `kind` has counted a visit this page load. */
export function wasCounted(kind: OfferKind): boolean {
	return countedThisLoad.has(kind);
}

/** Forgets which offers counted a visit (this browser's data was cleared: a fresh start). */
export function forgetOfferVisits(): void {
	countedThisLoad.clear();
}

/** Tests: a fresh page load (forgets the counts and any running tour or offer). */
export function resetOfferVisits(): void {
	forgetOfferVisits();
	tourState.running = null;
	tourState.offer = null;
	tourState.helpRing = false;
}

function onDashboard(): boolean {
	return isActive("/") || isActive("/dashboards/:id");
}

/**
 * Starts a tour (the offer cards and Help call this). Chapters 1 and 2 start on a dashboard, so
 * from anywhere else (Help, from a menu page) this goes home first, and starts only if it got
 * there: the Data Portal with unsaved edits can keep the person (Keep editing), and the router
 * resolves the navigation either way.
 */
export function startTour(flow: FlowId): void {
	tourState.offer = null;
	const begin = () => {
		tourState.run++;
		tourState.running = flow;
	};
	if ((flow === "chapter1" || flow === "chapter2") && !onDashboard()) {
		void navigate("/").then(() => {
			if (onDashboard()) begin();
		});
		return;
	}
	begin();
}

/** Ends the running tour (the runner has already cleaned up). */
export function endTour(): void {
	tourState.running = null;
}

/** The runner, loaded when the first tour starts. */
export function loadRunner(): Promise<typeof import("./TourRunner.svelte")> {
	return import("./TourRunner.svelte");
}
