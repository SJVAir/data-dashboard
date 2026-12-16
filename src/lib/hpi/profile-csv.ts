import type { HPIMeta } from "@sjvair/sdk";
import { cell, plain, type CsvResult } from "$lib/data/csv";
import { getMetadata } from "$lib/data";
import { hpiMeta, hpiTract } from "$lib/data/hpi-meta";
import { profileTract } from "$lib/data/hpi-tract";
import type { WidgetDataConfig } from "$lib/data/schema";
import type { FileAccess } from "$lib/platform/types";
import { m } from "$lib/paraglide/messages.js";
import { profileFileName } from "$lib/sharing/file-names";
import { citationText } from "./format";
import { profileOf, type Profile, type ProfileRow } from "./profile";

const COLUMNS = [
	"tract",
	"tract_name",
	"group",
	"entry_type",
	"field",
	"value",
	"unit",
	"percentile"
];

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

/** The label of the meta group a field belongs to; the group's key if it has no label. */
function groupLabel(meta: HPIMeta, id: string): string {
	const group = meta.groups.find((g) => g.entry_type === id || g.entry_types.includes(id));
	return group ? (group.label ?? group.key) : (meta.fields[id]?.group ?? "");
}

const quote = (text: string) => `"${text.replaceAll('"', '""')}"`;

/**
 * A value as the file writes it: a `percent` field's share (0–1) ×100, so the catalog's "%" beside
 * it is true, rounded to 15 significant digits: that drops the multiplication's float noise
 * (0.555 → 55.5, never 55.50000000000001) and keeps every digit HPI publishes (it publishes up to
 * 15 significant digits: 0.22883487007544 → 22.883487007544). Any other field as published.
 */
function fileValue(row: ProfileRow): number | null {
	if (row.value === null || row.info.format !== "percent") return row.value;
	return Number((row.value * 100).toPrecision(15));
}

function rowOf(code: string, profile: Profile, row: ProfileRow, group: string): string {
	const num = (n: number | null) => (n === null ? "" : plain(n));
	return [
		code,
		profile.name,
		group,
		row.id,
		row.label,
		num(fileValue(row)),
		row.units,
		num(row.percentile)
	]
		.map(cell)
		.join(",");
}

/**
 * A tract's profile as CSV (RFC 4180, CRLF): HPI's attribution lines, the not-scored or
 * not-covered note when it applies, a blank line, then one row per field in profile order.
 * `profile` is null for a tract HPI has no row for.
 */
export function profileCsv(
	meta: HPIMeta,
	profile: Profile | null,
	code: string,
	now: Date
): string {
	const lines = attributionLines(meta, now).map(quote);
	if (!profile) lines.push(quote(meta.texts.not_covered));
	else if (!profile.scored) lines.push(quote(meta.texts.not_scored));
	lines.push("", COLUMNS.join(","));
	if (profile) {
		const rows: (ProfileRow | null)[] = [
			profile.overall,
			profile.lifeExpectancy,
			...profile.areas.flatMap((area) => [area.row, ...area.indicators]),
			...profile.context.rows
		];
		for (const row of rows)
			if (row) lines.push(rowOf(code, profile, row, groupLabel(meta, row.id)));
	}
	return `${lines.join("\r\n")}\r\n`;
}

/**
 * Saves the Neighborhood profile's CSV through the platform. Throws when the widget has no
 * tract (no place, an area, or a place outside every tract) or when the data can't be loaded,
 * the dataset catalog included (as the widget fails), so a file never has ids for labels.
 */
export async function downloadProfileCsv(
	config: WidgetDataConfig,
	save: FileAccess["save"]
): Promise<CsvResult> {
	const resolved = await profileTract(config.place);
	if (resolved.kind !== "tract") throw new Error("There is no data to download");
	const [meta, catalog, record] = await Promise.all([
		hpiMeta(),
		getMetadata().catalog(),
		hpiTract(resolved.code)
	]);
	if (catalog === "unavailable") throw new Error("The dataset catalog is unavailable");
	const profile = record ? profileOf(meta, record, catalog) : null;
	save(
		profileFileName(profile?.name ?? resolved.code),
		profileCsv(meta, profile, resolved.code, new Date()),
		"text/csv"
	);
	return { skipped: [] };
}
