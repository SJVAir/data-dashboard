import type { HPIMeta } from "@sjvair/sdk";
import { formatDate, formatNumber, formatValue } from "$lib/format";
import { m } from "$lib/paraglide/messages.js";

/** A 0–1 percentile in the server's words ("Healthier conditions than 35% of …"). */
export function percentileText(meta: HPIMeta, percentile: number): string {
	const percent = formatNumber(percentile, { style: "percent", maximumFractionDigits: 0 });
	return meta.texts.percentile.replaceAll("{percent}", percent);
}

/**
 * A field's value in words, as HPI meta's `format` and `precision` say: a share (0–1) as a percent
 * ("42%"), a number with the catalog's units ("4,254 people"), or dollars.
 */
export function valueText(
	info: { format: "percent" | "number" | "currency"; precision: number } | undefined,
	value: number,
	units: string
): string {
	const precision = info?.precision ?? 0;
	const digits = { minimumFractionDigits: precision, maximumFractionDigits: precision };
	if (info?.format === "percent") return formatNumber(value, { style: "percent", ...digits });
	if (info?.format === "currency")
		return formatNumber(value, { style: "currency", currency: "USD", ...digits });
	const number = formatValue(value, precision);
	return units ? m.map_hpi_value({ value: number, units }) : number;
}

/** The server's citation, its `{date}` the Pacific date it was accessed. */
export function citationText(meta: HPIMeta, date: Date): string {
	return meta.attribution.citation.replaceAll("{date}", formatDate(date));
}
