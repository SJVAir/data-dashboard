import HouseHeart from "@lucide/svelte/icons/house-heart";
import { m } from "$lib/paraglide/messages.js";
import { HPI_PROFILE_TYPE } from "../hpi-types";
import type { WidgetType } from "../registry";

/** The Neighborhood profile: one census tract's California Healthy Places Index data. */
export const hpiProfileType: WidgetType = {
	type: HPI_PROFILE_TYPE,
	label: () => m.widget_hpi_profile_title(),
	icon: HouseHeart,
	minSize: { w: 3, h: 6 },
	defaultSize: { w: 4, h: 10 },
	time: "none",
	placePicker: true,
	thresholds: false,
	analyzable: false,
	downloadable: true,
	accepts: { datasets: ["hpi"], maxPlaces: 1 },
	menu: () => [],
	load: () => import("./module")
};
