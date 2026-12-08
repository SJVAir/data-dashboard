import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { toNoteBlocks } from "$lib/notes/markdown";
import { HOW_TOS, matchHowTos } from "./howto";

test("has the 14 in order", () => {
	expect(HOW_TOS.map((item) => item.id)).toEqual([
		"place",
		"compare",
		"dates",
		"csv",
		"add",
		"change-widget",
		"arrange",
		"undo",
		"duplicate-place",
		"starter",
		"share",
		"alerts",
		"devices",
		"restore"
	]);
	expect(HOW_TOS.find((item) => item.id === "add")?.showMe).toBe("chapter2");
});

test("search matches question and answer text", () => {
	expect(matchHowTos("spreadsheet").map((item) => item.id)).toEqual(["csv"]);
	// Only in an answer ("Recently deleted").
	expect(matchHowTos("recently deleted").map((item) => item.id)).toContain("undo");
	expect(matchHowTos("")).toHaveLength(14);
	expect(matchHowTos("zzzz")).toEqual([]);
});

test("search ignores case and accents", () => {
	expect(matchHowTos("SPREADSHEET")).toEqual(matchHowTos("spreadsheet"));
	expect(matchHowTos("spréadsheét").map((item) => item.id)).toEqual(["csv"]);
});

test("every answer renders through toNoteBlocks as one numbered list", () => {
	for (const item of HOW_TOS) {
		const blocks = toNoteBlocks(item.answer());
		expect(blocks[0]?.kind, item.id).toBe("list");
		expect(blocks[0]?.kind === "list" && blocks[0].ordered, item.id).toBe(true);
		expect(
			blocks.filter((block) => block.kind === "list"),
			item.id
		).toHaveLength(1);
		for (const block of blocks.slice(1)) expect(block.kind, item.id).toBe("paragraph");
	}
});

test("answers name the section headings and the location button only through parameters", () => {
	// The message sources, not rendered English: Paraglide always fills a parameter, so only the
	// source shows a name typed in as text (which a translation would leave in English).
	const english = JSON.parse(readFileSync("messages/en.json", "utf8")) as Record<string, string>;
	const expected: Record<string, string[]> = {
		place: ["useLocation"],
		compare: ["where"],
		dates: ["when"],
		add: ["when", "where", "what"],
		change_widget: ["when", "where", "what"]
	};
	for (const [id, params] of Object.entries(expected)) {
		const source = english[`howto_${id}_answer`];
		for (const param of params) expect(source, id).toContain(`{${param}}`);
		// Outside the parameters, no section name or location button typed in.
		const text = source.replace(/\{[^}]*\}/g, "");
		expect(text, id).not.toMatch(/\b(When|Where|What)\b|Use my location/);
	}
});
