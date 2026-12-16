import type { HPIMeta } from "@sjvair/sdk";
import { cell, plain, type CsvResult } from "$lib/data/csv";
import { getMetadata } from "$lib/data";
import { hpiMeta, hpiTract } from "$lib/data/hpi-meta";
import { profileTract } from "$lib/data/hpi-tract";
import type { WidgetDataConfig } from "$lib/data/schema";
import type { FileAccess } from "$lib/platform/types";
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

/**
 * HPI's attribution as the leading lines of a file: credit, the citation (dated `now`, Pacific),
 * each paragraph of the copyright notice, licence, url. Each is one text, so no line holds a
 * line break.
 */
export function attributionLines(meta: HPIMeta, now: Date): string[] {
	const { credit, copyright, license, url } = meta.attribution;
	return [
		credit,
		citationText(meta, now),
		...copyright.split("\n").filter((line) => line.trim() !== ""),
		license,
		url
	];
}

/** The label of the meta group a field belongs to; the group's key if it has no label. */
function groupLabel(meta: HPIMeta, id: string): string {
	const group = meta.groups.find((g) => g.entry_type === id || g.entry_types.includes(id));
	return group ? (group.label ?? group.key) : (meta.fields[id]?.group ?? "");
}

const quote = (text: string) => `"${text.replaceAll('"', '""')}"`;

function rowOf(code: string, profile: Profile, row: ProfileRow, group: string): string {
	const num = (n: number | null) => (n === null ? "" : plain(n));
	return [
		code,
		profile.name,
		group,
		row.id,
		row.label,
		num(row.value),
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
		const rows: [ProfileRow | null, string][] = [
			[profile.overall, profile.overall ? groupLabel(meta, profile.overall.id) : ""],
			[
				profile.lifeExpectancy,
				profile.lifeExpectancy ? groupLabel(meta, profile.lifeExpectancy.id) : ""
			]
		];
		for (const area of profile.areas) {
			const label = area.label || area.key;
			rows.push([area.row, label], ...area.indicators.map((r): [ProfileRow, string] => [r, label]));
		}
		const context = profile.context.label;
		for (const r of profile.context.rows) rows.push([r, context ?? groupLabel(meta, r.id)]);
		for (const [row, group] of rows) if (row) lines.push(rowOf(code, profile, row, group));
	}
	return `${lines.join("\r\n")}\r\n`;
}

/**
 * Saves the Neighborhood profile's CSV through the platform. Throws when the widget has no
 * tract (no place, an area, or a place outside every tract) or when the data can't be loaded.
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
	const profile = record
		? profileOf(meta, record, catalog === "unavailable" ? undefined : catalog)
		: null;
	save(
		profileFileName(profile?.name ?? resolved.code),
		profileCsv(meta, profile, resolved.code, new Date()),
		"text/csv"
	);
	return { skipped: [] };
}
