/**
 * Whether the element is in a bar marked `data-tour-pinned="bottom"`: pinned to the bottom of the
 * screen (the Data Portal's action bar). On a phone, a stop's target inside one sits under the
 * stop's sheet wherever the page is scrolled, except at its end (above the sheet's spacer), so
 * the page scrolls to its end for it. Marked explicitly: a computed-style check misreads fixed
 * menus and popovers (their computed `bottom` is a length even when only `top` is set).
 */
export function pinnedToBottom(el: Element): boolean {
	return el.closest('[data-tour-pinned="bottom"]') !== null;
}
