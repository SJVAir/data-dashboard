import type { HPIMeta } from "@sjvair/sdk";
import { cell, plain, type CsvResult } from "$lib/data/csv";
import { getMetadata } from "$lib/data";
import { hpiMeta, hpiTract } from "$lib/data/hpi-meta";
import { profileTract } from "$lib/data/hpi-tract";
import type { WidgetDataConfig } from "$lib/data/schema";
import type { FileAccess } from "$lib/platform/types";
import { profileFileName } from "$lib/sharing/file-names";
import { attributionLines, fileNumber, quote } from "./csv-shared";
import { profileOf, type Profile, type ProfileRow } from "./profile";

export { attributionLines };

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

/** The label of the meta group a field belongs to; the group's key if it has no label. */
function groupLabel(meta: HPIMeta, id: string): string {
	const group = meta.groups.find((g) => g.entry_type === id || g.entry_types.includes(id));
	return group ? (group.label ?? group.key) : (meta.fields[id]?.group ?? "");
}

function rowOf(code: string, profile: Profile, row: ProfileRow, group: string): string {
	const num = (n: number | null) => (n === null ? "" : plain(n));
	return [
		code,
		profile.name,
		group,
		row.id,
		row.label,
		num(fileNumber(row.value, row.info.format)),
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
