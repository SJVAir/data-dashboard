import type { Layer, Resolution, WidgetDataConfig } from "./schema";
import type { CatalogEntry } from "./metadata";
import { offeredLevels } from "./adapters/offered";
import { entryMeta, mainLayer } from "$lib/widgets/shared/input";

/** Every data level a widget offers, finest first. No quarter or season. */
export const LEVELS = ["raw", "hour", "day", "month", "year"] as const;
export type Level = (typeof LEVELS)[number];
/** The levels a Map offers. */
export const MAP_LEVELS: readonly Level[] = ["day", "month", "year"];
/**
 * Where a layer is fetched for: searched monitors, regions, ticked monitor types (every monitor
 * of them, through the bulk summaries, which like regions have no raw), or none (place-less).
 */
export type PlaceKind = "monitors" | "regions" | "monitor-types" | "none";

/** Whether air quality at `place` has no raw entries (regions and the bulk monitor summaries). */
const noRaw = (place: PlaceKind) => place === "regions" || place === "monitor-types";

/**
 * Datasets with no dates (HPI), used when the catalog doesn't list the dataset yet. They are
 * context layers: the dataset rules ignore them (decided 2026-12-15; see "Datasets line up").
 */
export const TIMELESS_DATASETS: ReadonlySet<string> = new Set(["hpi"]);

/**
 * Whether `layer`'s dataset has no dates: every entry type the catalog lists for it has no
 * resolutions, or the catalog lacks it and it is in `TIMELESS_DATASETS`.
 */
export function isTimeless(layer: Pick<Layer, "dataset">, catalog: CatalogEntry[]): boolean {
	const dataset = catalog.find((d) => d.id === layer.dataset);
	if (!dataset) return TIMELESS_DATASETS.has(layer.dataset);
	return (
		dataset.entryTypes.length > 0 && dataset.entryTypes.every((e) => e.resolutions.length === 0)
	);
}

/** Whether `value` is one of the dataset rules' levels. */
export const isLevel = (value: unknown): value is Level => LEVELS.includes(value as Level);
const rank = (level: Level): number => LEVELS.indexOf(level);

/**
 * The levels one layer offers (catalog `resolutions` ∩ `offeredLevels`, narrowed by place:
 * regions and ticked monitor types have no raw). An air-quality entry type listing only `raw`
 * offers every level at monitors (downsampled from raw) and none at regions or ticked monitor
 * types (no raw there to downsample). Unknown
 * entry type: []. A place-less layer whose dataset the catalog lacks: `LEVELS` narrowed by
 * `offeredLevels`.
 */
export function layerOffers(layer: Layer, catalog: CatalogEntry[], place: PlaceKind): Level[] {
	let resolutions: readonly Resolution[];
	if (layer.entryType) {
		const meta = entryMeta(catalog, layer);
		if (!meta) return [];
		resolutions = meta.entryType.resolutions;
	} else {
		// A place-less layer (a Map's smoke, fire, notices or use) has no entry type: it offers what
		// its dataset's entry types do together, or every level when the catalog lacks the dataset.
		const dataset = catalog.find((d) => d.id === layer.dataset);
		resolutions = dataset ? dataset.entryTypes.flatMap((e) => e.resolutions) : LEVELS;
	}
	const downsampled =
		layer.dataset === "air-quality" &&
		place === "monitors" &&
		resolutions.length === 1 &&
		resolutions[0] === "raw";
	const base = downsampled ? [...LEVELS] : offeredLevels(layer.dataset, resolutions);
	return LEVELS.filter(
		(level) =>
			base.includes(level) && !(layer.dataset === "air-quality" && noRaw(place) && level === "raw")
	);
}

/** Why a place has no raw for a layer its dataset reports raw for: an area, or ticked types. */
export type RawCause = "area" | "monitor-types";

/**
 * Why `layer` has no raw at `place` when its dataset does report raw (at monitors): an area's
 * air quality and ticked monitor types come from the server's summaries. `null` when raw is
 * offered, or when the dataset itself has none (its own reason applies).
 */
export function rawCause(layer: Layer, catalog: CatalogEntry[], place: PlaceKind): RawCause | null {
	if (layer.dataset !== "air-quality" || !noRaw(place)) return null;
	if (!layerOffers(layer, catalog, "monitors").includes("raw")) return null;
	return place === "regions" ? "area" : "monitor-types";
}

/** Levels every layer offers, finest first, limited to `within` (default LEVELS). */
export function datasetOffers(
	layers: readonly Layer[],
	catalog: CatalogEntry[],
	place: PlaceKind,
	within: readonly Level[] = LEVELS
): Level[] {
	const each = layers
		.filter((l) => !isTimeless(l, catalog))
		.map((l) => layerOffers(l, catalog, place));
	return LEVELS.filter((level) => within.includes(level) && each.every((o) => o.includes(level)));
}

/** The range ladder: up to 3 days raw, up to 7 hour, up to 365 day, else month. */
export function rangeLevel(spanDays: number): Level {
	if (spanDays <= 3) return "raw";
	if (spanDays <= 7) return "hour";
	if (spanDays <= 365) return "day";
	return "month";
}

export type Effective = {
	resolution: Level;
	automatic: boolean;
	/** Set when Automatic moved above the range's level: the layer whose offer moved it. */
	movedBy?: Layer;
	/** Layers that don't offer `resolution` (only possible from untrusted input). */
	misfits: Layer[];
	/**
	 * Set when the stored level is none the widget offers (a quarter or season, or hour or raw on
	 * a Map; only from untrusted input): nothing is drawn, the widget says the data isn't available
	 * at the chosen data resolution, and Get data blocks Save. `resolution` is then Automatic's,
	 * only so callers keep a level; `misfits` is empty. While unusable, place lookups (share
	 * points, the place picker) return no region, so a shared point is cleared rather than swapped.
	 */
	unusable?: true;
};

/**
 * The dataset's resolution. Pinned types (calendars `day`, Current `hour`) use the pin. Explicit
 * (`data.resolution`): as stored, or `unusable` when it is outside `within` (never a silent
 * Automatic). Automatic: the finest level at or above max(range level, floor)
 * every layer offers. When layers share no such level, the main layer (`mainLayer`; a Map's first
 * pollutant) decides and the others are misfits.
 */
export function effectiveResolution(args: {
	data: WidgetDataConfig;
	catalog: CatalogEntry[];
	place: PlaceKind;
	spanDays: number;
	pin?: Level;
	within?: readonly Level[];
	floor?: Level;
}): Effective {
	const { data, catalog, place, spanDays, pin, within = LEVELS, floor } = args;
	const layers = data.layers;
	const misfitsAt = (level: Level) =>
		layers.filter(
			(l) => !isTimeless(l, catalog) && !layerOffers(l, catalog, place).includes(level)
		);

	if (pin) return { resolution: pin, automatic: false, misfits: misfitsAt(pin) };
	const stored = data.resolution;
	if (isLevel(stored) && within.includes(stored)) {
		return { resolution: stored, automatic: false, misfits: misfitsAt(stored) };
	}
	if (stored !== undefined) {
		const { resolution } = effectiveResolution({
			...args,
			data: { ...data, resolution: undefined }
		});
		return { resolution, automatic: false, misfits: [], unusable: true };
	}

	const range = rangeLevel(spanDays);
	const ideal = floor && rank(floor) > rank(range) ? floor : range;
	const common = datasetOffers(layers, catalog, place, within).filter(
		(level) => rank(level) >= rank(ideal)
	);
	if (common.length > 0) {
		const resolution = common[0];
		const effective: Effective = { resolution, automatic: true, misfits: [] };
		if (rank(resolution) > rank(ideal)) {
			effective.movedBy = layers.find(
				(l) =>
					!isTimeless(l, catalog) &&
					layerOffers(l, catalog, place).find(
						(level) => within.includes(level) && rank(level) >= rank(ideal)
					) === resolution
			);
		}
		return effective;
	}

	// No shared level at or above the ideal: the main layer decides.
	const main = mainLayer(data, catalog) ?? layers.find((l) => !isTimeless(l, catalog));
	const own = main ? layerOffers(main, catalog, place).filter((l) => within.includes(l)) : [];
	const resolution =
		own.find((level) => rank(level) >= rank(ideal)) ?? own[own.length - 1] ?? ideal;
	return { resolution, automatic: true, misfits: misfitsAt(resolution) };
}

/** Why `layer` can't join a level, for the greyed reason: its finest offered level, or null. */
export function offeredFrom(layer: Layer, catalog: CatalogEntry[], place: PlaceKind): Level | null {
	return layerOffers(layer, catalog, place)[0] ?? null;
}
