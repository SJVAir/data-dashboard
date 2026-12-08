import { FLOWS, type StepDef } from "./flows";
import type { RouteKind, TourEvent } from "./events";
import type { TargetId } from "./targets";

export type { RouteKind, TourEvent } from "./events";

export type FlowId = "chapter1" | "chapter2" | "portal" | "viewer";

/** What the runner knows about the page right now (the engine never reads the DOM). */
export type TourEnv = {
	route: RouteKind;
	starter: boolean; // the built-in starter is showing
	portalAction: "add" | "save"; // which button the Data Portal's bar shows
	portalDownload: boolean;
	portalHasWhen: boolean;
	portalAddLabel: string; // the Data Portal's Add button as rendered ("Add to {name}")
	addedWidgetId?: string; // from the last widget-added event (the runner keeps it)
	exists(target: TargetId): boolean; // in the DOM and not inside an inert/hidden ancestor
};

export type Stop = {
	id: string;
	target: TargetId;
	title: string;
	body: string; // Markdown (names already escaped via withNames)
	waits: boolean; // no Next button; advances on its event
	buttons: "nav" | "chapter2-offer" | "direct-added" | "done";
	step: number;
	total: number; // counted over stops shown
};

export type TourStatus = "running" | "paused" | "ended";

export interface Tour {
	readonly flow: FlowId;
	status(): TourStatus;
	stop(env: TourEnv): Stop | null; // null when ended or nothing fits this page (no side effects)
	next(env: TourEnv): void;
	back(env: TourEnv): void;
	canBack(env: TourEnv): boolean; // whether `back` would move (no side effects)
	canNext(env: TourEnv): boolean; // Next (true) or Done (false), no side effects
	handle(event: TourEvent, env: TourEnv): void;
	resume(env: TourEnv): void; // to the first stop that fits env.route
	end(): void;
}

/**
 * A tour over one flow. Plain state, no DOM: the runner passes what it sees as `env` and turns
 * app signals into events.
 *
 * - A stop fits the page when it's for `env.route`, its target resolves, and `env.exists` it.
 *   Only a fitting stop is ever shown. `stop()` skips forward past stops that don't fit, within
 *   the current stop's route, without moving the tour or ending it: `null` means ended, or
 *   nothing fits this page (the runner shows the paused state, or waits for the page to render).
 * - `next` and `back` skip stops that don't fit and never cross into another route (that crossing
 *   is a waiting stop's event). Next does nothing on a waiting stop. It ends the tour only when
 *   no later stop on this route applies (none's target resolves): `canNext` false, and the stop
 *   shows Done instead of a dead Next. A later target that resolves but isn't on the page yet
 *   (the Data Portal still loading) keeps Next, which stays put until it renders. Only that and
 *   `end()` end a tour (and `resume` with nothing that fits, a portal add with no new-widget
 *   stop, Make a copy in the viewer tour, and leaving a Done stop's route: Save changes).
 * - `handle` decides from the event alone (a `route` event's own route), never from `env`.
 * - A "direct-added" stop is a branch off the main path, reached only by a direct add; it isn't
 *   counted on the main path, and Next from it ends the tour.
 * - `step`/`total` count the stops shown. A stop for another route, or beyond a waiting stop,
 *   counts if its target resolves (it can't be checked on this page). A passed waiting stop
 *   counts (its target, like the open Add widget menu, goes away by design).
 */
export function createTour(flow: FlowId, flows: Record<FlowId, StepDef[]> = FLOWS): Tour {
	const steps = flows[flow];
	let index = 0;
	let status: TourStatus = steps.length ? "running" : "ended";
	/**
	 * A type was picked at this stop's index and its add hasn't finished: the Add widget menu's
	 * closing isn't wandering off (yet). Set to the index, -1 when none.
	 */
	let choosingAt = -1;
	/** The menu closed while a choice was pending: if the add comes to nothing, that pauses. */
	let closedWhileChoosing = false;
	/** The stops the tour has sat on (not those `stop()` skipped past). */
	const visited = new Set<number>([0]);

	const isBranch = (i: number) => steps[i].buttons === "direct-added";
	const resolve = (i: number, env: TourEnv): TargetId | null => {
		const target = steps[i].target;
		return typeof target === "function" ? target(env) : target;
	};
	/** Fits the page: for this route, and its target resolves and is on the page. */
	const fits = (i: number, env: TourEnv): boolean => {
		if (steps[i].route !== env.route) return false;
		const target = resolve(i, env);
		return target !== null && env.exists(target);
	};

	const moveTo = (i: number) => {
		index = i;
		visited.add(i);
	};
	const end = () => {
		status = "ended";
	};

	/** The stop showing now: the current one, or the first fitting main-path stop after it on
	 * the same route (never past a stop for another route). */
	const current = (env: TourEnv): number | null => {
		if (status === "ended") return null;
		for (let i = index; i < steps.length && steps[i].route === env.route; i++) {
			if (i !== index && isBranch(i)) continue;
			if (fits(i, env)) return i;
		}
		return null;
	};

	const counted = (i: number, at: number, env: TourEnv): boolean => {
		if (i === at) return true;
		if (resolve(i, env) === null) return false;
		if (steps[i].route !== env.route) return true;
		if (env.exists(resolve(i, env)!)) return true;
		if (i < at) return steps[i].waitsFor !== undefined && visited.has(i);
		for (let j = at; j < i; j++) if (steps[j].waitsFor) return true;
		return false;
	};

	const toStop = (at: number, env: TourEnv): Stop => {
		const def = steps[at];
		// On a branch the path ends at the branch; on the main path branches aren't counted.
		const path = isBranch(at)
			? [...steps.keys()].filter((i) => i === at || (i < at && !isBranch(i)))
			: [...steps.keys()].filter((i) => !isBranch(i));
		// A Done stop that shows ends the path: nothing after it is reached (Save in the Data Portal
		// opened on a widget comes before the new-widget stop). This doesn't check the Done stop's
		// route: it assumes a Done stop whose target resolves is reached on its own route, as in
		// every current flow. A future flow with a Done stop that resolves while the tour is on
		// another route (and isn't reached there) would cut the count short.
		const last = path.find((i) => steps[i].buttons === "done" && resolve(i, env) !== null);
		const shown = path.filter((i) => (last === undefined || i <= last) && counted(i, at, env));
		return {
			id: def.id,
			target: resolve(at, env)!,
			title: def.title(),
			body: def.body(env),
			waits: def.waitsFor !== undefined,
			buttons: def.buttons ?? "nav",
			step: shown.indexOf(at) + 1,
			total: shown.length
		};
	};

	/** The first later main-path stop matching `test`, or -1. */
	const findAfter = (from: number, test: (i: number) => boolean): number => {
		for (let i = from + 1; i < steps.length; i++) if (!isBranch(i) && test(i)) return i;
		return -1;
	};

	/**
	 * Where Next goes, among the later main-path stops before any stop for another route: the
	 * nearest that fits the page; "wait" when none fits yet but one's target resolves (the page is
	 * still rendering it: Next stays put, and still reads Next); -1 when no later target resolves
	 * (Next reads Done and ends the tour). null when Next does nothing (nothing showing, or a
	 * waiting stop). From a branch Next always ends.
	 */
	const nextTarget = (env: TourEnv): number | "wait" | null => {
		const at = current(env);
		if (at === null || steps[at].waitsFor) return null;
		if (isBranch(at)) return -1;
		let pending = false;
		for (let i = at + 1; i < steps.length; i++) {
			if (isBranch(i)) continue;
			if (steps[i].route !== env.route) break;
			if (fits(i, env)) return i;
			if (resolve(i, env) !== null) pending = true;
		}
		return pending ? "wait" : -1;
	};

	/** Where Back goes: the nearest earlier fitting main-path stop on the same route, or -1. */
	const backTarget = (env: TourEnv): number => {
		const at = current(env);
		if (at === null) return -1;
		const route = steps[at].route;
		for (let i = at - 1; i >= 0; i--) {
			if (isBranch(i)) continue;
			if (steps[i].route !== route) return -1;
			if (fits(i, env)) return i;
		}
		return -1;
	};

	/** Advances past a waiting stop whose event came (even while paused: the person did it). */
	const advance = (to: number) => {
		if (to < 0) return end();
		moveTo(to);
		status = "running";
	};

	return {
		flow,
		status: () => status,
		stop(env) {
			const at = current(env);
			return at === null ? null : toStop(at, env);
		},
		next(env) {
			const to = nextTarget(env);
			if (to === null || to === "wait") return;
			if (to < 0) end();
			else moveTo(to);
		},
		back(env) {
			const to = backTarget(env);
			if (to >= 0) moveTo(to);
		},
		canBack: (env) => backTarget(env) >= 0,
		canNext: (env) => {
			const to = nextTarget(env);
			return to === "wait" || (to !== null && to >= 0);
		},
		handle(event) {
			if (status === "ended") return;
			const at = index;
			const def = steps[at];

			if (event.kind === "widget-added") {
				if (event.via === "direct") {
					// At the pick-a-type stop (the waiting stop just before the branch): a type that's
					// added straight away was picked.
					if (def.waitsFor && steps[at + 1]?.buttons === "direct-added") return advance(at + 1);
				} else if (def.route === "portal") {
					// Wherever the widget landed (another dashboard too): its stop, or the end.
					return advance(findAfter(at, (i) => steps[i].target === "added-widget"));
				}
				if (def.waitsFor === "widget-added") return advance(findAfter(at, () => true));
				return;
			}

			// Make a copy is the viewer tour's way out: the person did what it showed them, so it
			// ends as Done does (the host then offers chapter 2 on the copy).
			if (event.kind === "copy-made" && flow === "viewer") return end();

			if (event.kind === "route") {
				// Only a crossing to another kind of route (the portal) is the awaited move.
				if (def.waitsFor === "route" && event.route !== def.route) {
					const to = findAfter(at, (i) => steps[i].route === event.route);
					if (to >= 0) return advance(to);
				}
				// Leaving a Done stop is doing what it said (Save changes goes back to the dashboard): the
				// tour ends quietly instead of saying they've left its path.
				if (event.route !== def.route && def.buttons === "done") return end();
				if (event.route !== def.route) status = "paused";
				return;
			}

			if (def.waitsFor === event.kind) return advance(findAfter(at, () => true));

			const atPick = steps[at - 1]?.waitsFor === "add-menu-open";
			if (event.kind === "add-type-chosen") {
				if (atPick) {
					choosingAt = at;
					closedWhileChoosing = false;
				}
				return;
			}
			if (event.kind === "add-type-done") {
				// Nothing moved the tour on (no route, no widget): the menu's closing was off the path.
				const pending = choosingAt === at && closedWhileChoosing;
				choosingAt = -1;
				closedWhileChoosing = false;
				if (pending) status = "paused";
				return;
			}

			// Closing the Add widget menu without choosing leaves the path.
			if (event.kind === "add-menu-closed" && atPick) {
				if (choosingAt === at) closedWhileChoosing = true;
				else status = "paused";
			}
		},
		resume(env) {
			if (status === "ended") return;
			// The first stop not yet passed on this route; else the last passed one that fits (the
			// Add widget menu closed: back to Add widget).
			let to = -1;
			for (let i = index; i < steps.length; i++) {
				if (i !== index && isBranch(i)) continue;
				if (fits(i, env)) {
					to = i;
					break;
				}
			}
			for (let i = index - 1; to < 0 && i >= 0; i--) if (!isBranch(i) && fits(i, env)) to = i;
			if (to < 0) return end();
			moveTo(to);
			status = "running";
		},
		end
	};
}
