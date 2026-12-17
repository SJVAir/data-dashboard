import { HPI_SCORE } from "./options";

/**
 * An HPI field as a field picker names it (the Map toolbar's select, the Data Portal's "Shade
 * tracts by"): its catalog label, under its group's label. `indent` marks a policy area's
 * indicator, listed under the area's own field.
 */
export type HPIChoice = {
	id: string;
	label: string;
	group?: string;
	unit?: string;
	indent?: true;
};

/** What the choices read from a meta group (the HPI meta's `groups`). */
export type HPIChoiceGroup = {
	label: string;
	/** A policy area's own field; absent on other groups. */
	entry_type?: string;
	entry_types: readonly string[];
};

/**
 * The HPI field choices after None: each meta group's fields in the server's order, labelled by
 * the catalog, under the group's label; a policy area's own field first, then its indicators
 * (indented). The overall score is added first, ungrouped, only when no group lists it. A field
 * the catalog doesn't list is left out, and one named twice appears once.
 */
export function hpiChoicesOf(
	meta: { groups: readonly HPIChoiceGroup[] } | null,
	listed: readonly { id: string; label: string; units: string }[]
): HPIChoice[] {
	if (!meta) return [];
	const choices: HPIChoice[] = [];
	const add = (id: string, group?: string, indent?: boolean) => {
		const info = listed.find((t) => t.id === id);
		if (!info || choices.some((c) => c.id === id)) return;
		choices.push({
			id,
			label: info.label,
			...(group && { group }),
			...(info.units && { unit: info.units }),
			...(indent && { indent: true as const })
		});
	};
	for (const group of meta.groups) {
		if (group.entry_type) add(group.entry_type, group.label);
		for (const id of group.entry_types) add(id, group.label, !!group.entry_type);
	}
	if (!choices.some((c) => c.id === HPI_SCORE)) {
		const before = choices.length;
		add(HPI_SCORE);
		if (choices.length > before) choices.unshift(choices.pop()!);
	}
	return choices;
}
