import type { HPIFieldInfo, HPIMeta, HPITract, Scale } from "@sjvair/sdk";
import type { CatalogEntry } from "$lib/data/metadata";
import { hpiScale } from "$lib/data/hpi-meta";
import { HPI, HPI_LIFE_EXPECTANCY, HPI_SCORE } from "$lib/widgets/hpi-types";

const finite = (value: unknown): number | null =>
	typeof value === "number" && Number.isFinite(value) ? value : null;

/** A tract's value for a field and its percentile (0–1); anything not a finite number is null. */
export function fieldValue(
	tract: HPITract,
	info: HPIFieldInfo
): { value: number | null; percentile: number | null } {
	const record = tract as unknown as Record<string, unknown>;
	const read = (key: string) => (Object.hasOwn(record, key) ? finite(record[key]) : null);
	return {
		value: read(info.column),
		percentile: info.percentile ? read(info.column + "_p") : null
	};
}

export type ProfileRow = {
	id: string;
	label: string;
	units: string;
	info: HPIFieldInfo;
	value: number | null;
	percentile: number | null;
	scale: Scale | null;
};

export type Profile = {
	name: string;
	code: string;
	/** Whether HPI scores the tract. */
	scored: boolean;
	quartile: 1 | 2 | 3 | 4 | null;
	overall: ProfileRow | null;
	lifeExpectancy: ProfileRow | null;
	areas: { key: string; label: string; row: ProfileRow; indicators: ProfileRow[] }[];
	context: { label: string | null; rows: ProfileRow[] };
};

/** An HPI entry type's catalog label and units; the id and "" when the catalog lacks it. */
export function typeText(
	catalog: CatalogEntry[] | undefined,
	id: string
): { label: string; units: string } {
	const type = catalog?.find((entry) => entry.id === HPI)?.entryTypes?.find((t) => t.id === id);
	return { label: type?.label ?? id, units: type?.units ?? "" };
}

/** One tract's Healthy Places Index record arranged by the meta's groups, for the profile. */
export function profileOf(
	meta: HPIMeta,
	tract: HPITract,
	catalog: CatalogEntry[] | undefined
): Profile {
	const rowOf = (id: string): ProfileRow | null => {
		if (!Object.hasOwn(meta.fields, id)) return null;
		const info = meta.fields[id];
		return {
			id,
			...typeText(catalog, id),
			info,
			...fieldValue(tract, info),
			scale: hpiScale(meta, id)
		};
	};
	const rowsOf = (ids: string[]) => ids.flatMap((id) => rowOf(id) ?? []);
	const areas: Profile["areas"] = [];
	for (const group of meta.groups) {
		const row = group.entry_type ? rowOf(group.entry_type) : null;
		if (row) {
			areas.push({
				key: group.key,
				label: group.label,
				row,
				indicators: rowsOf(group.entry_types)
			});
		}
	}
	const contextGroup = meta.groups.find((group) =>
		group.entry_types.some(
			(id) => Object.hasOwn(meta.fields, id) && meta.fields[id].role === "context"
		)
	);
	return {
		name: tract.name,
		code: tract.tract,
		scored: tract.hpi_quartile !== null,
		quartile: tract.hpi_quartile,
		overall: rowOf(HPI_SCORE),
		lifeExpectancy: rowOf(HPI_LIFE_EXPECTANCY),
		areas,
		context: {
			label: contextGroup?.label ?? null,
			rows: contextGroup
				? rowsOf(contextGroup.entry_types).filter((row) => row.info.role === "context")
				: []
		}
	};
}
