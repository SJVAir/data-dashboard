import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { navigate } from "../../../router";
import { openHowTo } from "$lib/components/dialogs/lazy.svelte";
import { startTour } from "$lib/tour/launch.svelte";
import HelpMenu from "./HelpMenu.svelte";

vi.mock("$lib/tour/launch.svelte", () => ({ startTour: vi.fn(), tourState: { helpRing: false } }));
vi.mock("$lib/components/dialogs/lazy.svelte", async (original) => ({
	...(await original<typeof import("$lib/components/dialogs/lazy.svelte")>()),
	openHowTo: vi.fn()
}));

beforeEach(async () => {
	vi.mocked(startTour).mockClear();
	vi.mocked(openHowTo).mockClear();
	await navigate("/");
});

afterEach(() => document.documentElement.removeAttribute("data-theme"));

async function setup() {
	const platform = createMemoryPlatform();
	const app = await initApp(platform, {
		channel: createMemoryTabHub().channel(),
		tabId: "t1",
		loadSync: null
	});
	await render(HelpMenu, { context: new Map([[APP_CONTEXT_KEY, app]]) });
	await page.getByRole("button", { name: "Help" }).click();
	return { platform };
}

test("Appearance offers Light, Dark, and Match my device, with System checked", async () => {
	await setup();
	await expect.element(page.getByText("Appearance")).toBeVisible();
	await expect.element(page.getByRole("menuitemradio", { name: "Light" })).toBeVisible();
	await expect.element(page.getByRole("menuitemradio", { name: "Dark" })).toBeVisible();
	await expect
		.element(page.getByRole("menuitemradio", { name: "Match my device" }))
		.toHaveAttribute("aria-checked", "true");
});

test("choosing Dark sets data-theme and stores the choice", async () => {
	const { platform } = await setup();
	await page.getByRole("menuitemradio", { name: "Dark" }).click();
	expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
	expect(platform.display.theme()).toBe("dark");
	await expect
		.element(page.getByRole("menuitemradio", { name: "Dark" }))
		.toHaveAttribute("aria-checked", "true");
});

test("a change from another tab updates the checked item and the page", async () => {
	const { platform } = await setup();
	platform.display.setTheme("light");
	await expect
		.element(page.getByRole("menuitemradio", { name: "Light" }))
		.toHaveAttribute("aria-checked", "true");
	expect(document.documentElement.getAttribute("data-theme")).toBe("light");
});

test("the feedback link says it opens in a new tab and shows an icon", async () => {
	await setup();
	const link = page.getByRole("menuitem", { name: "Send feedback (opens in a new tab)" });
	await expect.element(link).toBeVisible();
	expect(link.element().querySelector("svg")).not.toBeNull();
});

test("Help offers the tour, the add-a-widget how-to and How do I… above Appearance", async () => {
	await setup();
	const items = page.getByRole("menuitem");
	await expect.element(items.first()).toHaveTextContent("Take the tour");
	await expect
		.element(page.getByRole("menuitem", { name: "How do I add a widget?" }))
		.toBeVisible();
	await expect.element(page.getByRole("menuitem", { name: "How do I…" })).toBeVisible();
});

test("the items start chapter 1, chapter 2 and open the questions", async () => {
	await setup();
	await page.getByRole("menuitem", { name: "Take the tour" }).click();
	expect(startTour).toHaveBeenLastCalledWith("chapter1");
	await page.getByRole("button", { name: "Help" }).click();
	await page.getByRole("menuitem", { name: "How do I add a widget?" }).click();
	expect(startTour).toHaveBeenLastCalledWith("chapter2");
	await page.getByRole("button", { name: "Help" }).click();
	await page.getByRole("menuitem", { name: "How do I…" }).click();
	expect(openHowTo).toHaveBeenCalledOnce();
});

test("on a share link, Take the tour starts the viewer flow and the add-a-widget item is gone", async () => {
	await navigate("/shared/:token", { params: { token: "abc" } });
	await setup();
	await expect.element(page.getByRole("menuitem", { name: "Take the tour" })).toBeVisible();
	expect(page.getByRole("menuitem", { name: "How do I add a widget?" }).elements()).toHaveLength(0);
	await page.getByRole("menuitem", { name: "Take the tour" }).click();
	expect(startTour).toHaveBeenLastCalledWith("viewer");
});
