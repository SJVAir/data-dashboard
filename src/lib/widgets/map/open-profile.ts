/**
 * "Open as Neighborhood profile" from the Map's HPI tract card (lazy, in the Map's chunk): the
 * Data Portal's starting draft for one tract's profile, and where to open it. As `showIn`, the
 * draft travels in history state (`{ getData: HandOff }`), never in the URL.
 */
import type { AppContext } from "$lib/store/app.svelte";
import { HPI, HPI_PROFILE_TYPE } from "$lib/widgets/hpi-types";
import { navigate } from "../../../router";
import type { HandOff } from "./hand-off";
import { showInTarget } from "./show-in";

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

/**
 * Opens the Data Portal with a profile of tract `code`: the dashboard's new widget when it holds
 * `widgetId` and is editable, else `/data` (with `skip` for a read-only dashboard).
 */
export async function openProfile(app: AppContext, widgetId: string, code: string): Promise<void> {
	const { target, skip } = showInTarget(app, widgetId);
	const getData: HandOff = { ...profileHandOff(code), ...(skip ? { skip } : {}) };
	if (target.path === "/data") await navigate("/data", { state: { getData } });
	else await navigate(target.path, { params: { id: target.id }, state: { getData } });
}
