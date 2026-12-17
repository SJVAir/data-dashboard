import { appTractsDeps, hpiTractsIn, type TractsIn } from "$lib/data/hpi-tracts";
import { untilAborted } from "$lib/data/metadata";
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
	/** An area's server id; null when the server doesn't have it. */
	regionId(type: string, code: string): Promise<string | null>;
	tracts(areas: RegionRef[], signal?: AbortSignal): Promise<TractsIn>;
};

const appDeps: WhereCodesDeps = {
	refs: whereRegionRefs,
	// The tract list's own lookup (cached by the resolver, so the list's is free).
	regionId: appTractsDeps.regionId,
	tracts: (areas, signal) => hpiTractsIn(areas, false, signal)
};

/**
 * The codes of the tracts the Map's HPI draws: those of the Where's regions (`whereRegionRefs`,
 * the regions the sites use, so a school or point is its region), by the Ranked tracts rule
 * (`hpiTractsIn`: contained in a county or tract, overlapping otherwise). None with no Where, never
 * every Valley tract; `{ unavailable }` as the Where's regions say (the frame says why), and
 * `region-unresolved` when the server has none of the areas (Retry couldn't change that). Rejects
 * when the areas or their tracts can't be loaded.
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
	// Looked up first, so an unknown area is told apart from a failed load without reading errors.
	const ids = await untilAborted(
		Promise.all(refs.map((ref) => deps.regionId(ref.type, ref.code))),
		signal
	);
	if (ids.every((id) => id === null)) return { unavailable: "region-unresolved" };
	const { tracts } = await deps.tracts(refs, signal);
	return new Set(tracts.map((t) => t.tract));
}
