import "../../app.css";
import { toast } from "svelte-sonner";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";
import { holdFullscreen } from "$lib/layout/fullscreen-view.svelte";
import { setPlatform } from "$lib/platform";
import { createMemoryPlatform } from "$lib/platform/memory";
import { FRESH_TOUR_FLAGS, type TourFlags } from "$lib/platform/types";
import { APP_CONTEXT_KEY, initApp, type AppContext } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import App from "../../App.svelte";
import { navigate } from "../../router";
import { emitTour } from "./signals";
import { resetOfferVisits } from "./launch.svelte";

vi.mock("$lib/shared/remote", () => ({
	sharedRemote: async () => ({ shared: async () => new Promise(() => {}) })
}));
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
beforeEach(async () => {
	await page.viewport(1280, 800);
	resetOfferVisits();
});
const apps: AppContext[] = [];
afterEach(async () => {
	toast.dismiss();
	history.replaceState(null, "", originalUrl);
	for (const app of apps.splice(0)) await app.close();
});

async function open(
	go: () => Promise<unknown>,
	tour: TourFlags = structuredClone(FRESH_TOUR_FLAGS) as TourFlags
) {
	const platform = createMemoryPlatform({ tour });
	setPlatform(platform);
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	apps.push(app);
	await go();
	await render(App, { context: new Map([[APP_CONTEXT_KEY, app]]) });
	return { app, platform };
}

const card = (name: string) => page.getByRole("region", { name });
const dashboardCard = () => card("New here?");

test("offers on the starter after paint", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await expect
		.element(
			dashboardCard().getByText(
				"Take a 2-minute tour of the dashboard and how to add your own widget."
			)
		)
		.toBeVisible();
});

test("counts a visit once per page load", async () => {
	const { platform } = await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await navigate("/dashboards");
	await navigate("/");
	await expect.element(dashboardCard()).toBeVisible();
	expect(platform.tour.read().dashboardOffer.shown).toBe(1);
});

test("No thanks answers it", async () => {
	const { platform } = await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "No thanks" }).click();
	await expect.element(dashboardCard()).not.toBeInTheDocument();
	expect(platform.tour.read().dashboardOffer.answered).toBe(true);
});

test("waits while a toast is showing", async () => {
	toast("Saved");
	await open(() => navigate("/"));
	await expect.element(page.getByText("Saved")).toBeVisible();
	await new Promise((r) => setTimeout(r, 400));
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
	toast.dismiss();
	await expect.element(dashboardCard()).toBeVisible();
});

test("waits while fullscreen", async () => {
	const release = holdFullscreen();
	await open(() => navigate("/"));
	await new Promise((r) => setTimeout(r, 400));
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
	release();
	await expect.element(dashboardCard()).toBeVisible();
});

test("offers the viewer card on a share link", async () => {
	await open(() => navigate("/shared/:token", { params: { token: "abc" } }));
	await expect
		.element(page.getByText("Take a 1-minute tour of this shared dashboard."))
		.toBeVisible();
});

test("offers the portal card on /data", async () => {
	await open(() => navigate("/data"));
	await expect.element(card("New to the Data Portal?")).toBeVisible();
});

test("offers chapter 2 after Make a copy", async () => {
	const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
	tour.dashboardOffer.answered = true;
	await open(() => navigate("/"), tour);
	emitTour({ kind: "copy-made" });
	await navigate("/dashboards/:id", { params: { id: "copy1" } });
	await expect.element(card("This copy is yours")).toBeVisible();
});

test("doesn't offer copyOffer after chapter 2 is done", async () => {
	const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
	tour.dashboardOffer.answered = true;
	tour.chapter2Done = true;
	await open(() => navigate("/"), tour);
	emitTour({ kind: "copy-made" });
	await navigate("/dashboards/:id", { params: { id: "copy1" } });
	await new Promise((r) => setTimeout(r, 600));
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
});

test("the card doesn't take focus", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	expect(document.activeElement?.closest("[data-tour-offer]")).toBeNull();
	// After <main>, so it follows the page in tab order.
	const main = document.querySelector("main")!;
	const offer = document.querySelector("[data-tour-offer]")!;
	expect(main.compareDocumentPosition(offer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("Start tour runs chapter 1 and the card goes", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	await expect.element(dashboardCard()).not.toBeInTheDocument();
});

test("ending the tour answers the dashboard offer", async () => {
	const { platform } = await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	await userEvent.keyboard("{Escape}");
	await expect.poll(() => platform.tour.read().dashboardOffer.answered).toBe(true);
});

test("on a phone the tour sheet sits below the page content", async () => {
	await page.viewport(390, 800);
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	const sheet = document.querySelector("[data-tour-stop]")!;
	const main = document.querySelector("main")!;
	expect(main.compareDocumentPosition(sheet) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	expect(document.querySelector("[data-tour-spacer]")).not.toBeNull();
});
