import { describe, expect, test } from "vitest";
import { plainText } from "./plain-text";

describe("plainText", () => {
	test("drops Markdown emphasis and joins blocks with a space", () => {
		expect(plainText("Press **Add widget**.\n\nThen *pick* one.")).toBe(
			"Press Add widget. Then pick one."
		);
	});

	test("keeps escaped characters and list items", () => {
		expect(plainText("Use \\*this\\*:\n\n- one\n- two")).toBe("Use *this*: one two");
	});
});
