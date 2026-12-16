/** HPI widget type ids, in the initial bundle: imports nothing. */

/** The Healthy Places Index dataset's id (the catalog's, and its layers'). */
export const HPI = "hpi";

/** The overall score's field (an HPI entry type). */
export const HPI_SCORE = "hpi-score";
/** Life expectancy's field. */
export const HPI_LIFE_EXPECTANCY = "hpi-life-expectancy";

/** The Neighborhood profile: one census tract's Healthy Places Index data. */
export const HPI_PROFILE_TYPE = "hpi-profile";

/** Whether `type` is one of the HPI widget types. */
export function isHPIType(type: string): boolean {
	return type === HPI_PROFILE_TYPE;
}

/** Whether a widget of `type` shows one tract only, so it can't show an area. */
export function onlyTracts(type: string): boolean {
	return type === HPI_PROFILE_TYPE;
}
