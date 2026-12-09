import { afterEach, expect, test } from "vitest";
import { pinnedToBottom } from "./pinned";

afterEach(() => {
	document.body.replaceChildren();
});

/** Replaces the page with `html` and returns its one element marked `#t`. */
function target(html: string): HTMLElement {
	document.body.innerHTML = html;
	const found = document.querySelectorAll<HTMLElement>("#t");
	expect(found).toHaveLength(1);
	return found[0];
}

test("a target in a bar marked pinned to the bottom", () => {
	expect(
		pinnedToBottom(
			target(
				'<div data-tour-pinned="bottom" style="position: sticky; bottom: 0"><button id="t">Add</button></div>'
			)
		)
	).toBe(true);
	expect(
		pinnedToBottom(target('<div data-tour-pinned="bottom"><span><b id="t">x</b></span></div>'))
	).toBe(true);
});

test("not a target in a fixed menu, a sticky top bar or a plain page", () => {
	// A menu's fixed wrapper (as bits-ui's): its computed bottom is a length, though only top is set.
	expect(
		pinnedToBottom(
			target('<div style="position: fixed; top: 10px; left: 0"><div id="t">Chart</div></div>')
		)
	).toBe(false);
	expect(
		pinnedToBottom(target('<header style="position: sticky; top: 0"><a id="t">Help</a></header>'))
	).toBe(false);
	expect(
		pinnedToBottom(
			target('<div style="position: sticky; bottom: 0"><button id="t">Unmarked</button></div>')
		)
	).toBe(false);
	expect(pinnedToBottom(target('<main><section id="t">When</section></main>'))).toBe(false);
});
