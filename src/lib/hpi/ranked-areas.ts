import { getResolvers } from "$lib/data";
import type { WidgetDataConfig } from "$lib/data/schema";
import { formatList } from "$lib/format";
import { m } from "$lib/paraglide/messages.js";
import { fromWhere } from "$lib/places/selection";

export type RankedArea = { type: string; code: string };

type Where = Pick<WidgetDataConfig, "place" | "selection">;

/** The chosen areas (a Chart's `place` or `selection`); none is every Valley tract. */
export function rankedAreas(data: Where): RankedArea[] {
	return fromWhere(data).flatMap((p) =>
		p.kind === "region" ? [{ type: p.type, code: p.code }] : []
	);
}

/** A school or point: not an area, so Ranked tracts lists nothing for it (never the Valley). */
export function rankedNotArea(data: Pick<WidgetDataConfig, "place">) {
	const place = data.place;
	return place?.kind === "location" || place?.kind === "point" ? place : null;
}

export const rankedAreaKey = (area: RankedArea) => `${area.type}:${area.code}`;

/** Each area's name by `type:code` (the code when the resolver has none). */
export async function rankedAreaNames(
	areas: RankedArea[],
	signal?: AbortSignal
): Promise<Map<string, string>> {
	const pairs = await Promise.all(
		areas.map(async (area) => {
			const found = await getResolvers()
				.regions.resolve(area.type, area.code, signal)
				.catch(() => null);
			return [
				rankedAreaKey(area),
				found && found !== "unsupported" ? found.name : area.code
			] as const;
		})
	);
	return new Map(pairs);
}

/** The areas in words ("Fresno and Clovis"). */
export function areasInWords(areas: RankedArea[], names: Map<string, string>): string {
	return formatList(areas.map((area) => names.get(rankedAreaKey(area)) ?? area.code));
}

/** The note for areas that couldn't be found, naming them; `null` when none. */
export function missingAreasNote(
	missing: RankedArea[],
	names: Map<string, string> | undefined
): string | null {
	if (missing.length === 0) return null;
	return m.hpi_ranked_missing({
		areas: formatList(missing.map((a) => names?.get(rankedAreaKey(a)) ?? a.code)),
		count: missing.length
	});
}
