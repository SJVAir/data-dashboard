import { expect, test } from "vitest";
import { toNoteBlocks } from "$lib/notes/markdown";
import { escapeMarkdownText, withNames } from "./markdown-params";

/** The plain text of a one-paragraph render; fails if anything but text came out. */
function plain(markdown: string): string {
	const blocks = toNoteBlocks(markdown);
	expect(blocks).toHaveLength(1);
	const block = blocks[0];
	if (block.kind !== "paragraph") throw new Error("not a paragraph");
	expect(block.children.every((c) => c.kind === "text")).toBe(true);
	return block.children.map((c) => (c.kind === "text" ? c.text : "")).join("");
}

test("escapes emphasis and links", () => {
	expect(plain(escapeMarkdownText("a*b_[c]"))).toBe("a*b_[c]");
});

test("escapes every Markdown-significant character", () => {
	const raw = "\\ ` * _ [ ] < & ~ #";
	expect(plain(escapeMarkdownText(raw))).toBe(raw);
});

test("withNames fills escaped names", () => {
	const out = withNames((p: { a: string; b: string }) => `**${p.a}** and **${p.b}**`, {
		a: () => "Go*",
		b: () => "Help"
	});
	expect(out).toBe("**Go\\*** and **Help**");
});
