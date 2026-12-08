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
	stop(env: TourEnv): Stop | null; // null when ended
	next(env: TourEnv): void;
	back(env: TourEnv): void;
	handle(event: TourEvent, env: TourEnv): void;
	resume(env: TourEnv): void; // to the first stop that fits env.route
	end(): void;
}

/**
 * A tour over one flow. Plain state, no DOM: the runner passes what it sees as `env` and turns
 * app signals into events.
 *
 * - A stop shows when its target resolves and, on the current route, `env.exists` it. A stop on
 *   another route can't be checked, so it counts as shown. `stop()` skips forward past a stop
 *   that doesn't show (without moving the tour); `next` and `back` skip too, and `back` never
 *   crosses into another route.
 * - A "direct-added" stop is a branch off the main path, reached only by a direct add; it isn't
 *   counted on the main path, and Next from it ends the tour.
 * - `step`/`total` count the stops shown. A passed waiting stop counts (its target, like the open
 *   Add widget menu, goes away by design), and a stop beyond a waiting stop counts if its target
 *   resolves (the page changes before it's reached).
 */
export function createTour(flow: FlowId, flows: Record<FlowId, StepDef[]> = FLOWS): Tour {
	const steps = flows[flow];
	let index = 0;
	let status: TourStatus = steps.length ? "running" : "ended";
	/** The stops the tour has sat on (not those `stop()` skipped past). */
	const visited = new Set<number>([0]);

	const isBranch = (i: number) => steps[i].buttons === "direct-added";
	const resolve = (i: number, env: TourEnv): TargetId | null => {
		const target = steps[i].target;
		return typeof target === "function" ? target(env) : target;
	};
	/** Shown now: the target resolves and, on this route, is on the page. */
	const shows = (i: number, env: TourEnv): boolean => {
		const target = resolve(i, env);
		if (target === null) return false;
		return steps[i].route !== env.route || env.exists(target);
	};

	const moveTo = (i: number) => {
		index = i;
		visited.add(i);
	};
	const end = () => {
		status = "ended";
	};

	/** The stop showing now: the current one, or the first shown main-path stop after it. */
	const current = (env: TourEnv): number | null => {
		if (status === "ended") return null;
		for (let i = index; i < steps.length; i++) {
			if (i !== index && isBranch(i)) continue;
			if (shows(i, env)) return i;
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
		const shown = path.filter((i) => counted(i, at, env));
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
			if (at === null) {
				end();
				return null;
			}
			return toStop(at, env);
		},
		next(env) {
			const at = current(env);
			if (at === null || isBranch(at)) return end();
			const to = findAfter(at, (i) => shows(i, env));
			if (to < 0) return end();
			moveTo(to);
		},
		back(env) {
			const at = current(env);
			if (at === null) return;
			const route = steps[at].route;
			for (let i = at - 1; i >= 0; i--) {
				if (isBranch(i)) continue;
				if (steps[i].route !== route) return;
				if (shows(i, env)) return moveTo(i);
			}
		},
		handle(event) {
			if (status === "ended") return;
			const at = index;
			const def = steps[at];

			if (event.kind === "widget-added") {
				if (event.via === "direct") {
					// From a waiting stop before the branch (picking a type that's added straight away).
					const branch = steps.findIndex((s, i) => i > at && s.buttons === "direct-added");
					if (branch >= 0 && def.waitsFor) return advance(branch);
				} else if (def.route === "portal") {
					// Wherever the widget landed (another dashboard too): its stop, or the end.
					return advance(findAfter(at, (i) => steps[i].target === "added-widget"));
				}
				if (def.waitsFor === "widget-added") return advance(findAfter(at, () => true));
				return;
			}

			if (event.kind === "route") {
				if (def.waitsFor === "route") {
					const to = findAfter(at, (i) => steps[i].route === event.route);
					if (to >= 0) return advance(to);
				}
				if (event.route !== def.route) status = "paused";
				return;
			}

			if (def.waitsFor === event.kind) return advance(findAfter(at, () => true));

			// Closing the Add widget menu without choosing leaves the path.
			if (event.kind === "add-menu-closed" && steps[at - 1]?.waitsFor === "add-menu-open") {
				status = "paused";
			}
		},
		resume(env) {
			if (status === "ended") return;
			const fits = (i: number) => steps[i].route === env.route && shows(i, env);
			// The first stop not yet passed on this route; else the last passed one that fits (the
			// Add widget menu closed: back to Add widget).
			let to = -1;
			for (let i = index; i < steps.length; i++) {
				if (i !== index && isBranch(i)) continue;
				if (fits(i)) {
					to = i;
					break;
				}
			}
			for (let i = index - 1; to < 0 && i >= 0; i--) if (!isBranch(i) && fits(i)) to = i;
			if (to < 0) return end();
			moveTo(to);
			status = "running";
		},
		end
	};
}
