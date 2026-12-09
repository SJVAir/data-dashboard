import { describe, expect, test } from "vitest";
import { createTour, type FlowId, type TourEnv } from "./engine";
import type { StepDef } from "./flows";
import type { RouteKind } from "./events";
import type { TargetId } from "./targets";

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

function step(
	id: string,
	route: RouteKind,
	target: StepDef["target"],
	more: Partial<StepDef> = {}
): StepDef {
	return { id, route, target, title: () => id, body: () => `${id} body`, ...more };
}

/** Puts `steps` in as the `chapter2` flow (the others empty). */
function flows(steps: StepDef[]): Record<FlowId, StepDef[]> {
	return { chapter1: [], chapter2: steps, portal: [], viewer: [] };
}

const PLAIN = flows([
	step("a", "dashboard", "dashboard-picker"),
	step("b", "dashboard", "place-bar-change"),
	step("c", "dashboard", "widget-menu"),
	step("d", "dashboard", "help", { buttons: "done" })
]);

/** A small chapter 2: wait, pick (or a direct add), portal stops, wait, the new widget. */
const CHAPTER2 = flows([
	step("add", "dashboard", "add-widget", { waitsFor: "add-menu-open" }),
	step("pick", "dashboard", "add-widget-menu", { waitsFor: "route" }),
	step("direct", "dashboard", "added-widget", { buttons: "direct-added" }),
	step("portal", "portal", "portal-heading"),
	step("where", "portal", "portal-where"),
	step("add-to", "portal", "portal-add", { waitsFor: "widget-added" }),
	step("new", "dashboard", "added-widget", { buttons: "done" })
]);

const DASHBOARD_ALL: TargetId[] = [
	"dashboard-picker",
	"place-bar-change",
	"widget-menu",
	"help",
	"add-widget"
];
const PORTAL_ALL: TargetId[] = ["portal-heading", "portal-where", "portal-add"];

describe("the step engine", () => {
	test("counts only shown stops", () => {
		const tour = createTour("chapter2", PLAIN);
		const e = env("dashboard", ["dashboard-picker", "widget-menu", "help"]);
		expect(tour.stop(e)).toMatchObject({ id: "a", step: 1, total: 3, waits: false });
		tour.next(e);
		expect(tour.stop(e)).toMatchObject({ id: "c", step: 2, total: 3 });
		tour.next(e);
		expect(tour.stop(e)).toMatchObject({ id: "d", step: 3, total: 3, buttons: "done" });
	});

	test("skips a stop whose target is gone", () => {
		const tour = createTour("chapter2", PLAIN);
		tour.next(env("dashboard", DASHBOARD_ALL));
		// The place bar closed while the stop was showing.
		const e = env("dashboard", ["dashboard-picker", "widget-menu", "help"]);
		expect(tour.stop(e)).toMatchObject({ id: "c", step: 2, total: 3 });
		const nullTarget = createTour(
			"chapter2",
			flows([step("x", "dashboard", () => null), step("y", "dashboard", "help")])
		);
		expect(nullTarget.stop(env("dashboard", DASHBOARD_ALL))).toMatchObject({
			id: "y",
			step: 1,
			total: 1
		});
	});

	test("back skips missing targets too", () => {
		const tour = createTour("chapter2", PLAIN);
		const all = env("dashboard", DASHBOARD_ALL);
		tour.next(all);
		tour.next(all);
		expect(tour.stop(all)?.id).toBe("c");
		const noBar = env("dashboard", ["dashboard-picker", "widget-menu", "help"]);
		tour.back(noBar);
		expect(tour.stop(noBar)).toMatchObject({ id: "a", step: 1, total: 3 });
		tour.back(noBar);
		expect(tour.stop(noBar)?.id).toBe("a");
	});

	test("canBack says whether Back would move", () => {
		const tour = createTour("chapter2", PLAIN);
		const all = env("dashboard", DASHBOARD_ALL);
		expect(tour.canBack(all)).toBe(false);
		tour.next(all);
		expect(tour.canBack(all)).toBe(true);
		// Nothing before it fits the page now.
		expect(tour.canBack(env("dashboard", ["place-bar-change"]))).toBe(false);
		// The first portal stop: the one before it is on another route.
		const c2 = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		c2.handle({ kind: "add-menu-open" }, dash);
		c2.handle({ kind: "route", route: "portal" }, dash);
		const portal = env("portal", PORTAL_ALL);
		expect(c2.stop(portal)?.id).toBe("portal");
		expect(c2.canBack(portal)).toBe(false);
		c2.next(portal);
		expect(c2.canBack(portal)).toBe(true);
		c2.end();
		expect(c2.canBack(portal)).toBe(false);
	});

	test("the viewer tour ends quietly when the person makes a copy", () => {
		const viewer = createTour("viewer");
		const shared = env("shared", ["shared-heading", "widget-menu", "make-copy", "help"]);
		viewer.next(shared);
		viewer.next(shared);
		expect(viewer.stop(shared)?.id).toBe("v-copy");
		viewer.handle({ kind: "copy-made" }, shared);
		expect(viewer.status()).toBe("ended");
		// The route change to the copy that follows doesn't bring it back as paused.
		viewer.handle({ kind: "route", route: "dashboard" }, env("dashboard", DASHBOARD_ALL));
		expect(viewer.status()).toBe("ended");
	});

	test("choosing a type keeps the menu's closing on the path until the add is done", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const e = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, e);
		tour.handle({ kind: "add-type-chosen" }, e);
		tour.handle({ kind: "add-menu-closed" }, e);
		// The portal's chunk (or the Map's lookup) is still loading: not wandering off.
		expect(tour.status()).toBe("running");
		tour.handle({ kind: "route", route: "portal" }, env("portal", ["portal-heading"]));
		expect(tour.status()).toBe("running");
		expect(tour.stop(env("portal", ["portal-heading"]))?.id).toBe("portal");
	});

	test("a chosen type that adds nothing pauses once it's done", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const e = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, e);
		tour.handle({ kind: "add-type-chosen" }, e);
		tour.handle({ kind: "add-menu-closed" }, e);
		tour.handle({ kind: "add-type-done" }, e);
		expect(tour.status()).toBe("paused");
	});

	test("a chosen direct add goes to its stop, and its done changes nothing", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const e = env("dashboard", [...DASHBOARD_ALL, "added-widget"]);
		tour.handle({ kind: "add-menu-open" }, e);
		tour.handle({ kind: "add-type-chosen" }, e);
		tour.handle({ kind: "add-menu-closed" }, e);
		tour.handle({ kind: "widget-added", via: "direct", widgetId: "w" }, e);
		tour.handle({ kind: "add-type-done" }, e);
		expect(tour.status()).toBe("running");
		expect(tour.stop(e)?.id).toBe("direct");
	});

	test("a waiting stop advances only on its event", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const e = env("dashboard", DASHBOARD_ALL);
		expect(tour.stop(e)).toMatchObject({ id: "add", waits: true });
		tour.handle({ kind: "copy-made" }, e);
		tour.handle({ kind: "add-menu-closed" }, e);
		expect(tour.stop(e)?.id).toBe("add");
		expect(tour.status()).toBe("running");
		tour.handle({ kind: "add-menu-open" }, e);
		const open = env("dashboard", [...DASHBOARD_ALL, "add-widget-menu"]);
		expect(tour.stop(open)).toMatchObject({ id: "pick", waits: true, step: 2 });
		expect(tour.status()).toBe("running");
	});

	test("pauses on an unexpected route", () => {
		const tour = createTour("chapter2", PLAIN);
		const e = env("dashboard", DASHBOARD_ALL);
		tour.next(e);
		tour.handle({ kind: "route", route: "other" }, env("other", []));
		expect(tour.status()).toBe("paused");
		// Closing the Add widget menu without choosing pauses too.
		const c2 = createTour("chapter2", CHAPTER2);
		c2.handle({ kind: "add-menu-open" }, e);
		c2.handle({ kind: "add-menu-closed" }, e);
		expect(c2.status()).toBe("paused");
		// So does leaving the Data Portal for the dashboard without adding (Cancel).
		const portal = createTour("chapter2", CHAPTER2);
		portal.handle({ kind: "add-menu-open" }, e);
		portal.handle({ kind: "route", route: "portal" }, env("portal", PORTAL_ALL));
		portal.handle({ kind: "route", route: "dashboard" }, e);
		expect(portal.status()).toBe("paused");
	});

	test("chapter 2 crossing to the portal is expected", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, dash);
		// Picking a type closes the menu, then the route changes.
		tour.handle({ kind: "add-menu-closed" }, dash);
		const portal = env("portal", PORTAL_ALL);
		tour.handle({ kind: "route", route: "portal" }, portal);
		expect(tour.status()).toBe("running");
		expect(tour.stop(portal)).toMatchObject({ id: "portal", step: 3, total: 6 });
		tour.next(portal);
		tour.next(portal);
		expect(tour.stop(portal)).toMatchObject({ id: "add-to", waits: true });
		const back = env("dashboard", [...DASHBOARD_ALL, "added-widget"], { addedWidgetId: "w9" });
		tour.handle({ kind: "widget-added", via: "portal", widgetId: "w9" }, portal);
		tour.handle({ kind: "route", route: "dashboard" }, back);
		expect(tour.status()).toBe("running");
		expect(tour.stop(back)).toMatchObject({ id: "new", step: 6, total: 6, buttons: "done" });
	});

	test("a direct add jumps to the direct-added stop", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, dash);
		tour.handle({ kind: "add-menu-closed" }, dash);
		const added = env("dashboard", [...DASHBOARD_ALL, "added-widget"], { addedWidgetId: "n1" });
		tour.handle({ kind: "widget-added", via: "direct", widgetId: "n1" }, added);
		expect(tour.status()).toBe("running");
		expect(tour.stop(added)).toMatchObject({
			id: "direct",
			buttons: "direct-added",
			step: 3,
			total: 3
		});
		// On the main path the direct-added stop isn't counted.
		const fresh = createTour("chapter2", CHAPTER2);
		expect(fresh.stop(added)).toMatchObject({ id: "add", total: 6 });
		// Next from the branch ends the tour.
		tour.next(added);
		expect(tour.status()).toBe("ended");
	});

	test("a portal add from any portal stop jumps to the new widget", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, dash);
		const portal = env("portal", PORTAL_ALL);
		tour.handle({ kind: "route", route: "portal" }, portal);
		expect(tour.stop(portal)?.id).toBe("portal");
		// Added to another dashboard from the split button: the route change may come first.
		const other = env("dashboard", [...DASHBOARD_ALL, "added-widget"], { addedWidgetId: "x" });
		tour.handle({ kind: "route", route: "dashboard" }, other);
		tour.handle({ kind: "widget-added", via: "portal", widgetId: "x" }, other);
		expect(tour.status()).toBe("running");
		expect(tour.stop(other)?.id).toBe("new");
	});

	test("resume returns to the first unpassed stop on this route", () => {
		// Left chapter 2's portal stops for another route, then came back to the portal.
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, dash);
		const portal = env("portal", PORTAL_ALL);
		tour.handle({ kind: "route", route: "portal" }, portal);
		tour.next(portal);
		tour.handle({ kind: "route", route: "other" }, env("other", []));
		expect(tour.status()).toBe("paused");
		tour.resume(portal);
		expect(tour.status()).toBe("running");
		expect(tour.stop(portal)?.id).toBe("where");
		// Paused on the dashboard before reaching the portal: the next dashboard stop is ahead.
		const early = createTour("chapter2", CHAPTER2);
		early.handle({ kind: "route", route: "portal" }, portal);
		expect(early.status()).toBe("paused");
		early.resume(portal);
		expect(early.stop(portal)?.id).toBe("portal");
		// The Add widget menu closed without choosing: nothing ahead fits, so back to Add widget.
		const closed = createTour("chapter2", CHAPTER2);
		closed.handle({ kind: "add-menu-open" }, dash);
		closed.handle({ kind: "add-menu-closed" }, dash);
		closed.resume(dash);
		expect(closed.status()).toBe("running");
		expect(closed.stop(dash)?.id).toBe("add");
		// Nothing on this route: the tour ends.
		const nowhere = createTour("chapter2", PLAIN);
		nowhere.handle({ kind: "route", route: "portal" }, portal);
		nowhere.resume(portal);
		expect(nowhere.status()).toBe("ended");
		expect(nowhere.stop(portal)).toBeNull();
	});

	test("a route wait doesn't advance on a move within its own route", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		const open = env("dashboard", [...DASHBOARD_ALL, "add-widget-menu"]);
		tour.handle({ kind: "add-menu-open" }, dash);
		// Another dashboard, picked while the Add widget menu is open: not the portal.
		tour.handle({ kind: "route", route: "dashboard" }, open);
		expect(tour.status()).toBe("running");
		expect(tour.stop(open)?.id).toBe("pick");
		// Closed without choosing, then switched dashboards: still paused, and Resume works.
		tour.handle({ kind: "add-menu-closed" }, dash);
		tour.handle({ kind: "route", route: "dashboard" }, dash);
		expect(tour.status()).toBe("paused");
		tour.resume(dash);
		expect(tour.stop(dash)?.id).toBe("add");
	});

	test("never shows a stop for another route", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", DASHBOARD_ALL);
		tour.handle({ kind: "add-menu-open" }, dash);
		// Just arrived in the Data Portal, before it renders.
		const empty = env("portal", [], { addedWidgetId: "w1" });
		tour.handle({ kind: "route", route: "portal" }, empty);
		expect(tour.stop(empty)).toBeNull();
		expect(tour.status()).toBe("running");
		const portal = env("portal", PORTAL_ALL);
		expect(tour.stop(portal)?.id).toBe("portal");
		// Paused somewhere else: nothing to show there, and the tour isn't ended.
		tour.handle({ kind: "route", route: "other" }, env("other", []));
		expect(tour.stop(env("other", []))).toBeNull();
		expect(tour.status()).toBe("paused");
		tour.resume(portal);
		// Next never moves onto the dashboard's new-widget stop while the portal's Add is still
		// loading: its target resolves, so Next stays put (it neither moves nor ends the tour).
		const noAdd = env("portal", ["portal-heading", "portal-where"]);
		tour.next(noAdd);
		expect(tour.stop(noAdd)?.id).toBe("where");
		expect(tour.canNext(noAdd)).toBe(true);
		tour.next(noAdd);
		expect(tour.stop(noAdd)?.id).toBe("where");
		expect(tour.status()).toBe("running");
		// Once it renders, Next goes on.
		tour.next(env("portal", PORTAL_ALL));
		expect(tour.stop(env("portal", PORTAL_ALL))?.id).toBe("add-to");
	});

	test("a stop whose later targets haven't rendered yet shows Next, and Next waits", () => {
		const tour = createTour("chapter2", CHAPTER2);
		tour.handle({ kind: "add-menu-open" }, env("dashboard", DASHBOARD_ALL));
		// The Data Portal shows only its heading until its draft loads.
		const loading = env("portal", ["portal-heading"]);
		tour.handle({ kind: "route", route: "portal" }, loading);
		expect(tour.stop(loading)?.id).toBe("portal");
		expect(tour.canNext(loading)).toBe(true);
		tour.next(loading);
		expect(tour.status()).toBe("running");
		expect(tour.stop(loading)?.id).toBe("portal");
		const loaded = env("portal", PORTAL_ALL);
		tour.next(loaded);
		expect(tour.stop(loaded)?.id).toBe("where");
	});

	test("canNext says whether a later stop on this page applies", () => {
		const tour = createTour("chapter2", PLAIN);
		const all = env("dashboard", DASHBOARD_ALL);
		expect(tour.canNext(all)).toBe(true);
		// The place bar is gone, but c and d fit; with only a on the page, the later targets still
		// apply (they may be rendering), so it's still Next.
		expect(tour.canNext(env("dashboard", ["dashboard-picker", "help"]))).toBe(true);
		expect(tour.canNext(env("dashboard", ["dashboard-picker"]))).toBe(true);
		// No later stop applies (its target resolves to null): Done, and Next ends the tour.
		const optional = createTour(
			"chapter2",
			flows([step("x", "dashboard", "help"), step("y", "dashboard", () => null)])
		);
		const page = env("dashboard", DASHBOARD_ALL);
		expect(optional.canNext(page)).toBe(false);
		optional.next(page);
		expect(optional.status()).toBe("ended");
		for (let i = 0; i < 3; i++) tour.next(all);
		expect(tour.stop(all)?.id).toBe("d");
		expect(tour.canNext(all)).toBe(false);
		// A waiting stop has no Next at all.
		const c2 = createTour("chapter2", CHAPTER2);
		expect(c2.canNext(env("dashboard", [...DASHBOARD_ALL, "add-widget-menu"]))).toBe(false);
		// Nothing showing, or ended.
		expect(c2.canNext(env("portal", PORTAL_ALL))).toBe(false);
		tour.end();
		expect(tour.canNext(all)).toBe(false);
	});

	test("next does nothing on a waiting stop", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const dash = env("dashboard", [...DASHBOARD_ALL, "add-widget-menu"]);
		tour.next(dash);
		expect(tour.stop(dash)?.id).toBe("add");
	});

	test("a direct add counts only from the pick-a-type stop", () => {
		const tour = createTour("chapter2", CHAPTER2);
		const added = env("dashboard", [...DASHBOARD_ALL, "added-widget"], { addedWidgetId: "n1" });
		// Added some other way (the dashboard's ⋯ menu) before the Add widget menu opened.
		tour.handle({ kind: "widget-added", via: "direct", widgetId: "n1" }, added);
		expect(tour.stop(added)?.id).toBe("add");
	});

	test("end ends", () => {
		const tour = createTour("chapter2", PLAIN);
		const e = env("dashboard", DASHBOARD_ALL);
		expect(tour.flow).toBe("chapter2");
		tour.end();
		expect(tour.status()).toBe("ended");
		expect(tour.stop(e)).toBeNull();
		tour.handle({ kind: "route", route: "other" }, e);
		tour.resume(e);
		expect(tour.status()).toBe("ended");
		// Next on the last stop ends it too.
		const last = createTour("chapter2", PLAIN);
		for (let i = 0; i < 4; i++) last.next(e);
		expect(last.status()).toBe("ended");
	});
});
