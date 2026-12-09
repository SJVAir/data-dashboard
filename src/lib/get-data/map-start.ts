import type { Dashboard } from "$lib/documents/schema";
import { MAP_TYPE } from "$lib/widgets/map/options";
import { mapStartDataWithTypes } from "$lib/widgets/map/start";
import type { Draft } from "./draft.svelte";
import { setSmokeAndFire } from "./map";

/**
 * A new Map's starting draft in the Data Portal, opened from Add widget on `doc` (the user,
 * 2026-12-08): PM2.5 now at the dashboard's place (the bar's when it shows, else the most
 * common single place, else Fresno County), every monitor type ticked, plus smoke and fire.
 * It's this visit's start, not the last saved draft.
 */
export async function mapStartDraft(doc: Dashboard): Promise<Draft> {
	const data = await mapStartDataWithTypes(doc);
	setSmokeAndFire(data, true);
	return { type: MAP_TYPE, data };
}
