/**
 * Room toasts keep free at the bottom of the window, in pixels: the height of a bar pinned
 * there (Get data's action bar), so a toast never covers its buttons (WCAG 2.4.11). The bar
 * sets it while it's on screen; the toaster adds it to its bottom offset.
 */
export const toastClearance = $state({ bottom: 0 });

/**
 * The tour's offer card while it's on screen (height 0 otherwise). On wide screens it's a card
 * in the corner that sits above a pinned bar (`toastClearance`); on phones (`sheet`) it's a sheet
 * across the bottom, and the pinned bar sticks above it. Toasts stack above both.
 */
export const offerClearance = $state({ height: 0, sheet: false });

/** The CSS length toasts keep free below them, on top of their own distance from the edge. */
export function toastBottomClearance(): string {
	const card = offerClearance.height
		? offerClearance.sheet
			? `${offerClearance.height}px`
			: `${offerClearance.height}px + var(--spacing) * 4`
		: "0px";
	return `${toastClearance.bottom}px + ${card}`;
}
