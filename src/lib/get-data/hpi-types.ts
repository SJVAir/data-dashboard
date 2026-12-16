/**
 * The Data Portal's conversions to and from the timeless HPI widget types (the Neighborhood
 * profile): one place, one HPI layer, no dates, resolution, selection, alert level or options.
 * Converting from one starts from a Chart at its place (`hpiBase`), so the existing conversions
 * run from there.
 *
 * Kept free of the SDK and adapters, so it can be unit-tested and stays out of the initial bundle.
 */
import { fromWhere, toWhere } from "$lib/places/selection";
import { HPI } from "$lib/widgets/hpi-types";
import { CHART_TYPE } from "$lib/widgets/chart";
import { DEFAULT_LAYER, DEFAULT_RANGE } from "$lib/widgets/defaults";
import type { WidgetType } from "$lib/widgets/registry";
import { MAP_TYPE } from "$lib/widgets/map/options";
import type { Draft } from "./draft.svelte";
import { setHPI } from "./map";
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

/**
 * `converted`, the conversion of an HPI draft's base (`hpiBase`) to `to`, finished: the base's
 * dates dropped are nothing to note (the profile had none); the Map turns its HPI section on (the
 * overall score); any other type notes that HPI was left out (`"hpi"`).
 */
export function fromHPI(converted: NowConversion, to: WidgetType): NowConversion {
	const out = { ...converted, dropped: converted.dropped.filter((d) => d !== "dates") };
	if (to.type === MAP_TYPE) {
		setHPI(out.draft, true);
		return out;
	}
	return { ...out, dropped: [...out.dropped, "hpi"] };
}

/**
 * An HPI draft as a Chart at the same place, of the default layer over the default range: what
 * the existing conversions start from when converting from an HPI type.
 */
export function hpiBase(draft: Draft): Draft {
	return {
		type: CHART_TYPE,
		data: {
			...firstPlace(draft.data),
			layers: [structuredClone(DEFAULT_LAYER)],
			dateRange: structuredClone(DEFAULT_RANGE)
		}
	};
}
