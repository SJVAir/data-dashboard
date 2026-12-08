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
	const english = HOW_TOS.map((item) => item.answer()).join("\n");
	expect(english).toContain("Under When,");
	for (const id of ["place", "compare", "dates", "add", "change-widget"]) {
		const text = HOW_TOS.find((item) => item.id === id)!.answer();
		expect(text, id).not.toMatch(/\{(when|where|what|useLocation)\}/);
	}
});
