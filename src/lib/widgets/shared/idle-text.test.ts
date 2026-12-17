import { describe, expect, it } from "vitest";
import { idleText } from "./idle-text";

describe("idleText", () => {
	it("points a dashboard at the Data Portal, which Open in Data Portal opens", () => {
		expect(idleText("add-layers", false)).toBe("Choose what to show in the Data Portal.");
	});
	it("points the Data Portal's preview at its What section", () => {
		expect(idleText("add-layers", true)).toBe("Choose what to show under What.");
	});
	it("keeps the general text otherwise", () => {
		expect(idleText(undefined, true)).toBeUndefined();
		expect(idleText("add-where-or-monitors", false)).toBe(
			"Add a place, or choose which monitors to show."
		);
	});
});
