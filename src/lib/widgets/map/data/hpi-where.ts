import { hpiTractsIn, type TractsIn } from "$lib/data/hpi-tracts";
import type { WidgetDataConfig } from "$lib/data/schema";
import type { UnavailableReason } from "$lib/data/types";
import type { RegionRef } from "../regions";
import { whereRegionRefs } from "./locations";

/** Where the Where's regions and their tracts come from (stubbed in tests). */
export type WhereCodesDeps = {
	refs(
		data: WidgetDataConfig,
		signal?: AbortSignal
	): Promise<RegionRef[] | { unavailable: UnavailableReason }>;
	tracts(areas: RegionRef[], signal?: AbortSignal): Promise<TractsIn>;
};

const appDeps: WhereCodesDeps = {
	refs: whereRegionRefs,
	tracts: (areas, signal) => hpiTractsIn(areas, false, signal)
};

/**
 * The codes of the tracts the Map's HPI draws: those of the Where's regions (`whereRegionRefs`,
 * the regions the sites use, so a school or point is its region), by the Ranked tracts rule
 * (`hpiTractsIn`: contained in a county or tract, overlapping otherwise). None with no Where, never
 * every Valley tract; `{ unavailable }` as the Where's regions say (the frame says why). Rejects as
 * `hpiTractsIn` does, when none of the areas can be found.
 */
export async function hpiWhereCodes(
	data: WidgetDataConfig,
	signal?: AbortSignal,
	deps: WhereCodesDeps = appDeps
): Promise<ReadonlySet<string> | { unavailable: UnavailableReason }> {
	const refs = await deps.refs(data, signal);
	if (!Array.isArray(refs)) return refs;
	// `hpiTractsIn` lists every Valley tract for no areas: the HPI draws none instead.
	if (refs.length === 0) return new Set();
	const { tracts } = await deps.tracts(refs, signal);
	return new Set(tracts.map((t) => t.tract));
}
