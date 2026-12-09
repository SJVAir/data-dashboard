import "../../app.css";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { blockNavigation } from "sv-router";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";
import { ANNOUNCE_GAP_MS, announce, announcer } from "$lib/a11y/announcer.svelte";
import { fullscreenOpen } from "$lib/layout/fullscreen-view.svelte";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { setPlatform } from "$lib/platform";
import { createMemoryPlatform } from "$lib/platform/memory";
import { blankDashboard } from "$lib/starter/starter";
import { APP_CONTEXT_KEY, initApp, type AppContext } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { animationsSettled } from "../../test/animations";
import { navigate } from "../../router";
import type { FlowId } from "./engine";
import RunnerHarness from "./test-harness/RunnerHarness.svelte";

// The widgets and the Data Portal run queries; a client with no adapters keeps them local.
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
// Desktop unless a test says otherwise (the default test viewport is phone-sized).
beforeEach(async () => {
	await page.viewport(1280, 800);
});
const apps: AppContext[] = [];
afterEach(async () => {
	history.replaceState(null, "", originalUrl);
	for (const app of apps.splice(0)) await app.close();
});

const stopEl = () => document.querySelector<HTMLElement>("[data-tour-stop]");
const hook = (id: string) => document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
const stop = (name: string) => page.getByRole("dialog", { name });

/** The whole app on a memory platform, opened on `go`, with `flow` running over it. */
async function tourOn(
	flow: FlowId,
	go: () => Promise<unknown>,
	seed?: (app: AppContext, platform: ReturnType<typeof createMemoryPlatform>) => Promise<void>
) {
	const platform = createMemoryPlatform();
	setPlatform(platform);
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	apps.push(app);
	await seed?.(app, platform);
	await go();
	const onend = vi.fn();
	await render(RunnerHarness, {
		props: { flow, onend },
		context: new Map([[APP_CONTEXT_KEY, app]])
	});
	return { app, platform, onend };
}

const starter = (flow: FlowId) => tourOn(flow, () => navigate("/"));

async function next() {
	await animationsSettled(stopEl()!);
	await page.getByRole("button", { name: "Next" }).click();
}

test("chapter 1 runs five stops on the starter", async () => {
	const { onend } = await starter("chapter1");
	const titles: [string, string][] = [
		["Your dashboard", "dashboard-picker"],
		["Change place", "place-bar-change"],
		["A widget's menu", "widget-menu"],
		["Undo and saving", "undo"],
		["Help is here", "help"]
	];
	for (const [i, [title, target]] of titles.entries()) {
		if (i > 0) await next();
		await expect.element(stop(title)).toBeVisible();
		await expect.element(page.getByText(`Step ${i + 1} of 5`)).toBeVisible();
		// The first match of the hook is ringed (the first widget's ⋯ for the widget menu).
		await expect.poll(() => hook(target)?.hasAttribute("data-tour-active")).toBe(true);
	}
	// The starter's Undo text.
	await page.getByRole("button", { name: "Back" }).click();
	await expect.element(stop("Undo and saving")).toMatchTextContent(/your own copy/);
	await next();
	await expect.element(page.getByRole("button", { name: "Show me" })).toBeVisible();
	await page.getByRole("button", { name: "Not now" }).click();
	await expect.poll(() => onend.mock.calls.length).toBe(1);
	expect(stopEl()).toBeNull();
});

for (const how of ["End tour", "Escape"] as const) {
	test(`${how} on a stop whose target can't take focus leaves focus on a control`, async () => {
		const { onend } = await starter("chapter1");
		for (const title of ["Change place", "A widget's menu", "Undo and saving"]) {
			await next();
			await expect.element(stop(title)).toBeVisible();
		}
		// The Undo/Redo group is a <div>, and the starter's Undo and Redo are disabled.
		await animationsSettled(stopEl()!);
		if (how === "End tour") await page.getByRole("button", { name: "End tour" }).click();
		else await userEvent.keyboard("{Escape}");
		await expect.poll(() => onend.mock.calls.length).toBe(1);
		expect(document.activeElement).not.toBe(document.body);
		expect(document.activeElement).toBe(hook("help"));
	});
}

test("retargets Change place to the dashboard menu when the bar is closed", async () => {
	const place = { kind: "region", type: "county", code: "06019" } as const;
	const widget = {
		id: "w1",
		type: "chart",
		title: null,
		rect: { x: 0, y: 0, w: 4, h: 6 },
		data: { place, layers: [{ dataset: "air-quality", entryType: "pm25" }] }
	} as unknown as WidgetInstance;
	await tourOn(
		"chapter1",
		() => navigate("/dashboards/:id", { params: { id: "d1" } }),
		async (app, platform) => {
			const doc: Dashboard = { ...blankDashboard(new Date()), id: "d1", name: "Home" };
			doc.body = { widgets: [widget], placeBar: { place, closed: true } };
			await platform.documents.commit(app.space, {
				docId: "d1",
				baseVersion: null,
				doc,
				entries: []
			});
			await app.index.refresh();
		}
	);
	await expect.element(stop("Your dashboard")).toBeVisible();
	await next();
	const change = stop("Change place");
	await expect.element(change).toBeVisible();
	await expect.element(change).toMatchTextContent(/Change place… is in this menu/);
	expect(hook("place-bar-change")).toBeNull();
	await expect.poll(() => hook("dashboard-menu")?.hasAttribute("data-tour-active")).toBe(true);
	await expect.element(page.getByText("Step 2 of 5")).toBeVisible();
});

test("waits while the place picker is open", async () => {
	const { onend } = await starter("chapter1");
	await expect.element(stop("Your dashboard")).toBeVisible();
	await next();
	await expect.element(stop("Change place")).toBeVisible();
	await animationsSettled(stopEl()!);
	await userEvent.click(hook("place-bar-change")!);
	// The picker is up: the stop steps aside.
	await expect
		.poll(() => document.querySelector('[role="dialog"][data-state="open"]:not([data-tour-stop])'))
		.not.toBeNull();
	await expect.poll(() => stopEl()).toBeNull();
	// The picker takes this Escape; the tour carries on.
	await userEvent.keyboard("{Escape}");
	await expect.element(stop("Change place")).toBeVisible();
	expect(onend).not.toHaveBeenCalled();
	// Shown again, the stop leaves focus where the picker put it back (its button).
	await animationsSettled(stopEl()!);
	await new Promise((r) => setTimeout(r, 100));
	expect(document.activeElement).toBe(hook("place-bar-change"));
});

test("a waiting stop shown again after a dialog doesn't take focus or announce again", async () => {
	await starter("chapter2");
	await expect.element(stop("Add a widget")).toBeVisible();
	await expect.poll(() => announcer.text).toMatch(/^Add a widget\. /);
	announce("marker");
	await expect.poll(() => announcer.text).toBe("marker");
	await animationsSettled(stopEl()!);
	const change = hook("place-bar-change")!;
	await userEvent.click(change);
	await expect.poll(() => stopEl()).toBeNull();
	await userEvent.keyboard("{Escape}");
	await expect.element(stop("Add a widget")).toBeVisible();
	await new Promise((r) => setTimeout(r, ANNOUNCE_GAP_MS * 3));
	expect(announcer.text).toBe("marker");
	expect(document.activeElement).toBe(change);
	// Still described while it shows.
	expect(hook("add-widget")!.getAttribute("aria-describedby")).toBeTruthy();
});

for (const [label, width, height] of [
	["desktop", 1280, 800],
	["phone", 390, 844]
] as const) {
	test(`a fullscreen widget takes the first Escape, the tour the next (${label})`, async () => {
		await page.viewport(width, height);
		const { onend } = await tourOn("chapter1", async () =>
			history.replaceState(null, "", "/workspace/?widget=starter-1")
		);
		await expect.poll(() => fullscreenOpen()).toBe(true);
		await expect.poll(() => document.querySelector("[data-tour-widget]")).not.toBeNull();
		// The tour waits while the widget is fullscreen.
		await new Promise((r) => setTimeout(r, 200));
		expect(stopEl()).toBeNull();
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => fullscreenOpen()).toBe(false);
		await expect.element(stop("Your dashboard")).toBeVisible();
		expect(onend).not.toHaveBeenCalled();
		// The next Escape from the stop ends the tour.
		await animationsSettled(stopEl()!);
		stopEl()!.querySelector<HTMLElement>("h2")!.focus();
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => onend.mock.calls.length).toBe(1);
		expect(fullscreenOpen()).toBe(false);
	});
}

test("Escape on another control on the page leaves the tour running", async () => {
	const { onend } = await starter("chapter1");
	await expect.element(stop("Your dashboard")).toBeVisible();
	await animationsSettled(stopEl()!);
	// Help isn't this stop's target (the dashboard picker is).
	hook("help")!.focus();
	await userEvent.keyboard("{Escape}");
	await new Promise((r) => setTimeout(r, 200));
	expect(onend).not.toHaveBeenCalled();
	await expect.element(stop("Your dashboard")).toBeVisible();
	// From the highlighted target it ends.
	hook("dashboard-picker")!.focus();
	await userEvent.keyboard("{Escape}");
	await expect.poll(() => onend.mock.calls.length).toBe(1);
});

test("the paused state falls back to a sheet when Help and the last target are gone", async () => {
	await starter("chapter2");
	await expect.element(stop("Add a widget")).toBeVisible();
	await animationsSettled(stopEl()!);
	await userEvent.click(hook("add-widget")!);
	await expect.element(stop("Pick a type")).toBeVisible();
	hook("help")!.removeAttribute("data-tour");
	// Closing the menu pauses; its target (the menu) is gone too.
	await userEvent.keyboard("{Escape}");
	const paused = stop("You've left the tour's path.");
	await expect.element(paused).toBeVisible();
	expect(getComputedStyle(paused.element()).position).toBe("fixed");
	await animationsSettled(stopEl()!);
	await paused.getByRole("button", { name: "Resume" }).click();
	await expect.element(stop("Add a widget")).toBeVisible();
});

test("End tour from a waiting stop", async () => {
	const { onend } = await starter("chapter2");
	const add = stop("Add a widget");
	await expect.element(add).toBeVisible();
	const button = hook("add-widget")!;
	await expect.poll(() => document.activeElement).toBe(button);
	await expect.poll(() => button.getAttribute("aria-describedby")).toBeTruthy();
	expect(page.getByRole("button", { name: "Next" }).elements()).toHaveLength(0);
	await animationsSettled(stopEl()!);
	await add.getByRole("button", { name: "End tour" }).click();
	await expect.poll(() => onend.mock.calls.length).toBe(1);
	expect(stopEl()).toBeNull();
	expect(button.hasAttribute("data-tour-active")).toBe(false);
	expect(button.hasAttribute("aria-describedby")).toBe(false);
	expect(document.activeElement).toBe(button);
	await expect.poll(() => announcer.text).toBe("Tour ended. You can take it again from Help.");
});

test("opening the Add widget menu moves to Pick a type; closing it pauses, Resume goes back", async () => {
	await starter("chapter2");
	await expect.element(stop("Add a widget")).toBeVisible();
	await animationsSettled(stopEl()!);
	await userEvent.click(hook("add-widget")!);
	await expect.element(stop("Pick a type")).toBeVisible();
	// Closing the menu without choosing leaves the path.
	await userEvent.keyboard("{Escape}");
	const paused = stop("You've left the tour's path.");
	await expect.element(paused).toBeVisible();
	await animationsSettled(stopEl()!);
	await paused.getByRole("button", { name: "Resume" }).click();
	await expect.element(stop("Add a widget")).toBeVisible();
});

test("chapter 2 through the Data Portal marks the portal offer answered", async () => {
	const { platform } = await starter("chapter2");
	await expect.element(stop("Add a widget")).toBeVisible();
	await animationsSettled(stopEl()!);
	await userEvent.click(hook("add-widget")!);
	await expect.element(stop("Pick a type")).toBeVisible();
	await page.getByRole("menuitem", { name: "Chart" }).click();
	await expect.element(stop("The Data Portal"), { timeout: 5000 }).toBeVisible();
	// Leaving the menu for the portal isn't wandering off.
	expect(page.getByText("You've left the tour's path.").elements()).toHaveLength(0);
	await expect.poll(() => platform.tour.read().portalOffer.answered).toBe(true);
	expect(platform.tour.read().chapter2Done).toBe(false);
});

test("a slow Data Portal after picking a type isn't wandering off", async () => {
	await starter("chapter2");
	await expect.element(stop("Add a widget")).toBeVisible();
	await animationsSettled(stopEl()!);
	await userEvent.click(hook("add-widget")!);
	await expect.element(stop("Pick a type")).toBeVisible();
	// Holds the route change well past the pause delay, as a slow chunk load would.
	const unblock = blockNavigation(
		() => new Promise<boolean>((r) => setTimeout(() => r(true), 800))
	);
	try {
		await page.getByRole("menuitem", { name: "Chart" }).click();
		await new Promise((r) => setTimeout(r, 600));
		expect(page.getByText("You've left the tour's path.").elements()).toHaveLength(0);
		await expect.element(stop("The Data Portal"), { timeout: 5000 }).toBeVisible();
		expect(page.getByText("You've left the tour's path.").elements()).toHaveLength(0);
	} finally {
		unblock();
	}
});

test("a quiet end (Save changes at the last stop) leaves focus on the widget the app focused", async () => {
	const chart = {
		id: "w1",
		type: "chart",
		title: null,
		rect: { x: 0, y: 0, w: 4, h: 6 },
		data: { layers: [{ dataset: "air-quality", entryType: "pm25" }] }
	} as unknown as WidgetInstance;
	const { onend } = await tourOn(
		"portal",
		() =>
			navigate("/dashboards/:id/widgets/:widgetId/edit", { params: { id: "d1", widgetId: "w1" } }),
		async (app, platform) => {
			const doc: Dashboard = { ...blankDashboard(new Date()), id: "d1", name: "Home" };
			doc.body = { widgets: [chart] };
			await platform.documents.commit(app.space, {
				docId: "d1",
				baseVersion: null,
				doc,
				entries: []
			});
			await app.index.refresh();
		}
	);
	await expect.element(stop("The Data Portal"), { timeout: 5000 }).toBeVisible();
	for (const name of ["Preview", "When", "Where", "What", "Finish"]) {
		await next();
		await expect.element(stop(name)).toBeVisible();
	}
	// The person presses the real Save changes, as the stop says: back to the widget, focused.
	await page.getByRole("button", { name: "Save changes" }).click();
	await expect.poll(() => onend.mock.calls.length, { timeout: 5000 }).toBe(1);
	const frame = () => document.querySelector('[data-tour-widget="w1"]');
	await expect.poll(() => frame()?.contains(document.activeElement) ?? false).toBe(true);
	// Still there a moment later (nothing moves it to Help afterwards).
	await new Promise((r) => setTimeout(r, 300));
	expect(frame()!.contains(document.activeElement)).toBe(true);
	expect(page.getByText("You've left the tour's path.").elements()).toHaveLength(0);
});
