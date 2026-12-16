/**
 * Show as: a draft converted to another widget type, the one place the Data Portal picks which
 * conversion applies (`GetDataView`'s `switchType` and `convertToNow` call it).
 */
import type { CatalogEntry, Level } from "$lib/data/metadata";
import { isHPIType } from "$lib/widgets/hpi-types";
import { MAP_TYPE } from "$lib/widgets/map/options";
import { OUTSIDE_TYPE } from "$lib/widgets/outside";
import { getWidgetType, type WidgetType } from "$lib/widgets/registry";
import { offersNow } from "$lib/widgets/time";
import type { Draft } from "./draft.svelte";
import { hpiBase, toHPIDraft } from "./hpi-types";
import { fromMapDraft, isMapShaped, setHPI, toMapDraft } from "./map";
import { fromNowDraft, fromRangeDraft, isNowShaped, toNowDraft, type NowConversion } from "./now";

/** What a conversion reads besides the draft. */
export type ShowAsContext = {
	catalog: CatalogEntry[];
	/**
	 * The pollutants the target type offers: the Map's (the monitors meta's `available_pollutants`),
	 * or for "Can we go outside?" the ones with school guidelines. Other types offer them all.
	 */
	allowed: string[];
	/** A now type's new pollutant's scale, or `"unavailable"` (`toNowDraft`). */
	levels: Level[] | "unavailable";
	now: Date;
};

/** Whether `draft` already has now type `type`'s shape (the Map's own, for the Map). */
export function nowShaped(draft: Draft, type: WidgetType, ctx: ShowAsContext): boolean {
	return type.type === MAP_TYPE
		? isMapShaped(draft, ctx.now, ctx.catalog)
		: isNowShaped(draft, type);
}

/** The type `draft` converts from: none for a range draft already marked as a now type. */
export function sourceType(draft: Draft, ctx: ShowAsContext): WidgetType | undefined {
	const from = getWidgetType(draft.type);
	return from && offersNow(from) && !nowShaped(draft, from, ctx) ? undefined : from;
}

/**
 * `draft` as `to`: to the Map `toMapDraft`; to another now type `fromMapDraft` from a Map, else
 * `toNowDraft`; from a now type (the Map too) to a range type `fromMapDraft` or `fromNowDraft`;
 * between range types `fromRangeDraft`. To an HPI type `toHPIDraft`; from one, its place as a Chart
 * of the default layer (`hpiBase`) converted, with a note that HPI was left out, but to the Map,
 * which turns its HPI section on (the overall score). `dropped` says what was left out.
 */
export function showAsDraft(draft: Draft, to: WidgetType, ctx: ShowAsContext): NowConversion {
	if (isHPIType(to.type)) return toHPIDraft(draft, to);
	if (isHPIType(draft.type)) {
		const based = showAsDraft(hpiBase(draft), to, ctx);
		// The profile had no dates: the base's default range dropped is nothing to note.
		const converted = { ...based, dropped: based.dropped.filter((d) => d !== "dates") };
		if (to.type === MAP_TYPE) {
			setHPI(converted.draft, true);
			return converted;
		}
		return { ...converted, dropped: [...converted.dropped, "hpi"] };
	}
	const { catalog, allowed, levels, now } = ctx;
	if (to.type === MAP_TYPE) return toMapDraft(draft, catalog, allowed, now);
	const offered = to.type === OUTSIDE_TYPE ? allowed : undefined;
	const fromMap = draft.type === MAP_TYPE;
	if (offersNow(to)) {
		return fromMap
			? fromMapDraft(draft, to, catalog, levels, now, offered)
			: toNowDraft(draft, to, catalog, levels, sourceType(draft, ctx), offered);
	}
	const from = getWidgetType(draft.type);
	if (from && offersNow(from)) {
		return fromMap ? fromMapDraft(draft, to, catalog, "unavailable", now) : fromNowDraft(draft, to);
	}
	return fromRangeDraft(draft, from, to, now);
}
