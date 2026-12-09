import { m } from "$lib/paraglide/messages.js";
import { withNames } from "$lib/help/markdown-params";
import type { FlowId, Stop, TourEnv } from "./engine";
import type { RouteKind, TourEvent } from "./events";
import type { TargetId } from "./targets";

/** One stop of a flow, as data. Bodies are Markdown, with button names escaped (`withNames`). */
export type StepDef = {
	id: string;
	route: RouteKind;
	target: TargetId | ((env: TourEnv) => TargetId | null); // null = skip
	title: () => string;
	body: (env: TourEnv) => string;
	waitsFor?: TourEvent["kind"]; // the event that advances it
	buttons?: Stop["buttons"];
};

/** Change place: the bar's button, else the dashboard's ⋯ menu (which offers it), else skipped. */
function placeTarget(env: TourEnv): TargetId | null {
	if (env.exists("place-bar-change")) return "place-bar-change";
	if (env.exists("dashboard-menu")) return "dashboard-menu";
	return null;
}

const widgetMenu = (body: (env: TourEnv) => string, id: string, route: RouteKind): StepDef => ({
	id,
	route,
	target: "widget-menu",
	title: () => m.tour_widget_menu_title(),
	body
});

const help = (id: string, route: RouteKind, buttons: Stop["buttons"]): StepDef => ({
	id,
	route,
	target: "help",
	title: () => m.tour_help_title(),
	body: () => withNames(m.tour_help_body, { help: m.help_menu }),
	buttons
});

/**
 * The Data Portal's own stops (the preview first), shared by chapter 2 and the portal's
 * first-visit flow.
 */
const PORTAL_STOPS: StepDef[] = [
	{
		id: "c2-portal",
		route: "portal",
		target: "portal-heading",
		title: () => m.tour_portal_title(),
		body: () => m.tour_portal_body()
	},
	// The preview comes first, so people meet it before they change anything (the user,
	// 2026-12-08).
	{
		id: "c2-preview",
		route: "portal",
		target: "portal-preview",
		title: () => m.tour_preview_title(),
		body: () => m.tour_preview_body()
	},
	{
		id: "c2-when",
		route: "portal",
		// Always shown, so chapter 2's count doesn't change on reaching the Data Portal. A type
		// without dates (always the latest data) has no When section: the stop says so, on the
		// Where section, which comes first for those types.
		target: (env) => (env.portalHasWhen ? "portal-when" : "portal-where-section"),
		title: () => m.tour_when_title(),
		body: (env) => (env.portalHasWhen ? m.tour_when_body() : m.tour_when_none_body())
	},
	{
		id: "c2-where",
		route: "portal",
		target: "portal-where",
		title: () => m.tour_where_title(),
		body: () => withNames(m.tour_where_body, { change: m.get_data_places_change })
	},
	{
		id: "c2-what",
		route: "portal",
		target: "portal-what",
		title: () => m.tour_what_title(),
		body: () => m.tour_what_body()
	}
];

/** The new widget on the dashboard: a direct add's stop and chapter 2's last. */
const addedWidget = (
	id: string,
	title: () => string,
	body: () => string,
	buttons: Stop["buttons"]
): StepDef => ({ id, route: "dashboard", target: "added-widget", title, body, buttons });

/**
 * The portal flow's last stop: whichever button the action bar shows, and Download CSV if
 * shown.
 */
function finishBody(env: TourEnv): string {
	const add = () => env.portalAddLabel;
	const download = m.get_data_download_csv;
	if (env.portalAction === "save") return saveBody(env);
	return env.portalDownload
		? withNames(m.tour_portal_finish_body_download, { add, download })
		: withNames(m.tour_portal_finish_body, { add });
}

/** Save changes (the Data Portal opened on a widget), and Download CSV if shown. */
function saveBody(env: TourEnv): string {
	return env.portalDownload
		? withNames(m.tour_portal_save_body_download, {
				save: m.get_data_save,
				download: m.get_data_download_csv
			})
		: withNames(m.tour_portal_save_body, { save: m.get_data_save });
}

export const FLOWS: Record<FlowId, StepDef[]> = {
	chapter1: [
		{
			id: "c1-dashboard",
			route: "dashboard",
			target: "dashboard-picker",
			title: () => m.tour_dashboard_title(),
			body: () => withNames(m.tour_dashboard_body, { undo: m.undo })
		},
		{
			id: "c1-place",
			route: "dashboard",
			target: placeTarget,
			title: () => m.tour_place_title(),
			body: (env) =>
				placeTarget(env) === "dashboard-menu"
					? withNames(m.tour_place_menu_body, { changeMenu: m.dashboard_change_place })
					: withNames(m.tour_place_body, { change: m.place_bar_change })
		},
		widgetMenu(
			() =>
				withNames(m.tour_widget_menu_body, {
					edit: m.widget_edit_data,
					move: m.widget_move,
					size: m.widget_size
				}),
			"c1-widget-menu",
			"dashboard"
		),
		{
			id: "c1-undo",
			route: "dashboard",
			target: "undo",
			title: () => m.tour_undo_title(),
			body: (env) =>
				withNames(env.starter ? m.tour_undo_body_starter : m.tour_undo_body, { undo: m.undo })
		},
		help("c1-help", "dashboard", "chapter2-offer")
	],
	chapter2: [
		{
			id: "c2-add",
			route: "dashboard",
			target: "add-widget",
			title: () => m.tour_add_title(),
			body: (env) =>
				withNames(env.starter ? m.tour_add_body_starter : m.tour_add_body, { add: m.add_widget }),
			waitsFor: "add-menu-open"
		},
		{
			id: "c2-pick",
			route: "dashboard",
			target: "add-widget-menu",
			title: () => m.tour_pick_title(),
			body: () => withNames(m.tour_pick_body, { chart: m.widget_chart_title }),
			waitsFor: "route"
		},
		// Reached only when a type that's added straight away (a Note) is picked.
		addedWidget(
			"c2-direct",
			() => m.tour_direct_title(),
			() => m.tour_direct_body(),
			"direct-added"
		),
		...PORTAL_STOPS,
		{
			id: "c2-add-to",
			route: "portal",
			target: (env) => (env.portalAction === "add" ? "portal-add" : null),
			title: () => m.tour_add_to_title(),
			body: (env) =>
				env.portalDownload
					? withNames(m.tour_add_to_body_download, {
							add: () => env.portalAddLabel,
							download: m.get_data_download_csv
						})
					: withNames(m.tour_add_to_body, { add: () => env.portalAddLabel }),
			waitsFor: "widget-added"
		},
		// The Data Portal opened on a widget (resumed there after a direct add): its bar shows
		// Save changes, not Add to, so chapter 2 ends here, as the portal flow does.
		{
			id: "c2-save",
			route: "portal",
			target: (env) => (env.portalAction === "save" ? "portal-save" : null),
			title: () => m.tour_portal_finish_title(),
			body: saveBody,
			buttons: "done"
		},
		addedWidget(
			"c2-new-widget",
			() => m.tour_new_widget_title(),
			() => withNames(m.tour_new_widget_body, { undo: m.undo }),
			"done"
		)
	],
	portal: [
		...PORTAL_STOPS,
		{
			id: "p-finish",
			route: "portal",
			target: (env) => (env.portalAction === "save" ? "portal-save" : "portal-add"),
			title: () => m.tour_portal_finish_title(),
			body: finishBody,
			buttons: "done"
		}
	],
	viewer: [
		{
			id: "v-shared",
			route: "shared",
			target: "shared-heading",
			title: () => m.tour_shared_title(),
			body: () => m.tour_shared_body()
		},
		widgetMenu(() => m.tour_viewer_menu_body(), "v-widget-menu", "shared"),
		{
			id: "v-copy",
			route: "shared",
			target: "make-copy",
			title: () => m.tour_copy_title(),
			body: () => withNames(m.tour_copy_body, { copy: m.shared_make_copy })
		},
		help("v-help", "shared", "done")
	]
};
