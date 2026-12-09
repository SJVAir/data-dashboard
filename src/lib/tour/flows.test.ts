import { describe, expect, test } from "vitest";
import { createTour, type FlowId, type Stop, type TourEnv } from "./engine";
import type { RouteKind } from "./events";
import type { TargetId } from "./targets";

const DASHBOARD: TargetId[] = [
	"dashboard-picker",
	"place-bar-change",
	"dashboard-menu",
	"widget-menu",
	"undo",
	"help"
];
const PORTAL: TargetId[] = [
	"portal-heading",
	"portal-when",
	"portal-where",
	"portal-what",
	"portal-preview",
	"portal-add",
	"portal-save",
	"portal-download"
];

function env(
	route: RouteKind,
	present: TargetId[],
	extra: Partial<Omit<TourEnv, "exists">> = {}
): TourEnv {
	return {
		route,
		starter: false,
		portalAction: "add",
		portalDownload: true,
		portalHasWhen: true,
		portalAddLabel: "Add to My dashboard",
		...extra,
		exists: (target) => present.includes(target)
	};
}

/** Every stop of a flow without waiting stops, pressing Next until it ends. */
function walk(flow: FlowId, e: TourEnv): Stop[] {
	const tour = createTour(flow);
	const stops: Stop[] = [];
	for (let stop = tour.stop(e); stop; stop = tour.stop(e)) {
		stops.push(stop);
		tour.next(e);
	}
	expect(tour.status()).toBe("ended");
	return stops;
}

describe("the flows", () => {
	test("chapter 1 on the starter has 5 stops", () => {
		const stops = walk("chapter1", env("dashboard", DASHBOARD, { starter: true }));
		expect(stops.map((s) => [s.id, s.target, s.step, s.total])).toEqual([
			["c1-dashboard", "dashboard-picker", 1, 5],
			["c1-place", "place-bar-change", 2, 5],
			["c1-widget-menu", "widget-menu", 3, 5],
			["c1-undo", "undo", 4, 5],
			["c1-help", "help", 5, 5]
		]);
		expect(stops[0].title).toBe("Your dashboard");
		expect(stops[0].body).toContain("**Undo** takes back any change");
		expect(stops[1].body).toBe(
			"Press **Change place** to pick your school, city or ZIP Code. Every widget showing this " +
				"place follows."
		);
		expect(stops[2].body).toContain("**Open in Data Portal**");
		expect(stops[3].body).toContain("saves this dashboard as your own copy");
		expect(stops[4].buttons).toBe("chapter2-offer");
		expect(stops.slice(0, 4).every((s) => s.buttons === "nav" && !s.waits)).toBe(true);
		// Off the starter, the undo stop says there's no Save button instead.
		const own = walk("chapter1", env("dashboard", DASHBOARD));
		expect(own[3].body).toContain("there's no Save button");
	});

	test("chapter 1 retargets Change place to the dashboard menu when the bar is closed", () => {
		const closed = DASHBOARD.filter((t) => t !== "place-bar-change");
		const stops = walk("chapter1", env("dashboard", closed));
		expect(stops[1]).toMatchObject({ id: "c1-place", target: "dashboard-menu", total: 5 });
		expect(stops[1].body).toMatch(/^\*\*Change place…\*\* is in this menu\./);
	});

	test("chapter 1 skips Change place with no bar and no menu entry", () => {
		const none = DASHBOARD.filter((t) => t !== "place-bar-change" && t !== "dashboard-menu");
		const stops = walk("chapter1", env("dashboard", none));
		expect(stops.map((s) => s.id)).toEqual([
			"c1-dashboard",
			"c1-widget-menu",
			"c1-undo",
			"c1-help"
		]);
		expect(stops.map((s) => s.total)).toEqual([4, 4, 4, 4]);
	});

	test("the portal flow ends on Save when opened on a widget", () => {
		const add = walk("portal", env("portal", PORTAL));
		expect(add.map((s) => s.id)).toEqual([
			"c2-portal",
			"c2-preview",
			"c2-when",
			"c2-where",
			"c2-what",
			"p-finish"
		]);
		expect(add[5]).toMatchObject({ target: "portal-add", buttons: "done", waits: false });
		expect(add[5].body).toContain("press **Add to My dashboard**");
		const save = walk("portal", env("portal", PORTAL, { portalAction: "save" }));
		expect(save[5]).toMatchObject({ id: "p-finish", target: "portal-save", buttons: "done" });
		expect(save[5].body).toContain("press **Save changes** to change the widget");
	});

	test("the download sentence appears only when the bar shows Download CSV", () => {
		const shown = walk("portal", env("portal", PORTAL)).at(-1)!;
		const hidden = walk("portal", env("portal", PORTAL, { portalDownload: false })).at(-1)!;
		expect(shown.body).toContain("**Download CSV**");
		expect(hidden.body).not.toContain("Download CSV");
		const saveHidden = walk(
			"portal",
			env("portal", PORTAL, { portalAction: "save", portalDownload: false })
		).at(-1)!;
		expect(saveHidden.body).not.toContain("Download CSV");

		// Chapter 2's Add stop, reached through the Add widget menu and the portal.
		const addTo = (download: boolean): Stop => {
			const tour = createTour("chapter2");
			const dash = env("dashboard", [...DASHBOARD, "add-widget"]);
			tour.handle({ kind: "add-menu-open" }, dash);
			const portal = env("portal", PORTAL, { portalDownload: download });
			tour.handle({ kind: "route", route: "portal" }, portal);
			for (let i = 0; i < 5; i++) tour.next(portal);
			const stop = tour.stop(portal)!;
			expect(stop).toMatchObject({ id: "c2-add-to", waits: true });
			return stop;
		};
		expect(addTo(true).body).toBe(
			"Happy with it? Press **Add to My dashboard**. Or use **Download CSV** to get the data " +
				"without adding a widget."
		);
		expect(addTo(false).body).toBe("Happy with it? Press **Add to My dashboard**.");
	});

	test("When shows for types without a range too, on the Where section", () => {
		// Current conditions, "Can we go outside?", Forecast: no When section, Where comes first.
		const nowOnly = [...PORTAL.filter((t) => t !== "portal-when"), "portal-where-section"] as const;
		const stops = walk("portal", env("portal", [...nowOnly], { portalHasWhen: false }));
		expect(stops.map((s) => s.id)).toContain("c2-when");
		const when = stops.find((s) => s.id === "c2-when")!;
		expect(when).toMatchObject({ title: "When", target: "portal-where-section", step: 3 });
		expect(when.body).toBe(
			"This widget always shows the latest data, so there are no dates to choose."
		);
		expect(stops.map((s) => s.total)).toEqual([6, 6, 6, 6, 6, 6]);
		// With a range: unchanged.
		const ranged = walk("portal", env("portal", PORTAL)).find((s) => s.id === "c2-when")!;
		expect(ranged).toMatchObject({ target: "portal-when", body: "Choose the dates to show." });
	});

	test("chapter 2's total is the same on the dashboard and in the Data Portal", () => {
		const nowOnly: TargetId[] = [
			...PORTAL.filter((t) => t !== "portal-when"),
			"portal-where-section"
		];
		for (const portalTargets of [PORTAL, nowOnly]) {
			const tour = createTour("chapter2");
			// On the dashboard nothing of the Data Portal is on the page.
			const dash = env("dashboard", [...DASHBOARD, "add-widget"], { portalHasWhen: false });
			const before = tour.stop(dash)!.total;
			tour.handle({ kind: "add-menu-open" }, dash);
			const portal = env("portal", portalTargets, {
				portalHasWhen: portalTargets.includes("portal-when")
			});
			tour.handle({ kind: "route", route: "portal" }, portal);
			expect(tour.stop(portal)!.id).toBe("c2-portal");
			expect(tour.stop(portal)!.total).toBe(before);
			expect(before).toBe(9);
		}
	});

	test("button names in the bodies are escaped", () => {
		const stops = walk(
			"portal",
			env("portal", PORTAL, { portalAddLabel: "Add to *Ms. Lee's* class_room" })
		);
		expect(stops.at(-1)!.body).toContain("**Add to \\*Ms. Lee's\\* class\\_room**");
	});

	test("chapter 2 runs from Add widget to the new widget", () => {
		const tour = createTour("chapter2");
		const dash = env("dashboard", [...DASHBOARD, "add-widget"], { starter: true });
		expect(tour.stop(dash)).toMatchObject({ id: "c2-add", target: "add-widget", waits: true });
		expect(tour.stop(dash)!.body).toContain("Adding a widget saves this dashboard");
		expect(tour.stop(dash)!.body).toContain("Press **Add widget**.");
		tour.handle({ kind: "add-menu-open" }, dash);
		const open = env("dashboard", [...DASHBOARD, "add-widget", "add-widget-menu"]);
		expect(tour.stop(open)).toMatchObject({ id: "c2-pick", waits: true });
		expect(tour.stop(open)!.body).toBe("Choose a data widget, like **Chart**.");
		const portal = env("portal", PORTAL);
		tour.handle({ kind: "route", route: "portal" }, portal);
		expect(tour.stop(portal)).toMatchObject({ id: "c2-portal", step: 3, total: 9 });
		expect(tour.stop(portal)!.body).toContain("Data Portal");
		tour.next(portal);
		expect(tour.stop(portal)).toMatchObject({ id: "c2-preview", step: 4 });
		tour.next(portal);
		tour.next(portal);
		expect(tour.stop(portal)!.body).toContain("Press **Change** to choose places");
		const added = env("dashboard", [...DASHBOARD, "add-widget", "added-widget"], {
			addedWidgetId: "w1"
		});
		tour.handle({ kind: "widget-added", via: "portal", widgetId: "w1" }, portal);
		tour.handle({ kind: "route", route: "dashboard" }, added);
		expect(tour.stop(added)).toMatchObject({
			id: "c2-new-widget",
			target: "added-widget",
			buttons: "done",
			step: 9,
			total: 9
		});
		expect(tour.stop(added)!.body).toContain("**Undo** removes it");

		// A direct add (a Note) lands on the direct-added stop.
		const direct = createTour("chapter2");
		direct.handle({ kind: "add-menu-open" }, dash);
		direct.handle({ kind: "widget-added", via: "direct", widgetId: "n1" }, added);
		expect(direct.stop(added)).toMatchObject({
			id: "c2-direct",
			target: "added-widget",
			buttons: "direct-added"
		});
	});

	test("chapter 2 after a direct add, resumed in the portal opened on a widget, ends on Save", () => {
		// Pick the Map (added straight away), then ⋯ → Open in Data Portal on it: Save changes.
		const tour = createTour("chapter2");
		const dash = env("dashboard", [...DASHBOARD, "add-widget", "add-widget-menu"]);
		tour.handle({ kind: "add-menu-open" }, dash);
		const added = env("dashboard", [...DASHBOARD, "add-widget", "added-widget"], {
			addedWidgetId: "map1"
		});
		tour.handle({ kind: "widget-added", via: "direct", widgetId: "map1" }, added);
		expect(tour.stop(added)?.id).toBe("c2-direct");
		const edit = env(
			"portal",
			PORTAL.filter((t) => t !== "portal-add"),
			{ portalAction: "save", addedWidgetId: "map1" }
		);
		tour.handle({ kind: "route", route: "portal" }, edit);
		expect(tour.status()).toBe("paused");
		tour.resume(edit);
		expect(tour.status()).toBe("running");
		const seen: Stop[] = [];
		for (let i = 0; i < 10 && tour.status() !== "ended"; i++) {
			const stop = tour.stop(edit)!;
			seen.push(stop);
			// Never a dead Next: every non-waiting stop either has somewhere to go or says Done.
			expect(tour.canNext(edit) || stop.buttons === "done").toBe(true);
			tour.next(edit);
		}
		expect(seen.map((s) => s.id)).toEqual([
			"c2-portal",
			"c2-preview",
			"c2-when",
			"c2-where",
			"c2-what",
			"c2-save"
		]);
		const last = seen.at(-1)!;
		expect(last).toMatchObject({
			target: "portal-save",
			waits: false,
			buttons: "done",
			step: 8,
			total: 8
		});
		expect(last.body).toBe(
			"When you're ready, press **Save changes** to change the widget, or use **Download CSV** " +
				"to get its data."
		);
		expect(tour.status()).toBe("ended");
	});

	test("arriving at the Data Portal before it renders: Next, not Done", () => {
		for (const portalAction of ["add", "save"] as const) {
			const tour = createTour("chapter2");
			const dash = env("dashboard", [...DASHBOARD, "add-widget"]);
			tour.handle({ kind: "add-menu-open" }, dash);
			const loading = env("portal", ["portal-heading"], { portalAction, portalHasWhen: false });
			tour.handle({ kind: "route", route: "portal" }, loading);
			expect(tour.stop(loading)?.id).toBe("c2-portal");
			expect(tour.canNext(loading)).toBe(true);
			tour.next(loading);
			expect(tour.status()).toBe("running");
			expect(tour.stop(loading)?.id).toBe("c2-portal");
		}
		const portal = createTour("portal");
		const loading = env("portal", ["portal-heading"], { portalHasWhen: false });
		expect(portal.canNext(loading)).toBe(true);
		portal.next(loading);
		expect(portal.status()).toBe("running");
	});

	test("pressing the real Save changes ends the tour quietly, not paused", () => {
		const edit = env("portal", PORTAL, { portalAction: "save", portalHasWhen: true });
		const dash = env("dashboard", DASHBOARD);
		// Chapter 2's Save stop (resumed in the Data Portal opened on a widget).
		const c2 = createTour("chapter2");
		c2.handle({ kind: "add-menu-open" }, env("dashboard", [...DASHBOARD, "add-widget"]));
		c2.handle({ kind: "route", route: "portal" }, edit);
		for (let i = 0; i < 5; i++) c2.next(edit);
		expect(c2.stop(edit)?.id).toBe("c2-save");
		// Save goes back to the widget on its dashboard.
		c2.handle({ kind: "route", route: "dashboard" }, dash);
		expect(c2.status()).toBe("ended");
		// The portal flow's last stop, the same.
		const portal = createTour("portal");
		for (let i = 0; i < 5; i++) portal.next(edit);
		expect(portal.stop(edit)?.id).toBe("p-finish");
		portal.handle({ kind: "route", route: "dashboard" }, dash);
		expect(portal.status()).toBe("ended");
		// Leaving from a stop that isn't Done still pauses.
		const early = createTour("portal");
		early.handle({ kind: "route", route: "dashboard" }, dash);
		expect(early.status()).toBe("paused");
	});

	test("the viewer version", () => {
		const stops = walk(
			"viewer",
			env("shared", ["shared-heading", "widget-menu", "make-copy", "help"])
		);
		expect(stops.map((s) => [s.id, s.target, s.buttons])).toEqual([
			["v-shared", "shared-heading", "nav"],
			["v-widget-menu", "widget-menu", "nav"],
			["v-copy", "make-copy", "nav"],
			["v-help", "help", "done"]
		]);
		expect(stops[1].title).toBe("A widget's menu");
		expect(stops[2].body).toBe(
			"To keep changes or add widgets, press **Make a copy**. The original stays as it is."
		);
	});
});
