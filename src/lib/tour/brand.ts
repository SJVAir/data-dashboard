/**
 * The tour's own look, shared by the offer card and the stops so neither reads as a widget or an
 * ordinary menu: the brand fill with its foreground, a highlight edge on top, the lifted shadow,
 * no card border.
 */
export const TOUR_SURFACE =
	"bg-primary text-primary-foreground border-0 border-t-4 border-highlight shadow-lifted";

/** A ghost button on the fill (hover shades the fill with the foreground). */
export const TOUR_GHOST =
	"text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground";

/** The forward action on the fill: a light button. */
export const TOUR_LIGHT = "bg-primary-foreground text-primary hover:bg-primary-foreground/90";
