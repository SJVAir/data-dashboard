import { lookupRegionPlace } from "@sjvair/sdk";
import { getResolvers } from "./index";
import { hpiMeta } from "./hpi-meta";
import { untilAborted } from "./metadata";
import type { ChosenPlace, PlaceRef } from "./schema";

/** Where a Neighborhood profile's place leads. */
export type ProfileTract =
	| { kind: "no-place" }
	| { kind: "area" }
	| { kind: "outside" }
	/** `via` is the school or point that led to the tract; `null` for a tract place. */
	| { kind: "tract"; code: string; via: ChosenPlace | null };

/** A region the point lookup returns. */
type TractRegion = Awaited<ReturnType<typeof lookupRegionPlace>>[number];

export type TractDeps = {
	tractYear(signal?: AbortSignal): Promise<number>;
	locate(
		source: string,
		code: string,
		signal?: AbortSignal
	): Promise<{ lat: number; lon: number } | null>;
	lookup(lat: number, lon: number, signal?: AbortSignal): Promise<TractRegion[]>;
};

/** The app's dependencies: the HPI meta's tract year, the location resolver, the region lookup. */
export const appTractDeps: TractDeps = {
	async tractYear(signal) {
		return (await hpiMeta(signal)).vintage.tract_year;
	},
	async locate(source, code, signal) {
		const found = await getResolvers().locations.resolve(source, code, signal);
		return found?.point ?? null;
	},
	lookup(lat, lon) {
		return lookupRegionPlace({ lat, lon, type: ["tract"] });
	}
};

/** A coordinate rounded as the SDK and the server round it (3 decimals, about 100 m). */
function round(value: number): number {
	return Math.round(value * 1000) / 1000;
}

/** Each rounded point's tracts per dependency set, in memory only (keys never leave this module). */
const lookupsByDeps = new WeakMap<TractDeps, Map<string, Promise<TractRegion[]>>>();

/**
 * The census code of the tract (of the meta's tract year) containing a point; `null` when the
 * point is in none. Each rounded point is looked up once; a failed lookup rejects with an error
 * that names no coordinates and is retried on the next call.
 */
export async function tractAt(
	lat: number,
	lon: number,
	signal?: AbortSignal,
	deps: TractDeps = appTractDeps
): Promise<string | null> {
	let lookups = lookupsByDeps.get(deps);
	if (!lookups) lookupsByDeps.set(deps, (lookups = new Map()));
	const [x, y] = [round(lat), round(lon)];
	const key = `${x},${y}`;
	let found = lookups.get(key);
	if (!found) {
		found = deps.lookup(x, y).catch(() => {
			lookups.delete(key);
			throw new Error("Looking up the tract containing a point failed");
		});
		found.catch(() => {});
		lookups.set(key, found);
	}
	const [regions, year] = await Promise.all([untilAborted(found, signal), deps.tractYear(signal)]);
	const region = regions.find(
		(r) => r.type === "tract" && r.boundary?.version === String(year) && r.external_id !== null
	);
	return region?.external_id ?? null;
}

/** Resolves a widget's place to the tract it shows. */
export async function profileTract(
	place: PlaceRef | undefined,
	signal?: AbortSignal,
	deps: TractDeps = appTractDeps
): Promise<ProfileTract> {
	if (!place || place.kind === "default-place") return { kind: "no-place" };
	if (place.kind === "region") {
		return place.type === "tract"
			? { kind: "tract", code: place.code, via: null }
			: { kind: "area" };
	}
	let point: { lat: number; lon: number } | null;
	if (place.kind === "location") point = await deps.locate(place.source, place.code, signal);
	else point = { lat: place.lat, lon: place.lon };
	if (!point) return { kind: "outside" };
	const code = await tractAt(point.lat, point.lon, signal, deps);
	return code ? { kind: "tract", code, via: place } : { kind: "outside" };
}
