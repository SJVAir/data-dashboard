import type { MessageKey, MessageParams, MessageProvider } from "@sjvair/map-sdk/data";
import { m } from "$lib/paraglide/messages.js";

type Message = (params?: MessageParams) => string;

/** A Paraglide message taking map-sdk's params (map-sdk names them; Paraglide types them). */
function fill(message: (inputs: never) => string): Message {
	return (params) => message((params ?? {}) as never);
}

const plurals = new Intl.PluralRules("en");

/** A plural base key: map-sdk passes `count`, and the catalog holds `_one` and `_other`. */
function plural(one: (inputs: never) => string, other: (inputs: never) => string): Message {
	return (params) => {
		const count = typeof params?.count === "number" ? params.count : NaN;
		return fill(plurals.select(count) === "one" ? one : other)(params);
	};
}

/**
 * Every map-sdk message key, as a Paraglide message (an explicit table, not `import * as m`, so
 * only the map chunk pulls these messages in). A test checks it against map-sdk's catalog.
 */
export const MAP_MESSAGES: Record<MessageKey, Message> = {
	mapsdk_list_button: fill(m.mapsdk_list_button),
	mapsdk_list_button_label: fill(m.mapsdk_list_button_label),
	mapsdk_list_label: fill(m.mapsdk_list_label),
	mapsdk_list_sort_name: fill(m.mapsdk_list_sort_name),
	mapsdk_list_sort_value: fill(m.mapsdk_list_sort_value),
	mapsdk_list_row: fill(m.mapsdk_list_row),
	mapsdk_list_row_no_units: fill(m.mapsdk_list_row_no_units),
	mapsdk_list_row_no_value: fill(m.mapsdk_list_row_no_value),
	mapsdk_list_row_level: fill(m.mapsdk_list_row_level),
	mapsdk_list_row_detail: fill(m.mapsdk_list_row_detail),
	mapsdk_list_row_level_detail: fill(m.mapsdk_list_row_level_detail),
	mapsdk_list_empty: fill(m.mapsdk_list_empty),
	mapsdk_selected_count_one: fill(m.mapsdk_selected_count_one),
	mapsdk_selected_count: plural(m.mapsdk_selected_count_one, m.mapsdk_selected_count_other),
	mapsdk_selected_count_other: fill(m.mapsdk_selected_count_other),
	mapsdk_selection_clear: fill(m.mapsdk_selection_clear),
	mapsdk_selection_clear_layer: fill(m.mapsdk_selection_clear_layer),
	mapsdk_selected_in_layer: fill(m.mapsdk_selected_in_layer),
	mapsdk_selection_cleared: fill(m.mapsdk_selection_cleared),
	mapsdk_summary_one: fill(m.mapsdk_summary_one),
	mapsdk_summary: plural(m.mapsdk_summary_one, m.mapsdk_summary_other),
	mapsdk_summary_other: fill(m.mapsdk_summary_other),
	mapsdk_summary_level: fill(m.mapsdk_summary_level),
	mapsdk_summary_with_levels: fill(m.mapsdk_summary_with_levels),
	mapsdk_no_level: fill(m.mapsdk_no_level),
	mapsdk_zoom_in: fill(m.mapsdk_zoom_in),
	mapsdk_zoom_out: fill(m.mapsdk_zoom_out),
	mapsdk_map_label: fill(m.mapsdk_map_label),
	mapsdk_unavailable: fill(m.mapsdk_unavailable),
	mapsdk_unavailable_line: fill(m.mapsdk_unavailable_line),
	mapsdk_loading: fill(m.mapsdk_loading),
	mapsdk_error_retry: fill(m.mapsdk_error_retry),
	mapsdk_legend_label: fill(m.mapsdk_legend_label),
	mapsdk_legend_threshold: fill(m.mapsdk_legend_threshold),
	mapsdk_legend_no_figure: fill(m.mapsdk_legend_no_figure),
	mapsdk_reading_pause: fill(m.mapsdk_reading_pause),
	mapsdk_controls_label: fill(m.mapsdk_controls_label),
	mapsdk_selection_label: fill(m.mapsdk_selection_label),
	mapsdk_no_reading: fill(m.mapsdk_no_reading),
	mapsdk_time_with_zone: fill(m.mapsdk_time_with_zone),
	mapsdk_monitor_cluster_average: fill(m.mapsdk_monitor_cluster_average),
	mapsdk_monitor_cluster_title: fill(m.mapsdk_monitor_cluster_title),
	mapsdk_monitor_cluster_title_sjvair: fill(m.mapsdk_monitor_cluster_title_sjvair),
	mapsdk_monitor_cluster_count_one: fill(m.mapsdk_monitor_cluster_count_one),
	mapsdk_monitor_cluster_count: plural(
		m.mapsdk_monitor_cluster_count_one,
		m.mapsdk_monitor_cluster_count_other
	),
	mapsdk_monitor_cluster_count_other: fill(m.mapsdk_monitor_cluster_count_other),
	mapsdk_monitor_cluster_count_area_one: fill(m.mapsdk_monitor_cluster_count_area_one),
	mapsdk_monitor_cluster_count_area: plural(
		m.mapsdk_monitor_cluster_count_area_one,
		m.mapsdk_monitor_cluster_count_area_other
	),
	mapsdk_monitor_cluster_count_area_other: fill(m.mapsdk_monitor_cluster_count_area_other),
	mapsdk_monitor_cluster_max: fill(m.mapsdk_monitor_cluster_max),
	mapsdk_monitor_cluster_min: fill(m.mapsdk_monitor_cluster_min),
	mapsdk_monitor_interval_avg: fill(m.mapsdk_monitor_interval_avg),
	mapsdk_monitor_updated: fill(m.mapsdk_monitor_updated),
	mapsdk_hms_smoke_name: fill(m.mapsdk_hms_smoke_name),
	mapsdk_hms_fire_detection: fill(m.mapsdk_hms_fire_detection),
	mapsdk_hms_fire_box_header: fill(m.mapsdk_hms_fire_box_header),
	mapsdk_hms_fire_box_header_no_units: fill(m.mapsdk_hms_fire_box_header_no_units),
	mapsdk_hms_fire_average: fill(m.mapsdk_hms_fire_average),
	mapsdk_level_with_units: fill(m.mapsdk_level_with_units),
	mapsdk_hms_fire_detections_one: fill(m.mapsdk_hms_fire_detections_one),
	mapsdk_hms_fire_detections: plural(
		m.mapsdk_hms_fire_detections_one,
		m.mapsdk_hms_fire_detections_other
	),
	mapsdk_hms_fire_detections_other: fill(m.mapsdk_hms_fire_detections_other),
	mapsdk_collocation_reference: fill(m.mapsdk_collocation_reference),
	mapsdk_collocation_colocated: fill(m.mapsdk_collocation_colocated),
	mapsdk_collocation_interval_avg: fill(m.mapsdk_collocation_interval_avg),
	mapsdk_collocation_updated: fill(m.mapsdk_collocation_updated),
	mapsdk_card_close: fill(m.mapsdk_card_close),
	mapsdk_location_type_unknown: fill(m.mapsdk_location_type_unknown),
	mapsdk_school_address: fill(m.mapsdk_school_address),
	mapsdk_school_district: fill(m.mapsdk_school_district),
	mapsdk_school_grades: fill(m.mapsdk_school_grades),
	mapsdk_schools_cluster_line: fill(m.mapsdk_schools_cluster_line),
	mapsdk_schools_legend_school: fill(m.mapsdk_schools_legend_school),
	mapsdk_options_toolbar_label: fill(m.mapsdk_options_toolbar_label),
	mapsdk_options_open: fill(m.mapsdk_options_open),
	mapsdk_options_close: fill(m.mapsdk_options_close),
	mapsdk_options_title: fill(m.mapsdk_options_title),
	mapsdk_options_monitors: fill(m.mapsdk_options_monitors),
	mapsdk_options_layers: fill(m.mapsdk_options_layers),
	mapsdk_options_overlays: fill(m.mapsdk_options_overlays),
	mapsdk_options_settings: fill(m.mapsdk_options_settings),
	mapsdk_options_inactive: fill(m.mapsdk_options_inactive),
	mapsdk_options_inside: fill(m.mapsdk_options_inside),
	mapsdk_options_collocation_sites: fill(m.mapsdk_options_collocation_sites),
	mapsdk_options_fire_smoke: fill(m.mapsdk_options_fire_smoke),
	mapsdk_options_schools: fill(m.mapsdk_options_schools),
	mapsdk_options_marker_clusters: fill(m.mapsdk_options_marker_clusters),
	mapsdk_options_basemap: fill(m.mapsdk_options_basemap),
	mapsdk_options_theme: fill(m.mapsdk_options_theme),
	mapsdk_options_reset: fill(m.mapsdk_options_reset),
	mapsdk_options_none: fill(m.mapsdk_options_none),
	mapsdk_weather_value: fill(m.mapsdk_weather_value),
	mapsdk_weather_since_midnight: fill(m.mapsdk_weather_since_midnight),
	mapsdk_weather_no_recent_reading: fill(m.mapsdk_weather_no_recent_reading),
	mapsdk_weather_wind_from_n: fill(m.mapsdk_weather_wind_from_n),
	mapsdk_weather_wind_from_ne: fill(m.mapsdk_weather_wind_from_ne),
	mapsdk_weather_wind_from_e: fill(m.mapsdk_weather_wind_from_e),
	mapsdk_weather_wind_from_se: fill(m.mapsdk_weather_wind_from_se),
	mapsdk_weather_wind_from_s: fill(m.mapsdk_weather_wind_from_s),
	mapsdk_weather_wind_from_sw: fill(m.mapsdk_weather_wind_from_sw),
	mapsdk_weather_wind_from_w: fill(m.mapsdk_weather_wind_from_w),
	mapsdk_weather_wind_from_nw: fill(m.mapsdk_weather_wind_from_nw),
	mapsdk_weather_unavailable: fill(m.mapsdk_weather_unavailable),
	mapsdk_weather_legend_wind_note: fill(m.mapsdk_weather_legend_wind_note),
	mapsdk_weather_marker_temperature: fill(m.mapsdk_weather_marker_temperature),
	mapsdk_weather_marker_dewpoint: fill(m.mapsdk_weather_marker_dewpoint),
	mapsdk_weather_marker_humidity: fill(m.mapsdk_weather_marker_humidity),
	mapsdk_weather_marker_precipitation: fill(m.mapsdk_weather_marker_precipitation),
	mapsdk_options_weather_stations: fill(m.mapsdk_options_weather_stations),
	mapsdk_weather_reading_temperature: fill(m.mapsdk_weather_reading_temperature),
	mapsdk_weather_reading_humidity: fill(m.mapsdk_weather_reading_humidity),
	mapsdk_weather_reading_dewpoint: fill(m.mapsdk_weather_reading_dewpoint),
	mapsdk_weather_reading_wind: fill(m.mapsdk_weather_reading_wind),
	mapsdk_weather_reading_precipitation: fill(m.mapsdk_weather_reading_precipitation),
	mapsdk_spray_notices_row: fill(m.mapsdk_spray_notices_row),
	mapsdk_options_group_toggle: fill(m.mapsdk_options_group_toggle),
	mapsdk_options_clusters_monitors: fill(m.mapsdk_options_clusters_monitors),
	mapsdk_options_clusters_spray_notices: fill(m.mapsdk_options_clusters_spray_notices),
	mapsdk_spray_notice_count_one: fill(m.mapsdk_spray_notice_count_one),
	mapsdk_spray_notice_count: plural(
		m.mapsdk_spray_notice_count_one,
		m.mapsdk_spray_notice_count_other
	),
	mapsdk_spray_notice_count_other: fill(m.mapsdk_spray_notice_count_other),
	mapsdk_spray_section_count_one: fill(m.mapsdk_spray_section_count_one),
	mapsdk_spray_section_count: plural(
		m.mapsdk_spray_section_count_one,
		m.mapsdk_spray_section_count_other
	),
	mapsdk_spray_section_count_other: fill(m.mapsdk_spray_section_count_other),
	mapsdk_spray_cluster: fill(m.mapsdk_spray_cluster),
	mapsdk_spray_name: fill(m.mapsdk_spray_name),
	mapsdk_spray_name_section: fill(m.mapsdk_spray_name_section),
	mapsdk_spray_name_county: fill(m.mapsdk_spray_name_county),
	mapsdk_spray_section: fill(m.mapsdk_spray_section),
	mapsdk_spray_no_section: fill(m.mapsdk_spray_no_section),
	mapsdk_spray_no_county: fill(m.mapsdk_spray_no_county),
	mapsdk_spray_open: fill(m.mapsdk_spray_open),
	mapsdk_spray_upcoming: fill(m.mapsdk_spray_upcoming),
	mapsdk_spray_scheduled: fill(m.mapsdk_spray_scheduled),
	mapsdk_spray_through: fill(m.mapsdk_spray_through),
	mapsdk_spray_method: fill(m.mapsdk_spray_method),
	mapsdk_spray_treated: fill(m.mapsdk_spray_treated),
	mapsdk_spray_amount: fill(m.mapsdk_spray_amount),
	mapsdk_spray_not_given: fill(m.mapsdk_spray_not_given),
	mapsdk_spray_products_one: fill(m.mapsdk_spray_products_one),
	mapsdk_spray_products: plural(m.mapsdk_spray_products_one, m.mapsdk_spray_products_other),
	mapsdk_spray_products_other: fill(m.mapsdk_spray_products_other),
	mapsdk_spray_chemicals_one: fill(m.mapsdk_spray_chemicals_one),
	mapsdk_spray_chemicals: plural(m.mapsdk_spray_chemicals_one, m.mapsdk_spray_chemicals_other),
	mapsdk_spray_chemicals_other: fill(m.mapsdk_spray_chemicals_other),
	mapsdk_spray_of_concern: fill(m.mapsdk_spray_of_concern),
	mapsdk_spray_none_listed: fill(m.mapsdk_spray_none_listed),
	mapsdk_spray_row_detail: fill(m.mapsdk_spray_row_detail),
	mapsdk_spray_row_chemicals: fill(m.mapsdk_spray_row_chemicals),
	mapsdk_spray_summary: fill(m.mapsdk_spray_summary),
	mapsdk_spray_summary_no_chemicals: fill(m.mapsdk_spray_summary_no_chemicals),
	mapsdk_spray_summary_method: fill(m.mapsdk_spray_summary_method),
	mapsdk_spray_date_range: fill(m.mapsdk_spray_date_range),
	mapsdk_spray_list_separator: fill(m.mapsdk_spray_list_separator),
	mapsdk_spray_source: fill(m.mapsdk_spray_source),
	mapsdk_spray_unavailable: fill(m.mapsdk_spray_unavailable),
	mapsdk_spray_none_now: fill(m.mapsdk_spray_none_now),
	mapsdk_spray_legend_units: fill(m.mapsdk_spray_legend_units)
};

/** map-sdk's `messages` provider over the dashboard's Paraglide catalog. */
export const mapMessages: MessageProvider = (key, params) =>
	Object.hasOwn(MAP_MESSAGES, key) ? MAP_MESSAGES[key](params) : key;
