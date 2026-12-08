/** Where the person is, as far as the tour cares. */
export type RouteKind = "dashboard" | "shared" | "portal" | "other";

/** What the app tells a running tour (the runner turns app signals into these). */
export type TourEvent =
	| { kind: "route"; route: RouteKind }
	| { kind: "add-menu-open" }
	| { kind: "add-menu-closed" }
	// A type was picked from the Add widget menu, and its add (the portal's route, or a direct
	// add's lookup) has finished, whatever came of it.
	| { kind: "add-type-chosen" }
	| { kind: "add-type-done" }
	| { kind: "widget-added"; via: "portal" | "direct"; widgetId: string }
	| { kind: "copy-made" };
