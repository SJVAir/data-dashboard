import "../../app.css";
import { blockNavigation } from "sv-router";
import { toast } from "svelte-sonner";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { commands, page, userEvent } from "vitest/browser";
import { ANNOUNCE_GAP_MS, announce, announcer } from "$lib/a11y/announcer.svelte";
import { holdFullscreen } from "$lib/layout/fullscreen-view.svelte";
import type { Dashboard } from "$lib/documents/schema";
import { setPlatform } from "$lib/platform";
import { createMemoryPlatform, type MemoryPlatform } from "$lib/platform/memory";
import { FRESH_TOUR_FLAGS, type TourFlags } from "$lib/platform/types";
import { blankDashboard } from "$lib/starter/starter";
import { APP_CONTEXT_KEY, initApp, type AppContext } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { saveFields } from "$lib/sync/merge";
import type { RemoteDocuments } from "$lib/sync/remote";
import { createFakeRemote } from "$lib/sync/remote-fake";
import { makeDoc } from "$lib/sync/test-support";
import App from "../../App.svelte";
import { navigate } from "../../router";
import { emitTour } from "./signals";
import { resetOfferVisits, startTour, tourState } from "./launch.svelte";

// A share link never loads unless a test publishes one on `mocked.remote`.
const mocked = vi.hoisted(() => ({ remote: null as RemoteDocuments | null }));
vi.mock("$lib/shared/remote", () => ({
	sharedRemote: async () => mocked.remote ?? { shared: async () => new Promise(() => {}) }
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

declare module "vitest/browser" {
	interface BrowserCommands {
		setReducedMotion: (reduce: boolean | null) => Promise<void>;
	}
}

const originalUrl = location.href;
beforeEach(async () => {
	await page.viewport(1280, 800);
	resetOfferVisits();
	mocked.remote = null;
});
const apps: AppContext[] = [];
afterEach(async () => {
	toast.dismiss();
	history.replaceState(null, "", originalUrl);
	for (const app of apps.splice(0)) await app.close();
});

async function open(
	go: () => Promise<unknown>,
	tour: TourFlags = structuredClone(FRESH_TOUR_FLAGS) as TourFlags,
	seed?: (app: AppContext, platform: MemoryPlatform) => Promise<void>
) {
	const platform = createMemoryPlatform({ tour });
	setPlatform(platform);
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	apps.push(app);
	await seed?.(app, platform);
	await go();
	await render(App, { context: new Map([[APP_CONTEXT_KEY, app]]) });
	return { app, platform };
}

/** Stores a dashboard of the person's own with id `id`. */
function seedDashboard(id: string) {
	return async (app: AppContext, platform: MemoryPlatform) => {
		const doc: Dashboard = { ...blankDashboard(new Date()), id, name: "Mine" };
		await platform.documents.commit(app.space, { docId: id, baseVersion: null, doc, entries: [] });
		await app.index.refresh();
	};
}

/** Publishes a dashboard on a fake server and returns its share link's token. */
async function shareLink(): Promise<string> {
	const fake = createFakeRemote({ accountId: "owner" });
	const doc = makeDoc("s1");
	await fake.save(doc.id, {
		...saveFields(doc),
		baseVersion: null,
		changes: [],
		accountId: "owner",
		buildId: "owner-build",
		snapshot: null
	});
	const token = await fake.share(doc.id);
	fake.signedInAs = null;
	mocked.remote = fake;
	return token;
}

const card = (name: string) => page.getByRole("region", { name });
/** Past the host's paint-then-idle wait (2 s at most), for checks that no card shows. */
const waitPastOffer = () => new Promise((r) => setTimeout(r, 2300));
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
	const token = await shareLink();
	await open(() => navigate("/shared/:token", { params: { token } }));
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
	await open(() => navigate("/"), tour, seedDashboard("copy1"));
	emitTour({ kind: "copy-made" });
	await navigate("/dashboards/:id", { params: { id: "copy1" } });
	await expect.element(card("This copy is yours")).toBeVisible();
});

test("doesn't offer copyOffer after chapter 2 is done", async () => {
	const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
	tour.dashboardOffer.answered = true;
	tour.chapter2Done = true;
	await open(() => navigate("/"), tour, seedDashboard("copy1"));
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

test("an answered card stays gone after a toast comes and goes", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "No thanks" }).click();
	await expect.element(dashboardCard()).not.toBeInTheDocument();
	toast("Saved");
	await expect.element(page.getByText("Saved")).toBeVisible();
	toast.dismiss();
	await expect.poll(() => document.querySelector("[data-sonner-toast]")).toBeNull();
	await new Promise((r) => setTimeout(r, 400));
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
});

test("the card stays gone after a tour ends", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	await userEvent.keyboard("{Escape}");
	await expect
		.element(page.getByRole("dialog", { name: "Your dashboard" }))
		.not.toBeInTheDocument();
	await new Promise((r) => setTimeout(r, 600));
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
});

test("the viewer card's button is Start tour", async () => {
	const token = await shareLink();
	await open(() => navigate("/shared/:token", { params: { token } }));
	await expect.element(card("New here?").getByRole("button", { name: "Start tour" })).toBeVisible();
});

test("the portal card's button is Take a look and runs the portal flow", async () => {
	const { platform } = await open(() => navigate("/data"));
	await expect.element(card("New to the Data Portal?")).toBeVisible();
	await page.getByRole("button", { name: "Take a look" }).click();
	await expect.element(card("New to the Data Portal?")).not.toBeInTheDocument();
	expect(platform.tour.read().portalOffer.answered).toBe(true);
	await expect.element(page.getByRole("dialog")).toBeVisible();
});

test("the close button answers the card", async () => {
	const { platform } = await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await dashboardCard().getByRole("button", { name: "Close" }).click();
	await expect.element(dashboardCard()).not.toBeInTheDocument();
	expect(platform.tour.read().dashboardOffer.answered).toBe(true);
});

test("the copy card starts chapter 2", async () => {
	const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
	tour.dashboardOffer.answered = true;
	await open(() => navigate("/"), tour, seedDashboard("copy1"));
	emitTour({ kind: "copy-made" });
	await navigate("/dashboards/:id", { params: { id: "copy1" } });
	await expect.element(card("This copy is yours")).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	expect(tourState.running).toBe("chapter2");
});

test("Help-style start from another page goes home first", async () => {
	await open(() => navigate("/dashboards"), structuredClone(FRESH_TOUR_FLAGS) as TourFlags);
	startTour("chapter1");
	await expect.poll(() => location.pathname).toBe("/workspace/");
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
});

test("a start from another page whose leaving is refused (Keep editing) starts nothing", async () => {
	await open(() => navigate("/dashboards"), structuredClone(FRESH_TOUR_FLAGS) as TourFlags);
	const unblock = blockNavigation(() => false);
	try {
		startTour("chapter1");
		await new Promise((r) => setTimeout(r, 200));
		expect(location.pathname).toBe("/workspace/dashboards");
		expect(tourState.running).toBeNull();
	} finally {
		unblock();
	}
});

test("the card is announced once, not again when it comes back", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await expect
		.poll(() => announcer.text)
		.toBe("New here? Take a 2-minute tour of the dashboard and how to add your own widget.");
	announce("marker");
	await new Promise((r) => setTimeout(r, ANNOUNCE_GAP_MS + 100));
	const release = holdFullscreen();
	await expect.element(dashboardCard()).not.toBeInTheDocument();
	release();
	await expect.element(dashboardCard()).toBeVisible();
	await new Promise((r) => setTimeout(r, ANNOUNCE_GAP_MS + 200));
	expect(announcer.text).toBe("marker");
});

test("the card stops after three visits", async () => {
	const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
	tour.dashboardOffer.shown = 2;
	const { platform } = await open(() => navigate("/"), tour);
	await expect.element(dashboardCard()).toBeVisible();
	expect(platform.tour.read().dashboardOffer).toEqual({ answered: true, shown: 3 });
});

test("on a phone the tour sheet doesn't cover the page's last control", async () => {
	await page.viewport(390, 800);
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	const sheet = document.querySelector("[data-tour-stop]")!.getBoundingClientRect();
	const spacer = document.querySelector("[data-tour-spacer]")!.getBoundingClientRect();
	// The spacer reserves the sheet's height at the end of the page, so scrolling to the bottom
	// brings the last content above the sheet.
	expect(spacer.height).toBeGreaterThanOrEqual(sheet.height - 1);
	window.scrollTo(0, document.documentElement.scrollHeight);
	const main = document.querySelector("main")!.getBoundingClientRect();
	expect(main.bottom).toBeLessThanOrEqual(
		document.querySelector("[data-tour-stop]")!.getBoundingClientRect().top + 1
	);
});

/** Whether two boxes overlap (by more than a pixel's rounding). */
function overlaps(a: DOMRect, b: DOMRect): boolean {
	return (
		a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
	);
}

for (const [label, width, height] of [
	["desktop", 1280, 800],
	["phone", 390, 844]
] as const) {
	test(`the Data Portal card leaves the action bar uncovered (${label})`, async () => {
		await page.viewport(width, height);
		await open(() => navigate("/data"));
		await expect.element(card("New to the Data Portal?")).toBeVisible();
		const offer = document.querySelector("[data-tour-offer]")!;
		const add = document.querySelector<HTMLElement>('[data-tour="portal-add"]')!;
		const bar = add.parentElement!;
		await expect
			.poll(() => overlaps(offer.getBoundingClientRect(), bar.getBoundingClientRect()))
			.toBe(false);
		for (const button of bar.querySelectorAll("button")) {
			expect(overlaps(offer.getBoundingClientRect(), button.getBoundingClientRect())).toBe(false);
		}
		// Add to takes the keyboard and stays in view.
		add.focus();
		const box = add.getBoundingClientRect();
		expect(box.bottom).toBeLessThanOrEqual(window.innerHeight + 1);
		expect(overlaps(offer.getBoundingClientRect(), box)).toBe(false);
	});
}

test("on a phone the card leaves room to scroll Add widget clear of it", async () => {
	await page.viewport(390, 844);
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	const offer = document.querySelector("[data-tour-offer]")!;
	window.scrollTo(0, document.documentElement.scrollHeight);
	const buttons = [...document.querySelectorAll<HTMLElement>('[data-tour="add-widget"]')];
	const last = buttons.at(-1)!;
	await expect
		.poll(() => last.getBoundingClientRect().bottom)
		.toBeLessThanOrEqual(offer.getBoundingClientRect().top + 1);
});

test("a toast that comes while the card shows sits above it, and the card stays", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	const offer = document.querySelector("[data-tour-offer]")!;
	page.getByRole("button", { name: "Start tour" }).element().focus();
	toast("Saved");
	await expect.element(page.getByText("Saved")).toBeVisible();
	await new Promise((r) => setTimeout(r, 400));
	await expect.element(dashboardCard()).toBeVisible();
	expect(document.activeElement?.textContent?.trim()).toBe("Start tour");
	const shown = document.querySelector("[data-sonner-toast]")!;
	await expect
		.poll(() => overlaps(offer.getBoundingClientRect(), shown.getBoundingClientRect()))
		.toBe(false);
});

test("no card on a dashboard that isn't found", async () => {
	await open(() => navigate("/dashboards/:id", { params: { id: "nope" } }));
	await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
	await waitPastOffer();
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
});

test("no card on a read-only dashboard", async () => {
	await open(
		() => navigate("/dashboards/:id", { params: { id: "d1" } }),
		undefined,
		async (app, platform) => {
			await seedDashboard("d1")(app, platform);
			(await app.sessions.get("d1"))!.readOnly = "newer";
		}
	);
	await waitPastOffer();
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
});

test("no card on a share link that doesn't load", async () => {
	await open(() => navigate("/shared/:token", { params: { token: "abc" } }));
	await waitPastOffer();
	expect(document.querySelector("[data-tour-offer]")).toBeNull();
});

test("the card on your own dashboard", async () => {
	await open(
		() => navigate("/dashboards/:id", { params: { id: "d1" } }),
		undefined,
		seedDashboard("d1")
	);
	await expect.element(dashboardCard()).toBeVisible();
});

test("answering writes over the stored flags, not a copy read at load", async () => {
	const { platform } = await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	// Another tab answers the Data Portal's card meanwhile.
	const other = platform.tour.read();
	platform.tour.write({ ...other, portalOffer: { answered: true, shown: 1 } });
	await page.getByRole("button", { name: "No thanks" }).click();
	expect(platform.tour.read().portalOffer).toEqual({ answered: true, shown: 1 });
	expect(platform.tour.read().dashboardOffer.answered).toBe(true);
});

test("Clear browser data without a reload brings the card back", async () => {
	const { app, platform } = await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "No thanks" }).click();
	await expect.element(dashboardCard()).not.toBeInTheDocument();
	await platform.reset.clearAll();
	await app.resetAfterClear();
	await expect.element(dashboardCard()).toBeVisible();
	expect(platform.tour.read().dashboardOffer.answered).toBe(false);
});

/** The host's page watchers (its MutationObserver, told to watch only `data-state`), live now. */
function watchHostObservers() {
	const live = new Set<MutationObserver>();
	const { observe, disconnect } = MutationObserver.prototype;
	const observeSpy = vi.spyOn(MutationObserver.prototype, "observe").mockImplementation(function (
		this: MutationObserver,
		target,
		options
	) {
		if (options?.attributeFilter?.join() === "data-state") live.add(this);
		observe.call(this, target, options);
	});
	const disconnectSpy = vi
		.spyOn(MutationObserver.prototype, "disconnect")
		.mockImplementation(function (this: MutationObserver) {
			live.delete(this);
			disconnect.call(this);
		});
	return {
		live,
		restore() {
			observeSpy.mockRestore();
			disconnectSpy.mockRestore();
		}
	};
}

test("stops watching the page once no offer can be made, and starts again after a reset", async () => {
	const watched = watchHostObservers();
	try {
		const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
		tour.portalOffer.answered = true;
		tour.copyOffer.answered = true;
		const { app, platform } = await open(() => navigate("/"), tour);
		await expect.element(dashboardCard()).toBeVisible();
		expect(watched.live.size).toBe(1);
		await page.getByRole("button", { name: "No thanks" }).click();
		await expect.poll(() => watched.live.size).toBe(0);
		await platform.reset.clearAll();
		await app.resetAfterClear();
		await expect.poll(() => watched.live.size).toBe(1);
	} finally {
		watched.restore();
	}
});

const helpButton = () => document.querySelector('[data-tour="help"]')!;

test("No thanks rings Help once and says where the tour lives; the ring then goes", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
	try {
		await page.getByRole("button", { name: "No thanks" }).click();
		await vi.advanceTimersByTimeAsync(0);
		expect(helpButton().hasAttribute("data-help-ring")).toBe(true);
		await vi.advanceTimersByTimeAsync(1900);
		expect(helpButton().hasAttribute("data-help-ring")).toBe(true);
		await vi.advanceTimersByTimeAsync(200);
		expect(helpButton().hasAttribute("data-help-ring")).toBe(false);
	} finally {
		vi.useRealTimers();
	}
	await expect.poll(() => announcer.text).toBe("You can take the tour any time from Help.");
});

test("a second dismissal within the window restarts the ring", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
	try {
		await page.getByRole("button", { name: "No thanks" }).click();
		await vi.advanceTimersByTimeAsync(0);
		expect(helpButton().hasAttribute("data-help-ring")).toBe(true);
		// The Data Portal's card comes next; its No thanks is the second dismissal.
		await navigate("/data");
		let elapsed = 0;
		while (!document.querySelector("[data-tour-offer]") && elapsed < 1000) {
			await vi.advanceTimersByTimeAsync(50);
			elapsed += 50;
		}
		await vi.advanceTimersByTimeAsync(600);
		elapsed += 600;
		await page.getByRole("button", { name: "No thanks" }).click();
		await vi.advanceTimersByTimeAsync(0);
		// Past the first press's 2 s (it started `elapsed` ms before the second), still ringed.
		await vi.advanceTimersByTimeAsync(2000 - elapsed + 100);
		expect(helpButton().hasAttribute("data-help-ring")).toBe(true);
		await vi.advanceTimersByTimeAsync(elapsed);
		expect(helpButton().hasAttribute("data-help-ring")).toBe(false);
	} finally {
		vi.useRealTimers();
	}
});

test("the close button rings Help too", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await dashboardCard().getByRole("button", { name: "Close" }).click();
	expect(helpButton().hasAttribute("data-help-ring")).toBe(true);
});

test("Start tour doesn't ring Help", async () => {
	await open(() => navigate("/"));
	await expect.element(dashboardCard()).toBeVisible();
	await page.getByRole("button", { name: "Start tour" }).click();
	expect(helpButton().hasAttribute("data-help-ring")).toBe(false);
	await expect.poll(() => announcer.text).not.toMatch(/any time from/);
});

test("the third visit's automatic answer doesn't ring Help", async () => {
	const tour = structuredClone(FRESH_TOUR_FLAGS) as TourFlags;
	tour.dashboardOffer.shown = 2;
	await open(() => navigate("/"), tour);
	await expect.element(dashboardCard()).toBeVisible();
	expect(helpButton().hasAttribute("data-help-ring")).toBe(false);
});

test("under reduced motion the ring shows without animating", async () => {
	await commands.setReducedMotion(true);
	try {
		await open(() => navigate("/"));
		await expect.element(dashboardCard()).toBeVisible();
		await page.getByRole("button", { name: "No thanks" }).click();
		expect(helpButton().hasAttribute("data-help-ring")).toBe(true);
		const style = getComputedStyle(helpButton());
		expect(style.animationName).toBe("none");
		expect(style.outlineStyle).toBe("solid");
		expect(style.outlineWidth).toBe("3px");
	} finally {
		await commands.setReducedMotion(null);
	}
});
