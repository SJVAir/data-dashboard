import ListOrdered from "@lucide/svelte/icons/list-ordered";
import { m } from "$lib/paraglide/messages.js";
import { HPI_RANKED_TYPE } from "../hpi-types";
import type { WidgetType } from "../registry";

/** Ranked tracts: census tracts ranked by California Healthy Places Index fields. */
export const hpiRankedType: WidgetType = {
	type: HPI_RANKED_TYPE,
	label: () => m.widget_hpi_ranked_title(),
	optionsLabel: () => m.get_data_options_hpi_ranked(),
	icon: ListOrdered,
	minSize: { w: 4, h: 6 },
	defaultSize: { w: 8, h: 8 },
	time: "none",
	placePicker: true,
	thresholds: false,
	analyzable: false,
	downloadable: true,
	accepts: { datasets: ["hpi"] },
	menu: () => [],
	load: () => import("./module")
};
