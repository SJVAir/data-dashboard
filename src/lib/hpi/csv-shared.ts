import type { HPIMeta } from "@sjvair/sdk";
import { m } from "$lib/paraglide/messages.js";
import { citationText } from "./format";

const filled = (line: string) => line.trim() !== "";

/**
 * HPI's attribution as the leading lines of a file: the widget's "Data: {credit}", the citation
 * (dated `now`, Pacific), each paragraph of the copyright notice, licence, url. Each is one
 * text, so no line holds a line break; an empty part is left out.
 */
export function attributionLines(meta: HPIMeta, now: Date): string[] {
	const { credit, copyright, license, url } = meta.attribution;
	return [
		m.hpi_profile_credit({ credit }),
		citationText(meta, now),
		...copyright.split("\n"),
		license,
		url
	].filter(filled);
}

export const quote = (text: string) => `"${text.replaceAll('"', '""')}"`;

/**
 * A value as a file writes it: a `percent` field's share (0–1) ×100, so the catalog's "%" beside
 * it is true, rounded to 15 significant digits: that drops the multiplication's float noise
 * (0.555 → 55.5, never 55.50000000000001) and keeps every digit HPI publishes (it publishes up to
 * 15 significant digits: 0.22883487007544 → 22.883487007544). Any other field as published.
 */
export function fileNumber(value: number | null, format: string): number | null {
	if (value === null || format !== "percent") return value;
	return Number((value * 100).toPrecision(15));
}
