/**
 * The Data Portal's conversions to and from the timeless HPI widget types: the Neighborhood
 * profile (one place, one HPI layer) and Ranked tracts (any number of areas, 1–8 HPI field layers,
 * its switch), with no dates, resolution, selection or alert level. Converting from one starts
 * from a Chart at its places (`hpiBase`), so the existing conversions run from there.
 *
 * Kept free of the SDK and adapters, so it can be unit-tested and stays out of the initial bundle.
 */
import { fromWhere, toWhere } from "$lib/places/selection";
import { HPI, HPI_PROFILE_TYPE, HPI_RANKED_TYPE, HPI_SCORE } from "$lib/widgets/hpi-types";
import { rankedOptions } from "$lib/widgets/hpi-ranked/options";
import { CHART_TYPE } from "$lib/widgets/chart";
import { DEFAULT_LAYER, DEFAULT_RANGE } from "$lib/widgets/defaults";
import type { WidgetType } from "$lib/widgets/registry";
import { MAP_TYPE } from "$lib/widgets/map/options";
import { LIMITS } from "$lib/data/schema";
import type { Draft } from "./draft.svelte";
import { setHPI, setHPIField } from "./map";
import type { NowConversion, NowDropped } from "./now";

/**
 * `data`'s first place, as a Where (any kind: a school, a point, a tract or another area). A
 * starter's `default-place` reads as no picks, but it's kept as the one place, as the now types
 * keep it (`toNowDraft`).
 */
function firstPlace(data: Draft["data"]): Pick<Draft["data"], "place"> {
	if (data.place) return { place: structuredClone(data.place) };
	return toWhere(fromWhere(data).slice(0, 1));
}

/**
 * `draft` as HPI type `to`: its first place and the one HPI layer. `dropped` notes the dates
 * (`"dates"`, and a day selection, `"selection"`), the other layers (`"overlays"`), the other places
 * and any monitors (`"places"`) and the alert level (`"alert"`).
 */
export function toHPIDraft(draft: Draft, to: WidgetType): NowConversion {
	const { data } = draft;
	const picks = fromWhere(data);
	const monitors = data.layers.some((l) => l.monitors?.length || l.monitorTypes?.length);
	const dropped: NowDropped[] = [];
	if (data.dateRange || data.timeSubRange) dropped.push("dates");
	if (data.timeSubRange) dropped.push("selection");
	if (data.layers.filter((l) => l.dataset !== HPI).length > 1) dropped.push("overlays");
	if (picks.length > 1 || monitors) dropped.push("places");
	if (draft.thresholds?.length) dropped.push("alert");
	return {
		draft: { type: to.type, data: { ...firstPlace(data), layers: [{ dataset: HPI }] } },
		dropped,
		...(data.timeSubRange ? { selection: structuredClone(data.timeSubRange) } : {})
	};
}

/** Ranked tracts' most fields (its layers). */
const MAX_RANKED_FIELDS = LIMITS.LAYERS_MAX;

/** A Ranked tracts draft's HPI fields, in column order: unique, at most 8. */
function rankedFields(data: Draft["data"]): string[] {
	const fields = data.layers.flatMap((l) =>
		l.dataset === HPI && l.entryType ? [l.entryType] : []
	);
	return [...new Set(fields)].slice(0, MAX_RANKED_FIELDS);
}

/** The county a tract code is in: its first five digits (06019000602 → county 06019). */
function tractCounty(code: string): { type: "county"; code: string } {
	return { type: "county", code: code.slice(0, 5) };
}

/**
 * The county `draft` becomes as Ranked tracts, for the Data Portal to check with the regions
 * resolver: a Neighborhood profile's tract's county (`toRankedDraft` puts it in the Where);
 * `null` for anything else.
 */
export function countyToCheck(draft: Draft): { type: "county"; code: string } | null {
	const place = draft.data.place;
	if (draft.type !== HPI_PROFILE_TYPE || place?.kind !== "region" || place.type !== "tract") {
		return null;
	}
	return tractCounty(place.code);
}

/**
 * `draft` as Ranked tracts: its areas kept (a school or point too, as one place, for the Data
 * Portal to swap for its area: `areaToLookUp`, `withArea`; a starter's `default-place` reads as no
 * areas), a profile's tract as its county (`countyToCheck`), and the overall score as its one
 * field. A Ranked tracts draft keeps its fields (unique, at most 8) and its switch. `dropped` notes
 * the dates (`"dates"`, and a day selection, `"selection"`), the other layers (`"overlays"`) and
 * the alert level (`"alert"`).
 */
export function toRankedDraft(draft: Draft): NowConversion {
	const { data } = draft;
	const own = draft.type === HPI_RANKED_TYPE;
	const dropped: NowDropped[] = [];
	if (data.dateRange || data.timeSubRange) dropped.push("dates");
	if (data.timeSubRange) dropped.push("selection");
	if (!own && data.layers.filter((l) => l.dataset !== HPI).length > 1) dropped.push("overlays");
	if (draft.thresholds?.length) dropped.push("alert");
	const county = countyToCheck(draft);
	const where: Pick<Draft["data"], "place" | "selection"> = county
		? { place: { kind: "region", ...county } }
		: data.place?.kind === "location" || data.place?.kind === "point"
			? { place: structuredClone(data.place) }
			: toWhere(fromWhere(data));
	const fields = own ? rankedFields(data) : [];
	const layers = (fields.length ? fields : [HPI_SCORE]).map((entryType) => ({
		dataset: HPI,
		entryType
	}));
	const on = own && rankedOptions(draft.options).leastHealthyOnly;
	return {
		draft: {
			type: HPI_RANKED_TYPE,
			data: { ...structuredClone(where), layers },
			...(on ? { options: { leastHealthyOnly: true as const } } : {})
		},
		dropped,
		...(data.timeSubRange ? { selection: structuredClone(data.timeSubRange) } : {})
	};
}

/**
 * A Ranked tracts conversion whose county (`countyToCheck`) the regions resolver couldn't find:
 * no area (every Valley tract), noted (`"county"`).
 */
export function withoutCounty(converted: NowConversion): NowConversion {
	const data = structuredClone(converted.draft.data);
	delete data.place;
	delete data.selection;
	return {
		...converted,
		draft: { ...converted.draft, data },
		dropped: [...new Set([...converted.dropped, "county" as const])]
	};
}

/**
 * `converted`, the conversion of an HPI draft's base (`hpiBase`) to `to`, finished: the base's
 * dates dropped are nothing to note (the HPI type had none); the Map turns its HPI section on,
 * shading `from`'s first field (a Ranked tracts draft's; else the overall score); any other type
 * notes that HPI was left out (`"hpi"`).
 */
export function fromHPI(converted: NowConversion, to: WidgetType, from?: Draft): NowConversion {
	const out = { ...converted, dropped: converted.dropped.filter((d) => d !== "dates") };
	if (to.type === MAP_TYPE) {
		setHPI(out.draft, true);
		const first = from?.type === HPI_RANKED_TYPE ? rankedFields(from.data)[0] : undefined;
		if (first) setHPIField(out.draft, first);
		return out;
	}
	return { ...out, dropped: [...out.dropped, "hpi"] };
}

/**
 * An HPI draft as a Chart at the same place (Ranked tracts': all its areas), of the default layer
 * over the default range: what the existing conversions start from when converting from an HPI
 * type.
 */
export function hpiBase(draft: Draft): Draft {
	const where =
		draft.type === HPI_RANKED_TYPE
			? structuredClone({
					...(draft.data.place ? { place: draft.data.place } : {}),
					...(draft.data.selection ? { selection: draft.data.selection } : {})
				})
			: firstPlace(draft.data);
	return {
		type: CHART_TYPE,
		data: {
			...where,
			layers: [structuredClone(DEFAULT_LAYER)],
			dateRange: structuredClone(DEFAULT_RANGE)
		}
	};
}

/** Adds HPI field `id` as the last column of a Ranked tracts draft; a duplicate or a ninth is ignored. */
export function addHPIField(draft: Draft, id: string): void {
	const { layers } = draft.data;
	if (layers.length >= MAX_RANKED_FIELDS || layers.some((l) => l.entryType === id)) return;
	layers.push({ dataset: HPI, entryType: id });
}

/** Removes the field at `index`; the last field stays (a table needs a column). */
export function removeHPIField(draft: Draft, index: number): void {
	const { layers } = draft.data;
	if (layers.length <= 1 || index < 0 || index >= layers.length) return;
	layers.splice(index, 1);
}

/** Moves the field at `index` one place earlier (`-1`) or later (`1`); a no-op at the ends. */
export function moveHPIField(draft: Draft, index: number, by: -1 | 1): void {
	const { layers } = draft.data;
	const to = index + by;
	if (index < 0 || index >= layers.length || to < 0 || to >= layers.length) return;
	[layers[index], layers[to]] = [layers[to], layers[index]];
}
