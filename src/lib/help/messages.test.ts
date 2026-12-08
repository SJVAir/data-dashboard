import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const english = JSON.parse(readFileSync("messages/en.json", "utf8")) as Record<string, unknown>;

/** Messages used as button labels in the tour and Help text. */
const BUTTON_KEYS = [
	"place_bar_change",
	"dashboard_change_place",
	"help_menu",
	"tour_take",
	"add_widget",
	"undo",
	"widget_edit_data",
	"widget_move",
	"widget_size",
	"widget_rename",
	"widget_download_csv",
	"get_data_download_csv",
	"get_data_save",
	"get_data_places_change",
	"shared_make_copy",
	"share_action",
	"restore_version_action",
	"dashboard_notifications_menu",
	"dashboard_new_from_starter",
	"dashboard_duplicate_for_another_place",
	"account_sign_in",
	"widget_chart_title",
	"get_data_when",
	"get_data_where",
	"get_data_what",
	"place_picker_use_location"
];

/** Whether the text wraps the name in any Markdown emphasis (`*X*`, `**X**`, `_X_`, `__X__`). */
function emphasizes(value: string, name: string): boolean {
	const bare = name.replace(/…$/, "");
	for (const label of new Set([name, bare])) {
		for (const mark of ["**", "__", "*", "_"]) {
			if (value.includes(`${mark}${label}${mark}`)) return true;
		}
	}
	return false;
}

test("the emphasis matcher flags every form and ignores plain text", () => {
	expect(emphasizes("Press *Undo*.", "Undo")).toBe(true);
	expect(emphasizes("Press **Undo**.", "Undo")).toBe(true);
	expect(emphasizes("Press _Undo_.", "Undo")).toBe(true);
	expect(emphasizes("Press __Undo__.", "Undo")).toBe(true);
	expect(emphasizes("Press **Change place**.", "Change place…")).toBe(true);
	expect(emphasizes("Press {undo}.", "Undo")).toBe(false);
	expect(emphasizes("Undo is **{undo}**.", "Undo")).toBe(false);
});

test("every tour and help message names buttons only through parameters", () => {
	const names = BUTTON_KEYS.map((key) => {
		const value = english[key];
		expect(typeof value, key).toBe("string");
		return value as string;
	});
	const keys = Object.keys(english).filter(
		(key) => key.startsWith("tour_") || key.startsWith("howto_") || key === "starter_note_welcome"
	);
	expect(keys).toContain("starter_note_welcome");
	for (const key of keys) {
		const value = english[key];
		if (typeof value !== "string") continue;
		for (const name of names) {
			expect(emphasizes(value, name), `${key} hardcodes emphasized ${name}`).toBe(false);
		}
	}
});
