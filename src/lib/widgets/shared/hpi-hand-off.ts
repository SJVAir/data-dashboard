/**
 * The HPI hand-offs: "Open as Neighborhood profile" from the Map's tract card, and "Open as Ranked
 * tracts" from a profile or area. Light (no Map or data-layer imports) so any widget can use it
 * without loading the Map's chunk. The draft travels in history state (`{ getData: HandOff }`),
 * never in the URL.
 */
import type { ChosenPlace } from "$lib/data/schema";
import { STARTER_ID } from "$lib/starter/starter";
import type { AppContext } from "$lib/store/app.svelte";
import { HPI, HPI_PROFILE_TYPE, HPI_RANKED_TYPE, HPI_SCORE } from "$lib/widgets/hpi-types";
import { navigate } from "../../../router";
import type { HandOff } from "../map/hand-off";

export type ShowInTarget = { path: "/dashboards/:id/widgets/new"; id: string } | { path: "/data" };

/**
 * Where to open (D2, D11): the current dashboard's new widget when it holds `widgetId` and is
 * editable (the starter as `STARTER_ID`), else `/data`, with `skip` the dashboard's id when it
 * holds the widget but is read-only. No session (a share link) is `/data`.
 */
export function showInTarget(
	app: AppContext,
	widgetId: string
): { target: ShowInTarget; skip?: string } {
	const { session, isStarter } = app.current;
	const holds = !!session?.doc.body.widgets.some((w) => w.id === widgetId);
	if (!session || !holds) return { target: { path: "/data" } };
	if (session.readOnly) return { target: { path: "/data" }, skip: session.doc.id };
	return {
		target: { path: "/dashboards/:id/widgets/new", id: isStarter ? STARTER_ID : session.doc.id }
	};
}

/** The Data Portal's starting draft for a Neighborhood profile of the tract `code`. */
export function profileHandOff(code: string): HandOff {
	return {
		draft: {
			type: HPI_PROFILE_TYPE,
			data: { place: { kind: "region", type: "tract", code }, layers: [{ dataset: HPI }] }
		},
		leftOut: 0
	};
}

/** The Data Portal's starting draft for Ranked tracts of `place`, ranked by the overall score. */
export function rankedHandOff(place: ChosenPlace): HandOff {
	return {
		draft: {
			type: HPI_RANKED_TYPE,
			data: { place, layers: [{ dataset: HPI, entryType: HPI_SCORE }] }
		},
		leftOut: 0
	};
}

async function open(app: AppContext, widgetId: string, handOff: HandOff): Promise<void> {
	const { target, skip } = showInTarget(app, widgetId);
	const getData: HandOff = { ...handOff, ...(skip ? { skip } : {}) };
	if (target.path === "/data") await navigate("/data", { state: { getData } });
	else await navigate(target.path, { params: { id: target.id }, state: { getData } });
}

/**
 * Opens the Data Portal with a profile of tract `code`: the dashboard's new widget when it holds
 * `widgetId` and is editable, else `/data` (with `skip` for a read-only dashboard).
 */
export async function openProfile(app: AppContext, widgetId: string, code: string): Promise<void> {
	await open(app, widgetId, profileHandOff(code));
}

/** Opens the Data Portal with Ranked tracts of `place`, as `openProfile` opens a profile. */
export async function openRanked(
	app: AppContext,
	widgetId: string,
	place: ChosenPlace
): Promise<void> {
	await open(app, widgetId, rankedHandOff(place));
}
