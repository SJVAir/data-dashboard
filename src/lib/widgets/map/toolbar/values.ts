import type { OptionValues } from "@sjvair/map-sdk";
import { decodeRef, type MonitorFeatureProperties } from "@sjvair/map-sdk/data";
import type { FeatureCollection, Geometry } from "geojson";
import type { Layer } from "$lib/data/schema";
import {
	CLUSTER_LAYERS,
	clusteredOf,
	HPI_SCORE,
	MAP_TOOLBAR_KEYS,
	type ClusterLayer,
	type MapOptions
} from "../options";

/** The toolbar value key of the spray notices row. */
export const NOTICES_KEY = "notices";

/** The prefix of a location group row's value key (`location:<group key>`). */
export const LOCATION_PREFIX = "location:";

/** The toolbar value keys of the pesticide use rows (the Layers row, the figure). */
export const USE_KEY = "use";
export const USE_FIGURE_KEY = "useFigure";

/** The toolbar value keys of the Healthy Places Index rows (the Layers row, the field, the outline). */
export const HPI_KEY = "hpi";
export const HPI_FIELD_KEY = "hpiField";
export const HPI_OUTLINE_KEY = "hpiOutline";

/**
 * The Marker Clusters value keys: the one checkbox (the monitors', while they're the only layer
 * with clusters) and, with the spray notices too, a checkbox per layer (`clustered:<layer>`).
 */
export const CLUSTERED_KEY = "clustered";
const CLUSTERED_PREFIX = `${CLUSTERED_KEY}:`;

/** The value key of `layer`'s Marker Clusters checkbox. */
export function clusteredKey(layer: ClusterLayer): string {
	return `${CLUSTERED_PREFIX}${layer}`;
}

/** What the tile's data offers the toolbar. */
export type MapOffer = {
	/** The Map's pollutant when the server's map draws it, else none (never more than one). */
	pollutants: string[];
	/** The loaded monitors' types. */
	types: string[];
	hasInactive: boolean;
	hasInside: boolean;
	smokeAndFire: boolean;
	/** The tile has a drawable fill. */
	fill: boolean;
	/** The tile has a drawable spray notices layer. */
	notices: boolean;
	/** The location groups the tile draws (a type of theirs ticked), in order: a row each. */
	locations: { key: string; label: string }[];
	/** The tile has a drawable pesticide use layer: its figures. */
	use: { figures: string[] } | null;
	/** The tile has the HPI layer, the catalog lists it and names it: its row and group. */
	hpi: boolean;
};

export type MonitorFilters = {
	hiddenTypes: Set<string>;
	hideInactive: boolean;
	hideInside: boolean;
};

const TYPE_PREFIX = "type:";
const FLAT_KEYS = ["basemap", "fireAndSmoke", "inactive", "inside"] as const;

/** The toolbar's values: saved options over the defaults; the pollutant is the one drawn. */
export function toValues(
	options: MapOptions,
	offer: MapOffer,
	defaults: OptionValues,
	drawn: string | undefined,
	drawnFigure?: string,
	hpiField?: string
): OptionValues {
	const values: OptionValues = { ...defaults };
	for (const key of FLAT_KEYS) {
		const saved = options[key];
		if (saved !== undefined) values[key] = saved;
	}
	// Per layer when the defaults have the layers' keys (settingsGroup's `clusters.types`); an old
	// `clustered` shows on each layer without its own value.
	if (clusteredKey("monitors") in defaults) {
		for (const layer of CLUSTER_LAYERS) {
			if (clusteredKey(layer) in defaults)
				values[clusteredKey(layer)] = clusteredOf(options, layer);
		}
	} else {
		values[CLUSTERED_KEY] = clusteredOf(options, "monitors");
	}
	values.regions = options.fillShown !== false;
	values[NOTICES_KEY] = options.noticesShown !== false;
	values[USE_KEY] = options.useShown !== false;
	if (drawnFigure !== undefined) values[USE_FIGURE_KEY] = drawnFigure;
	values[HPI_KEY] = options.hpiShown !== false;
	values[HPI_OUTLINE_KEY] = options.hpiOutline === true;
	if (hpiField !== undefined) values[HPI_FIELD_KEY] = hpiField;
	if (drawn !== undefined) values.pollutant = drawn;
	const hidden = new Set(options.hiddenTypes);
	for (const type of offer.types) values[`${TYPE_PREFIX}${type}`] = !hidden.has(type);
	const hiddenGroups = new Set(options.hiddenLocationGroups);
	for (const { key } of offer.locations)
		values[`${LOCATION_PREFIX}${key}`] = !hiddenGroups.has(key);
	return values;
}

/** The options after the toolbar changed `changed` keys; a value equal to its default is removed. */
export function toOptions(
	current: MapOptions,
	next: OptionValues,
	changed: string[],
	defaults: OptionValues,
	firstFigure?: string
): MapOptions {
	const out: Record<string, unknown> = { ...current };
	const hidden = new Set(current.hiddenTypes);
	let typesChanged = false;
	const hiddenGroups = new Set(current.hiddenLocationGroups);
	let groupsChanged = false;
	// The layers the toolbar shows a Marker Clusters checkbox for (the one checkbox: the
	// monitors'). Only theirs are written, so an old `clustered` leaves nothing hidden behind.
	const perLayer = CLUSTER_LAYERS.filter((layer) => clusteredKey(layer) in next);
	const clusterLayers: readonly ClusterLayer[] = perLayer.length ? perLayer : ["monitors"];
	const clusters = Object.fromEntries(
		clusterLayers.map((layer) => [layer, clusteredOf(current, layer)])
	) as Partial<Record<ClusterLayer, boolean>>;
	let clustersChanged = false;
	for (const key of changed) {
		const value = next[key];
		if (key === CLUSTERED_KEY || key.startsWith(CLUSTERED_PREFIX)) {
			// The one checkbox is the monitors' (it shows only while they're the only such layer).
			const layer = key === CLUSTERED_KEY ? "monitors" : key.slice(CLUSTERED_PREFIX.length);
			if ((clusterLayers as readonly string[]).includes(layer)) {
				clusters[layer as ClusterLayer] = value !== false;
				clustersChanged = true;
			}
		} else if (key.startsWith(LOCATION_PREFIX)) {
			const group = key.slice(LOCATION_PREFIX.length);
			if (value === false) hiddenGroups.add(group);
			else hiddenGroups.delete(group);
			groupsChanged = true;
		} else if (key.startsWith(TYPE_PREFIX)) {
			const type = key.slice(TYPE_PREFIX.length);
			if (value === false) hidden.add(type);
			else hidden.delete(type);
			typesChanged = true;
		} else if (key === "regions") {
			if (value === false) out.fillShown = false;
			else delete out.fillShown;
		} else if (key === NOTICES_KEY) {
			if (value === false) out.noticesShown = false;
			else delete out.noticesShown;
		} else if (key === USE_KEY) {
			if (value === false) out.useShown = false;
			else delete out.useShown;
		} else if (key === USE_FIGURE_KEY) {
			if (typeof value !== "string" || value === firstFigure) delete out.useFigure;
			else out.useFigure = value;
		} else if (key === HPI_KEY) {
			if (value === false) out.hpiShown = false;
			else delete out.hpiShown;
		} else if (key === HPI_FIELD_KEY) {
			if (typeof value !== "string" || value === HPI_SCORE) delete out.hpiField;
			else out.hpiField = value;
		} else if (key === HPI_OUTLINE_KEY) {
			if (value === true) out.hpiOutline = true;
			else delete out.hpiOutline;
		} else if ((FLAT_KEYS as readonly string[]).includes(key)) {
			if (value === undefined || value === defaults[key]) delete out[key];
			else out[key] = value;
		}
	}
	if (typesChanged) {
		if (hidden.size === 0) delete out.hiddenTypes;
		else out.hiddenTypes = [...hidden];
	}
	if (clustersChanged) {
		// Each layer's value, so the old `clustered` can go: only the layers switched off. A layer
		// with no checkbox now keeps its own saved off (as a hidden row's value is kept); one it
		// only inherited from `clustered` isn't carried.
		delete out.clustered;
		const off = CLUSTER_LAYERS.filter((layer) =>
			clusterLayers.includes(layer) ? !clusters[layer] : current.clusters?.[layer] === false
		);
		if (off.length === 0) delete out.clusters;
		else out.clusters = Object.fromEntries(off.map((layer) => [layer, false]));
	}
	if (groupsChanged) {
		if (hiddenGroups.size === 0) delete out.hiddenLocationGroups;
		else out.hiddenLocationGroups = [...hiddenGroups];
	}
	return out as MapOptions;
}

/** The options without the toolbar's keys (the owner's Reset). */
export function withoutToolbar(options: MapOptions): MapOptions {
	const out: Record<string, unknown> = { ...options };
	for (const key of MAP_TOOLBAR_KEYS) delete out[key];
	return out as MapOptions;
}

/** What the monitors are filtered by; a row that is not offered filters nothing. */
export function activeFilters(
	options: MapOptions,
	_offer: MapOffer,
	rows: { types: boolean; inactive: boolean; inside: boolean },
	defaults: OptionValues
): MonitorFilters {
	return {
		hiddenTypes: rows.types ? new Set(options.hiddenTypes) : new Set(),
		hideInactive: rows.inactive && !(options.inactive ?? defaults.inactive === true),
		hideInside: rows.inside && !(options.inside ?? defaults.inside === true)
	};
}

/** Which toolbar groups have something to show. */
export function groupsShown(
	offer: MapOffer,
	monitorRowCount: number
): { pollutant: boolean; monitors: boolean; layers: boolean; use: boolean; hpi: boolean } {
	return {
		pollutant: offer.pollutants.length >= 2,
		monitors: monitorRowCount >= 2,
		layers:
			offer.smokeAndFire ||
			offer.fill ||
			offer.notices ||
			offer.locations.length > 0 ||
			offer.use !== null ||
			offer.hpi,
		use: offer.use !== null,
		hpi: offer.hpi
	};
}

/**
 * The monitors that are the tile's own places: its air-quality layer's searched monitors. The
 * toolbar's filters never hide them (ruling, 2026-11-13).
 */
export function placeMonitors(layer: Pick<Layer, "monitors"> | undefined): ReadonlySet<string> {
	return new Set(layer?.monitors ?? []);
}

/**
 * Whether the monitor `refKey` names is one of the tile's own (`exempt`): never filtered, and
 * the toolbar offers no filter rows for it.
 */
export function isExempt(refKey: string, exempt: ReadonlySet<string>): boolean {
	if (exempt.size === 0) return false;
	const ref = decodeRef(refKey);
	return ref?.kind === "monitor" && exempt.has(ref.id);
}

/**
 * The monitors left after the filters (other fields kept; `null` stays `null`). The `exempt`
 * monitors (the tile's own places) are always kept: the filters hide incidental monitors around
 * a place, never one the owner chose.
 */
export function filterMonitors<T extends FeatureCollection<Geometry, MonitorFeatureProperties>>(
	features: T | null,
	filters: MonitorFilters,
	exempt: ReadonlySet<string> = new Set()
): T | null {
	if (!features) return null;
	return {
		...features,
		features: features.features.filter((f) => {
			const p = f.properties;
			if (isExempt(p.refKey, exempt)) return true;
			if (filters.hiddenTypes.has(p.type)) return false;
			if (filters.hideInactive && p.isActive === false) return false;
			if (filters.hideInside && p.location === "inside") return false;
			return true;
		})
	};
}

export { hpiChoicesOf, type HPIChoice } from "../hpi-choices";
