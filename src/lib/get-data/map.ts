/**
 * Get data for the Map: its pollutants, smoke and fire, spray notices and pesticide use, and
 * converting a draft to and from it.
 */
import { everyMonitorType } from "$lib/data/layer-kind";
import type { CatalogEntry, Level, LocationGroup } from "$lib/data/metadata";
import type { DateRangeSpec, Layer, PesticideFilters, WidgetDataConfig } from "$lib/data/schema";
import { addDays, parseDateKey } from "$lib/format";
import { resolveRange } from "$lib/format/range";
import { fromWhere } from "$lib/places/selection";
import { mapType } from "$lib/widgets/map";
import { HPI_SCORE } from "$lib/widgets/map/options";
import {
	AIR_QUALITY,
	HMS_FIRE,
	HMS_SMOKE,
	HPI,
	LOCATIONS,
	MAP_MAX_STOPS,
	MAP_TYPE,
	PESTICIDE_NOTICES,
	PESTICIDE_USE,
	mapOptions,
	pollutantLayer,
	tickTypesIfNone,
	useFigureOf,
	type MapOptions
} from "$lib/widgets/map/options";
import { CHART_TYPE } from "$lib/widgets/chart";
import { getWidgetType, type WidgetType } from "$lib/widgets/registry";
import { mapLevel, type MapLevel } from "$lib/widgets/map/days";
import {
	isStripLayer,
	mainLayer,
	widgetEffective,
	widgetPlaceKind,
	widgetWhere
} from "$lib/widgets/shared/input";
import { blockedBySpan } from "./date-presets";
import type { Draft } from "./draft.svelte";
import {
	fromNowDraft,
	isDefaultRange,
	toNowDraft,
	type NowConversion,
	type NowDropped
} from "./now";

export { HMS_FIRE, HMS_SMOKE } from "$lib/widgets/map/options";

/** Fills the Map's regions by `type` (a region type id), or with none (`undefined`). */
export function setMapFill(draft: Draft, type: string | undefined): void {
	const options = { ...mapOptions(draft) };
	if (type) options.fill = type;
	else delete options.fill;
	writeOptions(draft, options);
}

/** Whether `layer` is a smoke or fire layer (a Map's, or a Chart's smoke at a place). */
function isHms(layer: Layer): boolean {
	return layer.dataset === HMS_SMOKE || layer.dataset === HMS_FIRE;
}

/** Whether `data` has the smoke layer or the fire layer. */
export function hasSmokeAndFire(data: WidgetDataConfig): boolean {
	return data.layers.some(isHms);
}

/** Adds or removes both place-less layers together (on adds whichever is missing). */
export function setSmokeAndFire(data: WidgetDataConfig, on: boolean): void {
	if (on) {
		for (const dataset of [HMS_SMOKE, HMS_FIRE]) {
			if (data.layers.some((l) => l.dataset === dataset)) continue;
			// Ahead of the notices and use, which stay last.
			const at = data.layers.findIndex(isMapPesticide);
			data.layers.splice(at < 0 ? data.layers.length : at, 0, { dataset });
		}
	} else {
		data.layers = data.layers.filter((l) => l.dataset !== HMS_SMOKE && l.dataset !== HMS_FIRE);
	}
}

/** Whether `data` has the spray notices layer. */
export function hasNotices(data: WidgetDataConfig): boolean {
	return data.layers.some((l) => l.dataset === PESTICIDE_NOTICES);
}

/** The Map's schools and child care layer, if it has one. */
export function locationsLayer(data: WidgetDataConfig): Layer | undefined {
	return data.layers.find((l) => l.dataset === LOCATIONS);
}

/**
 * Sets the ticked location types (the caller keeps the meta's order), as the one place-less
 * locations layer after the notices and ahead of the use; `[]` removes the layer. A group of
 * `groups` left with no type ticked leaves `hiddenLocationGroups` too, so ticking it again shows
 * it (as removing the use layer drops its options).
 */
export function setLocationTypes(
	draft: Draft,
	types: string[],
	groups: readonly LocationGroup[] = []
): void {
	const { data } = draft;
	dropUntickedGroups(draft, types, groups);
	if (!types.length) {
		data.layers = data.layers.filter((l) => l.dataset !== LOCATIONS);
		return;
	}
	const existing = locationsLayer(data);
	if (existing) {
		existing.locationTypes = [...types];
		return;
	}
	const at = data.layers.findIndex(isMapUse);
	data.layers.splice(at < 0 ? data.layers.length : at, 0, {
		dataset: LOCATIONS,
		locationTypes: [...types]
	});
}

/**
 * Removes from `hiddenLocationGroups` every group with none of `types` ticked: all of them when
 * none is, else those of `groups` with none ticked.
 */
function dropUntickedGroups(draft: Draft, types: string[], groups: readonly LocationGroup[]): void {
	const hidden = mapOptions(draft).hiddenLocationGroups;
	if (!hidden?.length) return;
	const ticked = new Set(types);
	const empty = new Set(
		groups.filter((g) => !g.types.some((t) => ticked.has(t.type))).map((g) => g.key)
	);
	const kept = types.length ? hidden.filter((key) => !empty.has(key)) : [];
	if (kept.length === hidden.length) return;
	const options = { ...mapOptions(draft) };
	if (kept.length) options.hiddenLocationGroups = kept;
	else delete options.hiddenLocationGroups;
	writeOptions(draft, options);
}

/**
 * A plain copy of `filters` (strings and string lists), safe to read from a reactive draft, which
 * `structuredClone` can't copy.
 */
function copyFilters(filters: PesticideFilters): PesticideFilters {
	return Object.fromEntries(
		Object.entries(filters).map(([key, value]) => [key, Array.isArray(value) ? [...value] : value])
	) as PesticideFilters;
}

/**
 * Whether `layer` is the Map's own pesticide use layer: one with no entry type (its figure is the
 * `useFigure` option). A Chart's use layer has one. An untrusted Chart pesticide layer with no
 * entry type (from a share link or an import) counts as the Map's use too.
 */
function isMapUse(layer: Layer): boolean {
	return layer.dataset === PESTICIDE_USE && !layer.entryType;
}

/** Whether `data` has the Map's Healthy Places Index layer. */
export function hasHPI(data: WidgetDataConfig): boolean {
	return data.layers.some((l) => l.dataset === HPI);
}

/** The HPI options, which go with the HPI layer. */
const HPI_OPTIONS = ["hpiField", "hpiOutline", "hpiShown"] as const;

/**
 * Adds the place-less HPI layer last (its field is the default, the score); or removes it with
 * its options.
 */
export function setHPI(draft: Draft, on: boolean): void {
	const { data } = draft;
	if (on) {
		if (hasHPI(data)) return;
		data.layers.push({ dataset: HPI });
		const stale = { ...mapOptions(draft) };
		if (stale.hpiField) {
			delete stale.hpiField;
			writeOptions(draft, stale);
		}
		return;
	}
	const options = { ...mapOptions(draft) };
	data.layers = data.layers.filter((l) => l.dataset !== HPI);
	for (const key of HPI_OPTIONS) delete options[key];
	writeOptions(draft, options);
}

/**
 * Shades `field` (`"hpi-score"` is the default and stored as missing). `"none"` with no outline
 * turns HPI off.
 */
export function setHPIField(draft: Draft, field: string): void {
	if (!hasHPI(draft.data)) return;
	const options = { ...mapOptions(draft) };
	if (field === "none" && !options.hpiOutline) {
		setHPI(draft, false);
		return;
	}
	if (field === HPI_SCORE) delete options.hpiField;
	else options.hpiField = field;
	if (field !== "none" || options.hpiOutline) delete options.hpiShown;
	writeOptions(draft, options);
}

/** Outlines the tracts; turning it off with no field shaded turns HPI off. */
export function setHPIOutline(draft: Draft, on: boolean): void {
	if (!hasHPI(draft.data)) return;
	const options = { ...mapOptions(draft) };
	if (on) {
		options.hpiOutline = true;
		delete options.hpiShown;
	} else {
		if (options.hpiField === "none") {
			setHPI(draft, false);
			return;
		}
		delete options.hpiOutline;
	}
	writeOptions(draft, options);
}

/** Whether `layer` is the Map's notices layer or its own use layer. */
function isMapPesticide(layer: Layer): boolean {
	return layer.dataset === PESTICIDE_NOTICES || isMapUse(layer);
}

/**
 * Adds the place-less spray notices layer after smoke and fire (ahead of the use), with the Map's
 * filter set (kept on the use layer while the notices were off), or removes it.
 */
export function setNotices(data: WidgetDataConfig, on: boolean): void {
	if (on) {
		if (hasNotices(data)) return;
		const filters = mapPesticideFilters(data);
		const at = data.layers.findIndex(isMapUse);
		data.layers.splice(at < 0 ? data.layers.length : at, 0, {
			dataset: PESTICIDE_NOTICES,
			...(filters ? { filters: copyFilters(filters) } : {})
		});
	} else {
		data.layers = data.layers.filter((l) => l.dataset !== PESTICIDE_NOTICES);
	}
}

/** Whether `data` has the Map's own pesticide use layer (a chart's never counts). */
export function hasUse(data: WidgetDataConfig): boolean {
	return data.layers.some(isMapUse);
}

/** The use options, which go with the use layer. */
const USE_OPTIONS = ["useFigure", "useShown"] as const;

/** Writes `options` to `draft`, or removes them when nothing is left. */
function writeOptions(draft: Draft, options: MapOptions): void {
	if (Object.keys(options).length) draft.options = options;
	else delete draft.options;
}

/**
 * Adds the place-less pesticide use layer last, with the Map's filter set (its period is the
 * Map's stop showing); or removes it with its options.
 */
export function setUse(draft: Draft, on: boolean): void {
	const { data } = draft;
	if (on) {
		if (hasUse(data)) return;
		const filters = mapPesticideFilters(data);
		data.layers.push({
			dataset: PESTICIDE_USE,
			...(filters ? { filters: copyFilters(filters) } : {})
		});
		return;
	}
	const options = { ...mapOptions(draft) };
	data.layers = data.layers.filter((l) => !isMapUse(l));
	for (const key of USE_OPTIONS) delete options[key];
	writeOptions(draft, options);
}

/** The layers that take the Map's pesticide filters: the notices and the Map's own use. */
function pesticideLayers(data: WidgetDataConfig): Layer[] {
	return data.layers.filter(isMapPesticide);
}

/** The first pesticide layer's filters (the layers are kept in step). */
export function mapPesticideFilters(data: WidgetDataConfig): PesticideFilters | undefined {
	return pesticideLayers(data).find((l) => l.filters)?.filters;
}

/** Writes `filters` to every pesticide layer; nothing in them removes them. */
export function setMapPesticideFilters(
	data: WidgetDataConfig,
	filters: PesticideFilters | undefined
): void {
	const kept: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(filters ?? {})) {
		if (value === undefined || (Array.isArray(value) && value.length === 0)) continue;
		kept[key] = value;
	}
	for (const layer of pesticideLayers(data)) {
		if (Object.keys(kept).length > 0) layer.filters = structuredClone(kept) as PesticideFilters;
		else delete layer.filters;
	}
}

/**
 * Whether `draft` already has the Map's shape, so opening it as a Map converts nothing: no day
 * selection and no date range the Map's span rules out at its resolution (`mapLevelOf`, with
 * `catalog`; none is Now); zero or one air-quality layer first, and at most `maxPlaces` places in
 * its Where; then only smoke and fire layers, then at most one spray notices layer, at most one
 * locations layer, at most one use layer and, last, at most one HPI layer (each with no entry
 * type, and optional filters).
 */
export function isMapShaped(
	draft: Draft,
	now: Date = new Date(),
	catalog: CatalogEntry[] = []
): boolean {
	const { data } = draft;
	if (data.timeSubRange) return false;
	const range = data.dateRange;
	if (range && blockedBySpan(range, mapType.span, now, mapLevelOf(data, catalog, range, now))) {
		return false;
	}
	const count = data.layers.findIndex((l) => l.dataset !== AIR_QUALITY);
	const pollutants = count < 0 ? data.layers : data.layers.slice(0, count);
	const rest = count < 0 ? [] : data.layers.slice(count);
	if (pollutants.length > 1) return false;
	if (pollutants.some((l) => !l.entryType)) return false;
	if (fromWhere(data).length > (mapType.accepts?.maxPlaces ?? 1)) return false;
	// Smoke and fire, then the notices, then the locations, then the use, each a step that never
	// goes back.
	const step = (l: Layer) =>
		isHms(l)
			? 0
			: l.dataset === PESTICIDE_NOTICES
				? 1
				: l.dataset === LOCATIONS
					? 2
					: l.dataset === PESTICIDE_USE
						? 3
						: l.dataset === HPI
							? 4
							: -1;
	let last = 0;
	for (const layer of rest) {
		const at = step(layer);
		if (at < last || (at > 0 && at === last)) return false;
		if (layer.entryType) return false;
		last = at;
	}
	return true;
}

/** The Map's own use layer. */
function mapUseLayer(data: WidgetDataConfig): Layer | undefined {
	return data.layers.find(isMapUse);
}

/**
 * The range the person chose for `draft`: a Map's own, else one that isn't still its type's
 * default (`isDefaultRange`, the rule `switchRange` follows). An untouched default isn't a
 * choice, so a new Map is Now; but one with pesticide use (`withUse`) keeps it, since use isn't
 * drawn on Now.
 */
function chosenRange(draft: Draft, withUse: boolean): DateRangeSpec | undefined {
	const range = draft.data.dateRange;
	if (draft.type === MAP_TYPE || withUse) return range;
	return isDefaultRange(range, getWidgetType(draft.type)) ? undefined : range;
}

/** The level a Map of `data` steps by over `range`: its effective resolution (Automatic too). */
export function mapLevelOf(
	data: WidgetDataConfig,
	catalog: CatalogEntry[],
	range: DateRangeSpec,
	now: Date
): MapLevel {
	const place = widgetPlaceKind(data);
	return mapLevel(widgetEffective({ type: MAP_TYPE, data }, catalog, place, range, now).resolution);
}

/** The first day of the period `back` periods before the one holding `date`. */
function periodsBack(date: string, level: MapLevel, back: number): string {
	if (level === "day") return addDays(date, -back);
	const { y, m } = parseDateKey(date);
	if (level === "year") return `${String(y - back).padStart(4, "0")}-01-01`;
	const months = y * 12 + (m - 1) - back;
	const year = Math.floor(months / 12);
	return `${String(year).padStart(4, "0")}-${String((months % 12) + 1).padStart(2, "0")}-01`;
}

/**
 * `range` as the Map takes it at `level`: as it is within the Map's span; a longer one cut to its
 * last `MAP_MAX_STOPS` stops at the level (`cut`). At Daily and Monthly a rolling one becomes the
 * trailing days or months up to today, so it keeps rolling; at Yearly (trailing ranges have no
 * `year` unit) it becomes a fixed custom range of the last 366 years, which doesn't roll. None
 * for one shorter than a day (a few trailing hours), which the Map can't step through.
 */
function mapRange(
	range: DateRangeSpec,
	now: Date,
	level: MapLevel
): { range?: DateRangeSpec; cut?: true } {
	const block = blockedBySpan(range, mapType.span, now, level);
	if (!block) return { range: structuredClone(range) };
	if (block === "too-short") return {};
	if (range.kind === "trailing" && level !== "year") {
		return { range: { kind: "trailing", amount: MAP_MAX_STOPS, unit: level }, cut: true };
	}
	const { lastDate } = resolveRange(range, now, level);
	return {
		range: {
			kind: "custom",
			start: periodsBack(lastDate, level, MAP_MAX_STOPS - 1),
			end: lastDate
		},
		cut: true
	};
}

// Lives with the Map's options (the starter's hand-off uses it too).
export { tickTypesIfNone };

/**
 * A draft becoming a Map with no monitors of its own (no ticked types, no searched monitors) is a
 * new Map: its air-quality layer ticks every monitor type (`everyMonitorType`, spec decision 8). A
 * draft with ticks or searched monitors keeps them. Nothing is ticked when the catalog lacks them.
 */
export function tickEveryTypeIfNone(data: WidgetDataConfig, catalog: CatalogEntry[]): void {
	tickTypesIfNone(data, everyMonitorType(catalog));
}

/**
 * `draft` (any type) as a Map: the source's pollutant (the first offered when the Map doesn't
 * offer it, or for a Forecast strip; none when the source has none: None, or only other data,
 * whose ticks and searched monitors under None are kept), its places (≤ 25),
 * smoke and fire on when the source had a smoke layer, and the range the person chose
 * (`chosenRange`, then `mapRange`: cut to the Map's 366 stops at its resolution with a
 * `"range-cut"` note and `cutAt`, the level; none,
 * or a default range, is Now). A day selection is dropped with
 * a `"selection"` note. A Map draft (one opened over its place cap, say) keeps its one pollutant,
 * its smoke and fire, its notices, use and HPI, and its options.
 *
 * From another type, the first pesticide use layer becomes the Map's use: its filters are the
 * Map's filter set and its entry type the `useFigure` (unless it's the catalog's first, the
 * default); the source's range is kept even when it's the type's untouched default, since use
 * isn't drawn on Now. Other use layers are left out (`"overlays"`). A chart of pesticide use only
 * gets no pollutant. The Map's resolution (and so its cut) is
 * that of the layers it ends with.
 */
export function toMapDraft(
	draft: Draft,
	catalog: CatalogEntry[],
	allowed: string[],
	now: Date = new Date()
): NowConversion {
	const converted = toNowDraft(draft, mapType, catalog, [], undefined, allowed);
	const data = converted.draft.data;
	const kept = new Set<Layer>();
	// A source with no pollutant (None, or only other data; a Forecast strip's forecasts aside)
	// gets none on the Map either (decision 6). An air-quality layer kept with None keeps its
	// ticks and searched monitors (decision 31).
	const aq = draft.data.layers.find((l) => l.dataset === AIR_QUALITY);
	const strip = draft.data.layers.length === 1 && isStripLayer(draft.data, draft.data.layers[0]);
	const noPollutant = !aq?.entryType && !strip;
	if (noPollutant) {
		const none: Layer = {
			dataset: AIR_QUALITY,
			...(aq?.monitors?.length ? { monitors: [...aq.monitors] } : {}),
			...(aq?.monitorTypes?.length ? { monitorTypes: [...aq.monitorTypes] } : {})
		};
		data.layers = none.monitors || none.monitorTypes ? [none] : [];
		if (aq) kept.add(aq);
	}
	// From another type it's a new Map; a Map's own ticks (or none) are kept.
	if (draft.type !== MAP_TYPE) tickEveryTypeIfNone(data, catalog);
	const selection = draft.data.timeSubRange;
	const fromMap = draft.type === MAP_TYPE;
	if (fromMap) {
		// The converted layer's source (its pollutant).
		const source = pollutantLayer(draft.data, catalog);
		if (source) kept.add(source);
	}
	if (draft.data.layers.some(isHms)) setSmokeAndFire(data, true);
	const notices = fromMap
		? draft.data.layers.find((l) => l.dataset === PESTICIDE_NOTICES)
		: undefined;
	if (notices) data.layers.push(structuredClone(notices));
	const locations = fromMap ? locationsLayer(draft.data) : undefined;
	if (locations) data.layers.push(structuredClone(locations));
	const useOptions: MapOptions = {};
	let use: Layer | undefined;
	if (fromMap) {
		use = mapUseLayer(draft.data);
		if (use) data.layers.push(structuredClone(use));
	} else {
		use = draft.data.layers.find((l) => l.dataset === PESTICIDE_USE);
		if (use) {
			data.layers.push({
				dataset: PESTICIDE_USE,
				...(use.filters ? { filters: copyFilters(use.filters) } : {})
			});
			if (use.entryType && use.entryType !== useFigureOf({}, catalog)) {
				useOptions.useFigure = use.entryType;
			}
		}
	}
	// The HPI is the Map's own too: kept, last, with its options.
	const hpi = fromMap ? draft.data.layers.find((l) => l.dataset === HPI) : undefined;
	if (hpi) data.layers.push(structuredClone(hpi));
	const shown = chosenRange(draft, !!use);
	const level = shown ? mapLevelOf(data, catalog, shown, now) : "day";
	const range = shown ? mapRange(shown, now, level) : {};
	if (range.range) data.dateRange = range.range;
	// The source layer, the pollutants kept, smoke (carried over as smoke and fire) and the use
	// taken aren't left out.
	const source = mainLayer(draft.data, catalog) ?? draft.data.layers[0];
	// With no pollutant, nothing takes the source layer's place, so it counts as left out too.
	const others = draft.data.layers.some(
		(l) =>
			(noPollutant || l !== source) &&
			!kept.has(l) &&
			!isHms(l) &&
			l !== notices &&
			l !== locations &&
			l !== use &&
			l !== hpi
	);
	// A pollutant replaces the source layer only when the Map has one and the source wasn't the
	// use, which the Map keeps as its own.
	const replaced = !noPollutant && !(use && source === use);
	const dropped: NowDropped[] = converted.dropped.filter(
		(d) => d !== "dates" && (d !== "overlays" || others) && (d !== "pollutant" || replaced)
	);
	if (shown && !range.range) dropped.push("dates");
	if (range.cut) dropped.push("range-cut");
	if (selection) dropped.push("selection");
	const options = fromMap ? mapOptions(draft) : useOptions;
	const { pollutant, ...rest } = converted;
	return {
		...rest,
		...(pollutant && replaced ? { pollutant } : {}),
		draft: { ...converted.draft, ...(Object.keys(options).length ? { options } : {}) },
		dropped,
		...(selection ? { selection: structuredClone(selection) } : {}),
		...(range.cut ? { cutAt: level } : {})
	};
}

/**
 * A Map draft cut to its pollutant (no layers with none), at its Where, over its range (if it has
 * one), with no options. `dropped` says when other layers (smoke and fire, notices, use) were left
 * out (`"overlays"`), when schools and child care were (`"locations"`), when marks were
 * (`"marks"`) and when a region fill was (`"fill"`).
 */
export function mapShowingOnly(
	draft: Draft,
	catalog: CatalogEntry[]
): { draft: Draft; dropped: NowDropped[] } {
	const options = mapOptions(draft);
	const pollutant = pollutantLayer(draft.data, catalog);
	const layer: Layer | undefined = pollutant ? structuredClone({ ...pollutant }) : undefined;
	const dropped: NowDropped[] = [];
	if (draft.data.layers.some((l) => l !== pollutant && l.dataset !== LOCATIONS)) {
		dropped.push("overlays");
	}
	if (locationsLayer(draft.data)) dropped.push("locations");
	if (options.marks?.length) dropped.push("marks");
	if (options.fill) dropped.push("fill");
	return {
		draft: {
			type: draft.type,
			data: {
				...(draft.data.dateRange ? { dateRange: structuredClone(draft.data.dateRange) } : {}),
				...widgetWhere(draft.data),
				layers: layer ? [layer] : []
			},
			...(draft.thresholds ? { thresholds: structuredClone(draft.thresholds) } : {})
		},
		dropped
	};
}

/**
 * A Map draft as `type`: its pollutant at the places; smoke, fire and marks dropped with
 * notes. A now type then follows its own rules (`toNowDraft`, with `levels`: the alert level's
 * scale, or `"unavailable"` to leave the default owed; a range is left out with a note); a range
 * type takes the Map's range when it fits the type's span (else, and for a Map on Now, the
 * type's default range) and its place cap (`fromNowDraft`), and the Map's saved resolution
 * unless the type pins one (the calendars); Automatic stays Automatic.
 *
 * A Chart also takes the use, as a pesticide layer of the figure drawn (`useFigureOf`) with the
 * Map's filters (its periods are the Chart's, at the Chart's resolution). Any other type leaves
 * it out (`"overlays"`).
 */
export function fromMapDraft(
	draft: Draft,
	type: WidgetType,
	catalog: CatalogEntry[],
	levels: Level[] | "unavailable" = "unavailable",
	now: Date = new Date(),
	allowed?: string[]
): NowConversion {
	const one = mapShowingOnly(draft, catalog);
	// `type` is never the Map (Map to Map goes through `toMapDraft`), so a now type here is one.
	const converted =
		type.time === "now"
			? toNowDraft(one.draft, type, catalog, levels, mapType, allowed)
			: fromNowDraft(one.draft, type);
	const range = one.draft.data.dateRange;
	if (type.time !== "now" && range && !blockedBySpan(range, type.span, now)) {
		converted.draft.data.dateRange = structuredClone(range);
	}
	// A chosen resolution is never reset by itself: a range type that doesn't pin one keeps the
	// Map's (one that doesn't fit shows blocked there). Automatic stays absent, and a Map on Now
	// has no resolution, so a stale one isn't carried to the type's default range.
	const resolution = draft.data.resolution;
	if (type.time !== "now" && !type.resolution && range && resolution) {
		converted.draft.data.resolution = resolution;
	}
	const use = mapUseLayer(draft.data);
	const figure = useFigureOf(mapOptions(draft), catalog);
	let dropped = [...one.dropped];
	if (use && type.type === CHART_TYPE && figure) {
		// The use has its own outcome, so "overlays" stays only for the other layers left out.
		const pollutant = pollutantLayer(draft.data, catalog);
		const others = draft.data.layers.some(
			(l) => l !== pollutant && l !== use && l.dataset !== LOCATIONS
		);
		if (!others) dropped = dropped.filter((d) => d !== "overlays");
		converted.draft.data.layers.push({
			dataset: PESTICIDE_USE,
			entryType: figure,
			...(use.filters ? { filters: copyFilters(use.filters) } : {})
		});
	}
	const locationTypes = locationsLayer(draft.data)?.locationTypes;
	return {
		...converted,
		dropped: [...new Set([...dropped, ...converted.dropped])],
		...(dropped.includes("locations") && { locationTypes: [...(locationTypes ?? [])] })
	};
}
