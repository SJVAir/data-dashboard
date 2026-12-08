import { m } from "$lib/paraglide/messages.js";
import type { FlowId } from "$lib/tour/engine";
import { withNames } from "./markdown-params";

export type HowToGroup = "data" | "dashboard" | "keep";

export type HowTo = {
	id: string;
	group: HowToGroup;
	question: () => string;
	/** A Markdown numbered list; the button names are escaped (`withNames`). */
	answer: () => string;
	/** The tour that shows it. */
	showMe?: FlowId;
};

export const HOW_TOS: HowTo[] = [
	{
		id: "place",
		group: "data",
		question: () => m.howto_place(),
		answer: () =>
			withNames(m.howto_place_answer, {
				change: m.place_bar_change,
				changeMenu: m.dashboard_change_place,
				useLocation: m.place_picker_use_location
			})
	},
	{
		id: "compare",
		group: "data",
		question: () => m.howto_compare(),
		answer: () =>
			withNames(m.howto_compare_answer, {
				edit: m.widget_edit_data,
				where: m.get_data_where,
				change: m.get_data_places_change,
				save: m.get_data_save
			})
	},
	{
		id: "dates",
		group: "data",
		question: () => m.howto_dates(),
		answer: () =>
			withNames(m.howto_dates_answer, {
				edit: m.widget_edit_data,
				when: m.get_data_when,
				save: m.get_data_save
			})
	},
	{
		id: "csv",
		group: "data",
		question: () => m.howto_csv(),
		answer: () =>
			withNames(m.howto_csv_answer, {
				widgetDownload: m.widget_download_csv,
				portal: m.nav_data,
				portalDownload: m.get_data_download_csv
			})
	},
	{
		id: "add",
		group: "dashboard",
		question: () => m.howto_add(),
		answer: () =>
			withNames(m.howto_add_answer, {
				add: m.add_widget,
				when: m.get_data_when,
				where: m.get_data_where,
				what: m.get_data_what,
				addTo: () => m.get_data_add_to({ name: "…" })
			}),
		showMe: "chapter2"
	},
	{
		id: "change-widget",
		group: "dashboard",
		question: () => m.howto_change_widget(),
		answer: () =>
			withNames(m.howto_change_widget_answer, {
				edit: m.widget_edit_data,
				when: m.get_data_when,
				where: m.get_data_where,
				what: m.get_data_what,
				save: m.get_data_save,
				undo: m.undo
			})
	},
	{
		id: "arrange",
		group: "dashboard",
		question: () => m.howto_arrange(),
		answer: () =>
			withNames(m.howto_arrange_answer, {
				move: m.widget_move,
				size: m.widget_size,
				rename: m.widget_rename
			})
	},
	{
		id: "undo",
		group: "dashboard",
		question: () => m.howto_undo(),
		answer: () =>
			withNames(m.howto_undo_answer, {
				undo: m.undo,
				deleted: m.deleted_heading,
				restore: m.deleted_restore
			})
	},
	{
		id: "duplicate-place",
		group: "dashboard",
		question: () => m.howto_duplicate_place(),
		answer: () =>
			withNames(m.howto_duplicate_place_answer, {
				duplicate: m.dashboard_duplicate_for_another_place
			})
	},
	{
		id: "starter",
		group: "dashboard",
		question: () => m.howto_starter(),
		answer: () => withNames(m.howto_starter_answer, { fromStarter: m.dashboard_new_from_starter })
	},
	{
		id: "share",
		group: "keep",
		question: () => m.howto_share(),
		answer: () =>
			withNames(m.howto_share_answer, {
				share: m.share_action,
				copyLink: m.share_copy,
				createLink: m.share_live_create,
				makeCopy: m.shared_make_copy
			})
	},
	{
		id: "alerts",
		group: "keep",
		question: () => m.howto_alerts(),
		answer: () =>
			withNames(m.howto_alerts_answer, { notifications: m.dashboard_notifications_menu })
	},
	{
		id: "devices",
		group: "keep",
		question: () => m.howto_devices(),
		answer: () => withNames(m.howto_devices_answer, { signIn: m.account_sign_in })
	},
	{
		id: "restore",
		group: "keep",
		question: () => m.howto_restore(),
		answer: () =>
			withNames(m.howto_restore_answer, {
				restore: m.restore_version_action,
				confirm: m.restore_version_confirm,
				undo: m.undo
			})
	}
];

/** Lowercase, accents and Markdown marks removed, so a search matches what is on screen. */
function plain(text: string): string {
	return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[*\\]/g, "").toLowerCase();
}

/** The questions whose text or answer contains every word of `query` (all, when it is empty). */
export function matchHowTos(query: string): HowTo[] {
	const words = plain(query).split(/\s+/).filter(Boolean);
	if (words.length === 0) return HOW_TOS;
	return HOW_TOS.filter((item) => {
		const text = plain(`${item.question()}\n${item.answer()}`);
		return words.every((word) => text.includes(word));
	});
}
