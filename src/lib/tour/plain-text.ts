import { toNoteBlocks, type NoteInline } from "$lib/notes/markdown";

function inlineText(nodes: NoteInline[]): string {
	return nodes
		.map((node) => {
			if (node.kind === "text") return node.text;
			if (node.kind === "break") return " ";
			return inlineText(node.children);
		})
		.join("");
}

/** A stop's Markdown as plain text for a live region: blocks and list items joined by a space. */
export function plainText(markdown: string): string {
	return toNoteBlocks(markdown)
		.flatMap((block) =>
			block.kind === "list" ? block.items.map(inlineText) : [inlineText(block.children)]
		)
		.join(" ");
}
