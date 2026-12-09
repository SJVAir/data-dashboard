import "../../app.css";
import { afterEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { platform, setPlatform } from "$lib/platform";
import type { Platform } from "$lib/platform/types";
import { createMemoryPlatform } from "$lib/platform/memory";
import { blankDashboard } from "$lib/starter/starter";
import { APP_CONTEXT_KEY, initApp, type AppContext } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import App from "../../App.svelte";
import { navigate } from "../../router";
import { targetSelector, type TargetId } from "./targets";

// The Data Portal runs queries; a client with no adapters keeps them local.
vi.mock("$lib/data", async () => {
	const { createQueryClient } = await import("$lib/data/query/client");
	const { fixtureMetadata } = await import("$lib/data/testing/fixtures");
	const metadata = fixtureMetadata();
	const regions = { resolve: async () => null };
	const client = createQueryClient({ adapters: [], metadata, regions });
	return {
		adapterOffers: () => [],
		getQueryClient: () => client,
		getMetadata: () => metadata,
		getResolvers: () => ({
			regions,
			locations: { resolve: async () => null },
			points: { keys: async () => [] }
		}),
		placeRegion: async () => null
	};
});

const originalUrl = location.href;
const apps: AppContext[] = [];
/** Puts back the global platform a test replaced (after its app has closed). */
let restorePlatform: (() => void) | null = null;
afterEach(async () => {
	history.replaceState(null, "", originalUrl);
	for (const app of apps.splice(0)) await app.close();
	restorePlatform?.();
	restorePlatform = null;
});

/** Sets the global platform for one test; `afterEach` puts back what was there (or none). */
function useGlobalPlatform(p: Platform) {
	let previous: Platform | undefined;
	try {
		previous = platform();
	} catch {
		previous = undefined;
	}
	setPlatform(p);
	// No unset API: putting back "none" restores the unset state the module started with.
	restorePlatform = () => setPlatform(previous as Platform);
}

const matches = (id: TargetId, env?: { addedWidgetId?: string }) =>
	document.querySelectorAll(targetSelector(id, env));

/** Waits for the target to exist exactly once. */
async function once(id: TargetId) {
	await expect.poll(() => matches(id).length, { message: id }).toBe(1);
}

const PLACE = { kind: "region", type: "county", code: "06019" } as const;

/** The whole app on a stored dashboard d1 with `widgets`, opened on `path`. */
async function appOn(
	widgets: WidgetInstance[],
	go: () => Promise<unknown>,
	placeBar?: Dashboard["body"]["placeBar"]
) {
	const platform = createMemoryPlatform();
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	apps.push(app);
	const doc: Dashboard = { ...blankDashboard(new Date()), id: "d1", name: "Home" };
	doc.body = { widgets, ...(placeBar ? { placeBar } : {}) };
	await platform.documents.commit(app.space, { docId: "d1", baseVersion: null, doc, entries: [] });
	await app.index.refresh();
	await go();
	await render(App, { context: new Map([[APP_CONTEXT_KEY, app]]) });
	return app;
}

const chartWidget = (id: string, x: number, place?: unknown): WidgetInstance =>
	({
		id,
		type: "chart",
		title: null,
		rect: { x, y: 0, w: 4, h: 6 },
		data: {
			...(place ? { place } : {}),
			layers: [{ dataset: "air-quality", entryType: "pm25" }]
		}
	}) as unknown as WidgetInstance;

/** The whole app on the starter (nothing stored), opened on `/`. */
async function starterApp() {
	const app = await initApp(createMemoryPlatform(), {
		channel: createMemoryTabHub().channel(),
		tabId: "t1"
	});
	apps.push(app);
	await navigate("/");
	await render(App, { context: new Map([[APP_CONTEXT_KEY, app]]) });
	return app;
}

test("the starter: shell hooks match once, and widget-menu follows reading order", async () => {
	await starterApp();
	for (const id of ["dashboard-picker", "undo", "help"] as const) await once(id);
	await expect.poll(() => matches("widget-menu").length).toBeGreaterThan(1);
	// The first ⋯ in the DOM is the first widget in reading order: its frame comes first.
	const frames = [...document.querySelectorAll<HTMLElement>("[data-tour-widget]")];
	const rects = frames.map((frame) => frame.getBoundingClientRect());
	for (let i = 1; i < rects.length; i++) {
		const [a, b] = [rects[i - 1], rects[i]];
		expect(a.top < b.top - 1 || (Math.abs(a.top - b.top) <= 1 && a.left <= b.left)).toBe(true);
	}
	const firstMenu = matches("widget-menu")[0];
	expect(frames[0].contains(firstMenu)).toBe(true);
});

test("a closed place bar still makes the dashboard menu a target (it offers Change place)", async () => {
	const place = PLACE;
	// A widget shows the bar's place: the menu offers Change place.
	await appOn(
		[chartWidget("w1", 0, place)],
		() => navigate("/dashboards/:id", { params: { id: "d1" } }),
		{
			place,
			closed: true
		}
	);
	await once("dashboard-menu");
});

test("no widget shows the bar's place: the dashboard menu isn't a target", async () => {
	await appOn([chartWidget("w1", 0)], () => navigate("/dashboards/:id", { params: { id: "d1" } }));
	await once("undo");
	expect(matches("dashboard-menu").length).toBe(0);
});

test("an empty dashboard's Add widget and its menu are one target each", async () => {
	await appOn([], () => navigate("/dashboards/:id", { params: { id: "d1" } }));
	await once("add-widget");
	expect(matches("add-widget-menu").length).toBe(0);
	await userEvent.click(document.querySelector<HTMLElement>(targetSelector("add-widget"))!);
	await once("add-widget-menu");
});

test("an added widget stays a target by its id", async () => {
	await appOn([chartWidget("w1", 0)], () => navigate("/dashboards/:id", { params: { id: "d1" } }));
	await expect.poll(() => matches("added-widget", { addedWidgetId: "w1" }).length).toBe(1);
	expect(matches("added-widget", { addedWidgetId: "nope" }).length).toBe(0);
});

test("the Data Portal (add): its hooks match once", async () => {
	await appOn([], () =>
		navigate("/dashboards/:id/widgets/new", { params: { id: "d1" }, search: { type: "chart" } })
	);
	for (const id of [
		"portal-heading",
		"portal-when",
		"portal-where",
		"portal-what",
		"portal-preview",
		"portal-add"
	] as const)
		await once(id);
	expect(matches("portal-save").length).toBe(0);
});

test("the Data Portal for a type without dates: the When stop's target is the Where section", async () => {
	// Its preview (Current conditions) reads the now-client, which takes the global platform.
	useGlobalPlatform(createMemoryPlatform());
	await appOn([], () =>
		navigate("/dashboards/:id/widgets/new", {
			params: { id: "d1" },
			search: { type: "current-conditions" }
		})
	);
	await once("portal-where-section");
	await once("portal-where");
	expect(matches("portal-when").length).toBe(0);
});

test("the Data Portal (edit): Save and Download match once", async () => {
	await appOn([chartWidget("w1", 0)], () =>
		navigate("/dashboards/:id/widgets/:widgetId/edit", { params: { id: "d1", widgetId: "w1" } })
	);
	await once("portal-heading");
	await once("portal-save");
	await once("portal-download");
	expect(matches("portal-add").length).toBe(0);
});

test("an open place bar: its Change button and the dashboard menu are each one target", async () => {
	await appOn(
		[chartWidget("w1", 0, PLACE)],
		() => navigate("/dashboards/:id", { params: { id: "d1" } }),
		{ place: PLACE }
	);
	await once("place-bar-change");
	await once("dashboard-menu");
});
