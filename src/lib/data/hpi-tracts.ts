import { getHPITracts, type HPITract, type HPITractsQuery } from "@sjvair/sdk";
import { getResolvers } from "./index";
import { untilAborted } from "./metadata";

export type TractsDeps = {
	regionId(type: string, code: string): Promise<string | null>;
	list(query: HPITractsQuery, signal?: AbortSignal): Promise<HPITract[]>;
};

/** The app's dependencies: the region resolver's sqid, and the SDK's list (every page). */
export const appTractsDeps: TractsDeps = {
	async regionId(type, code) {
		const found = await getResolvers().regions.resolve(type, code);
		return found && found !== "unsupported" ? found.id : null;
	},
	list(query, signal) {
		return getHPITracts(query, { signal });
	}
};

/** The tracts an area's boundary holds: `contained` for a county or tract, `overlaps` otherwise. */
export function withinMode(type: string): "contained" | "overlaps" {
	return type === "county" || type === "tract" ? "contained" : "overlaps";
}

export type TractsIn = { tracts: HPITract[]; missing: { type: string; code: string }[] };

let memos = new WeakMap<TractsDeps, Map<string, Promise<TractsIn>>>();

/** Forgets the remembered tract lists (for tests). */
export function resetHpiTracts(): void {
	memos = new WeakMap();
}

function memoFor(deps: TractsDeps): Map<string, Promise<TractsIn>> {
	let memo = memos.get(deps);
	if (!memo) memos.set(deps, (memo = new Map()));
	return memo;
}

/** The lists' tracts merged by tract code, first seen first. */
function mergeByCode(lists: HPITract[][]): HPITract[] {
	const merged = new Map<string, HPITract>();
	for (const list of lists)
		for (const tract of list) if (!merged.has(tract.tract)) merged.set(tract.tract, tract);
	return [...merged.values()];
}

async function load(
	areas: { type: string; code: string }[],
	leastHealthyOnly: boolean,
	deps: TractsDeps
): Promise<TractsIn> {
	const extra = leastHealthyOnly ? { least_healthy_25pct: true } : {};
	if (areas.length === 0)
		return { tracts: mergeByCode([await deps.list({ ...extra })]), missing: [] };
	const found = await Promise.all(
		areas.map(async (area) => ({ area, id: await deps.regionId(area.type, area.code) }))
	);
	const missing = found.filter((f) => f.id === null).map((f) => f.area);
	const present = found.filter((f): f is { area: (typeof areas)[number]; id: string } => !!f.id);
	if (present.length === 0) throw new Error("None of the chosen areas could be found");
	const lists = await Promise.all(
		present.map((f) =>
			deps.list({ region_id: f.id, within_mode: withinMode(f.area.type), ...extra })
		)
	);
	return { tracts: mergeByCode(lists), missing };
}

/**
 * The tracts in the chosen areas (every Valley tract when there are none), merged by tract code
 * in first-seen order, with the areas the server doesn't know. Remembered per (sorted area keys,
 * switch) for the page; a failure is forgotten. The shared request carries no caller's signal,
 * so one caller's abort rejects only that caller.
 */
export function hpiTractsIn(
	areas: { type: string; code: string }[],
	leastHealthyOnly: boolean,
	signal?: AbortSignal,
	deps: TractsDeps = appTractsDeps
): Promise<TractsIn> {
	const memo = memoFor(deps);
	const key = `${areas
		.map((a) => `${a.type}:${a.code}`)
		.sort()
		.join("|")}#${leastHealthyOnly}`;
	let request = memo.get(key);
	if (!request) {
		const made = load(areas, leastHealthyOnly, deps);
		made.catch(() => {
			if (memo.get(key) === made) memo.delete(key);
		});
		memo.set(key, made);
		request = made;
	}
	return untilAborted(request, signal);
}
