/** Where the person is, as far as the tour cares. */
export type RouteKind = "dashboard" | "shared" | "portal" | "other";

/** What the app tells a running tour (the runner turns app signals into these). */
export type TourEvent =
	| { kind: "route"; route: RouteKind }
	| { kind: "add-menu-open" }
	| { kind: "add-menu-closed" }
	| { kind: "widget-added"; via: "portal" | "direct"; widgetId: string }
	| { kind: "copy-made" };
