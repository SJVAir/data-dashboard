import "../../app.css";
import axe from "axe-core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { commands, page, userEvent } from "vitest/browser";
import { announcer } from "$lib/a11y/announcer.svelte";
import { setPlatform } from "$lib/platform";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp, type AppContext } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { animationsSettled } from "../../test/animations";
import { navigate } from "../../router";
import type { Stop } from "./engine";
import RunnerHarness from "./test-harness/RunnerHarness.svelte";
import StopHarness from "./test-harness/StopHarness.svelte";

declare module "vitest/browser" {
	interface BrowserCommands {
		setReducedMotion: (reduce: boolean | null) => Promise<void>;
	}
}

// The starter's widgets run queries; a client with no adapters keeps them local.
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
	vi.restoreAllMocks();
	document.documentElement.removeAttribute("data-theme");
	await commands.setReducedMotion(null);
	history.replaceState(null, "", originalUrl);
	for (const app of apps.splice(0)) await app.close();
});

const explaining: Stop = {
	id: "x",
	target: "add-widget",
	title: "Your dashboard",
	body: "This is your dashboard. **Undo** takes back any change.",
	waits: false,
	buttons: "nav",
	step: 2,
	total: 5
};
const waiting: Stop = {
	...explaining,
	id: "w",
	title: "Add a widget",
	body: "Press **Add widget**.",
	waits: true,
	step: 1
};

const stopEl = () => document.querySelector<HTMLElement>("[data-tour-stop]");
const target = () => document.querySelector<HTMLElement>('[data-tour="add-widget"]')!;

async function settled() {
	await expect.poll(() => stopEl()).not.toBeNull();
	await animationsSettled(stopEl()!);
}

/** The whole app on the starter (nothing stored) with `flow` running. */
async function starterTour(flow: "chapter1" | "chapter2" = "chapter1") {
	const platform = createMemoryPlatform();
	setPlatform(platform);
	const app = await initApp(platform, {
		channel: createMemoryTabHub().channel(),
		tabId: "t1"
	});
	apps.push(app);
	await navigate("/");
	const onend = vi.fn();
	await render(RunnerHarness, {
		props: { flow, onend },
		context: new Map([[APP_CONTEXT_KEY, app]])
	});
	return { app, onend };
}

test("is a non-modal dialog labelled by its heading", async () => {
	await render(StopHarness, { props: { stop: explaining } });
	await settled();
	const dialog = page.getByRole("dialog", { name: "Your dashboard" });
	await expect.element(dialog).toBeVisible();
	const el = dialog.element();
	expect(el.hasAttribute("aria-modal")).toBe(false);
	const heading = document.getElementById(el.getAttribute("aria-labelledby")!)!;
	expect(heading.textContent?.trim()).toBe("Your dashboard");
	// An explaining stop takes focus to its heading.
	await expect.poll(() => document.activeElement).toBe(heading);
	// Markdown renders as elements, not as raw asterisks.
	expect(el.querySelector("strong")?.textContent).toBe("Undo");
	// The page stays usable: the target can still be pressed.
	await userEvent.click(target());
});

test("shows Step N of M as text", async () => {
	await render(StopHarness, { props: { stop: explaining } });
	await settled();
	await expect.element(page.getByText("Step 2 of 5")).toBeVisible();
});

test("Next and Back move between stops", async () => {
	await starterTour();
	const stop = (name: string) => page.getByRole("dialog", { name });
	await expect.element(stop("Your dashboard")).toBeVisible();
	await expect.element(page.getByText("Step 1 of 5")).toBeVisible();
	// No Back on the first stop.
	expect(page.getByRole("button", { name: "Back" }).elements()).toHaveLength(0);
	await page.getByRole("button", { name: "Next" }).click();
	await expect.element(stop("Change place")).toBeVisible();
	await expect.element(page.getByText("Step 2 of 5")).toBeVisible();
	await page.getByRole("button", { name: "Back" }).click();
	await expect.element(stop("Your dashboard")).toBeVisible();
	await expect.poll(() => document.activeElement?.textContent?.trim()).toBe("Your dashboard");
});

test("Escape ends the tour and returns focus to the target", async () => {
	const { onend } = await starterTour();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	await animationsSettled(stopEl()!);
	const picker = document.querySelector<HTMLElement>('[data-tour="dashboard-picker"]')!;
	expect(picker.hasAttribute("data-tour-active")).toBe(true);
	await userEvent.keyboard("{Escape}");
	await expect.poll(() => onend.mock.calls.length).toBe(1);
	expect(stopEl()).toBeNull();
	expect(document.activeElement).toBe(picker);
	expect(picker.hasAttribute("data-tour-active")).toBe(false);
	await expect.poll(() => announcer.text).toBe("Tour ended. You can take it again from Help.");
});

test("Escape ends the tour on a phone too (the sheet isn't a popover)", async () => {
	await page.viewport(390, 844);
	const { onend } = await starterTour();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	await userEvent.keyboard("{Escape}");
	await expect.poll(() => onend.mock.calls.length).toBe(1);
	expect(stopEl()).toBeNull();
	expect(document.activeElement?.getAttribute("data-tour")).toBe("dashboard-picker");
});

test("Show me starts chapter 2", async () => {
	await starterTour();
	await expect.element(page.getByRole("dialog", { name: "Your dashboard" })).toBeVisible();
	for (let i = 0; i < 4; i++) {
		await animationsSettled(stopEl()!);
		await page.getByRole("button", { name: "Next" }).click();
	}
	await page.getByRole("button", { name: "Show me" }).click();
	await expect.element(page.getByRole("dialog", { name: "Add a widget" })).toBeVisible();
	await expect.poll(() => document.activeElement?.getAttribute("data-tour")).toBe("add-widget");
});

test("a waiting stop focuses its target and describes it", async () => {
	const screen = await render(StopHarness, { props: { stop: waiting } });
	await settled();
	await expect.poll(() => document.activeElement).toBe(target());
	const ids = target().getAttribute("aria-describedby")!.split(" ");
	// The target's own description stays; the stop's body is added.
	expect(ids[0]).toBe("existing-description");
	const body = document.getElementById(ids[1])!;
	expect(stopEl()!.contains(body)).toBe(true);
	expect(body.textContent?.trim()).toBe("Press Add widget.");
	// No Next on a waiting stop.
	expect(page.getByRole("button", { name: "Next" }).elements()).toHaveLength(0);
	await expect.poll(() => announcer.text).toBe("Add a widget. Press Add widget.");
	// The next stop explains: the description goes back to what it was.
	await screen.rerender({ stop: explaining });
	await expect.poll(() => target().getAttribute("aria-describedby")).toBe("existing-description");
});

test("rings the target with the focus token", async () => {
	await render(StopHarness, { props: { stop: explaining } });
	await settled();
	const style = getComputedStyle(target());
	const probe = document.createElement("span");
	probe.style.color = "var(--color-ring)";
	document.body.append(probe);
	const ring = getComputedStyle(probe).color;
	probe.remove();
	expect(style.outlineStyle).toBe("solid");
	expect(style.outlineWidth).toBe("3px");
	expect(style.outlineOffset).toBe("3px");
	expect(style.outlineColor).toBe(ring);
	// No overlay: nothing covers the page but the stop.
	expect(document.elementFromPoint(5, 5)?.closest("[data-tour-stop]")).toBeNull();
});

test("no motion under reduced motion", async () => {
	await commands.setReducedMotion(true);
	const scroll = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
	await render(StopHarness, { props: { stop: explaining } });
	await expect.poll(() => stopEl()).not.toBeNull();
	await expect.poll(() => scroll.mock.calls.length).toBeGreaterThan(0);
	for (const [options] of scroll.mock.calls) {
		expect(options).toMatchObject({ behavior: "auto" });
	}
	// The popover doesn't slide or fade in.
	expect(stopEl()!.getAnimations({ subtree: true })).toEqual([]);
});

test("smooth scrolling without reduced motion", async () => {
	await commands.setReducedMotion(false);
	const scroll = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
	await render(StopHarness, { props: { stop: explaining } });
	await expect.poll(() => scroll.mock.calls.length).toBeGreaterThan(0);
	expect(scroll.mock.calls[0][0]).toMatchObject({ behavior: "smooth" });
});

test("phone width renders a bottom sheet", async () => {
	await page.viewport(390, 844);
	const scroll = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
	await render(StopHarness, { props: { stop: explaining } });
	await settled();
	const sheet = page.getByRole("dialog", { name: "Your dashboard" }).element();
	const rect = sheet.getBoundingClientRect();
	expect(getComputedStyle(sheet).position).toBe("fixed");
	expect(Math.round(rect.bottom)).toBe(window.innerHeight);
	expect(Math.round(rect.width)).toBe(window.innerWidth);
	// No pointer arrow on a sheet.
	expect(sheet.querySelector("[data-arrow]")).toBeNull();
	expect(scroll.mock.calls[0][0]).toMatchObject({ block: "center" });
	// The target is scrolled above the sheet, not under it.
	expect(target().getBoundingClientRect().bottom).toBeLessThanOrEqual(rect.top);
});

test("the paused stop offers Resume and End tour, pinned to Help", async () => {
	const onresume = vi.fn();
	const onend = vi.fn();
	await render(StopHarness, {
		props: { stop: explaining, status: "paused", handlers: { onresume, onend } }
	});
	await settled();
	const dialog = page.getByRole("dialog", { name: "You've left the tour's path." });
	await expect.element(dialog).toBeVisible();
	// Not a target: no ring on Help, and the add button keeps its own ring-less look.
	expect(target().hasAttribute("data-tour-active")).toBe(false);
	await dialog.getByRole("button", { name: "Resume" }).click();
	expect(onresume).toHaveBeenCalledOnce();
	await dialog.getByRole("button", { name: "End tour" }).click();
	expect(onend).toHaveBeenCalledOnce();
});

test("the chapter 2 offer and the direct-added buttons", async () => {
	const onshowme = vi.fn();
	const onnotnow = vi.fn();
	const ontryagain = vi.fn();
	const onnext = vi.fn();
	const screen = await render(StopHarness, {
		props: {
			stop: { ...explaining, buttons: "chapter2-offer" },
			handlers: { onshowme, onnotnow, ontryagain, onnext }
		}
	});
	await settled();
	await expect
		.element(page.getByText("Want to add a widget of your own? The tour can walk you through it."))
		.toBeVisible();
	await page.getByRole("button", { name: "Show me" }).click();
	await page.getByRole("button", { name: "Not now" }).click();
	expect(onshowme).toHaveBeenCalledOnce();
	expect(onnotnow).toHaveBeenCalledOnce();
	await screen.rerender({ stop: { ...explaining, buttons: "direct-added" } });
	await page.getByRole("button", { name: "Try again" }).click();
	await page.getByRole("button", { name: "Done" }).click();
	expect(ontryagain).toHaveBeenCalledOnce();
	expect(onnext).toHaveBeenCalledOnce();
});

test("a stop with nowhere to go shows Done, not Next", async () => {
	const onnext = vi.fn();
	await render(StopHarness, {
		props: { stop: { ...explaining, step: 4, total: 5 }, canNext: false, handlers: { onnext } }
	});
	await settled();
	const dialog = page.getByRole("dialog");
	await expect.element(dialog.getByRole("button", { name: "Next" })).not.toBeInTheDocument();
	await dialog.getByRole("button", { name: "Done" }).click();
	expect(onnext).toHaveBeenCalledOnce();
});

test("with no anchor the paused state is a sheet at any width", async () => {
	const onresume = vi.fn();
	await render(StopHarness, {
		props: { stop: null, status: "paused", noAnchor: true, handlers: { onresume } }
	});
	await settled();
	const sheet = page.getByRole("dialog", { name: "You've left the tour's path." });
	await expect.element(sheet).toBeVisible();
	expect(getComputedStyle(sheet.element()).position).toBe("fixed");
	expect(Math.round(sheet.element().getBoundingClientRect().bottom)).toBe(window.innerHeight);
	await sheet.getByRole("button", { name: "Resume" }).click();
	expect(onresume).toHaveBeenCalledOnce();
});

/** The computed color of a theme token, via a probe element. */
function token(name: string): string {
	const probe = document.createElement("div");
	probe.style.color = `var(${name})`;
	document.body.append(probe);
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}

const linked: Stop = {
	...explaining,
	body: "Press **Undo**. See [the help page](https://example.com/help)."
};

const looks = [
	["popover", 1280, 800, "running"],
	["sheet", 390, 844, "running"],
	["paused popover", 1280, 800, "paused"],
	["paused sheet", 390, 844, "paused"]
] as const;

for (const [label, width, height, status] of looks) {
	test(`the ${label} has the offer card's look: primary fill, highlight edge, compass badge`, async () => {
		await page.viewport(width, height);
		await render(StopHarness, { props: { stop: linked, status } });
		await settled();
		const el = stopEl()!;
		const style = getComputedStyle(el);
		expect(style.backgroundColor).toBe(token("--primary"));
		expect(style.color).toBe(token("--primary-foreground"));
		expect(style.borderTopWidth).toBe("4px");
		expect(style.borderTopColor).toBe(token("--highlight"));
		expect(style.borderBottomWidth).toBe("0px");
		expect(style.borderLeftWidth).toBe("0px");
		// The card's shadow, not the widget card's.
		const probe = document.createElement("div");
		probe.className = "shadow-lifted";
		document.body.append(probe);
		expect(style.boxShadow).toBe(getComputedStyle(probe).boxShadow);
		probe.remove();
		// The badge comes before the title, in the heading's row.
		const badge = el.querySelector<HTMLElement>("[data-tour-badge]")!;
		expect(badge.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
		expect(getComputedStyle(badge).backgroundColor).toBe(token("--offer-badge"));
		expect(badge.getBoundingClientRect().width).toBe(32);
		const heading = el.querySelector("h2")!;
		expect(badge.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		// Everything reads in the fill's foreground: the body, its link and the step count.
		if (status === "running") {
			expect(getComputedStyle(el.querySelector("a")!).color).toBe(token("--primary-foreground"));
			expect(getComputedStyle(page.getByText("Step 2 of 5").element()).color).toBe(
				token("--primary-foreground")
			);
		}
	});
}

test("the pointer arrow matches the edge it touches", async () => {
	await render(StopHarness, { props: { stop: explaining } });
	await settled();
	// Below its target, the arrow sits on the top highlight edge.
	expect(stopEl()!.getAttribute("data-side")).toBe("bottom");
	const arrow = stopEl()!.querySelector<SVGElement>("[data-arrow]")!;
	expect(getComputedStyle(arrow).color).toBe(token("--highlight"));
	// On any other side it touches the fill.
	stopEl()!.setAttribute("data-side", "top");
	expect(getComputedStyle(arrow).color).toBe(token("--primary"));
});

test("the forward button is light, Back and End tour are ghosts on the fill", async () => {
	await render(StopHarness, { props: { stop: explaining } });
	await settled();
	const color = (name: string) => {
		const el = page.getByRole("button", { name }).element();
		return [getComputedStyle(el).backgroundColor, getComputedStyle(el).color];
	};
	expect(color("Next")).toEqual([token("--primary-foreground"), token("--primary")]);
	for (const name of ["Back", "End tour"]) {
		expect(color(name)[1]).toBe(token("--primary-foreground"));
		expect(color(name)[0]).toBe("rgba(0, 0, 0, 0)");
	}
});

for (const theme of ["light", "dark"] as const) {
	test(`a focused button on the fill keeps the focus ring (${theme})`, async () => {
		document.documentElement.setAttribute("data-theme", theme);
		await render(StopHarness, { props: { stop: explaining } });
		await settled();
		// From the focused heading, Tab reaches End tour (keyboard focus, so :focus-visible).
		await userEvent.tab();
		const end = page.getByRole("button", { name: "End tour" }).element();
		expect(document.activeElement).toBe(end);
		const style = getComputedStyle(end);
		expect(style.outlineStyle).toBe("solid");
		expect(style.outlineWidth).toBe("2px");
		expect(style.outlineColor).toBe(token("--ring"));
		// The page-colored edge under it (what carries the contrast on the dark fill).
		expect(style.boxShadow).toContain(token("--ring-edge"));
	});
}

test("each stop has one light primary action; the rest are ghosts", async () => {
	const screen = await render(StopHarness, {
		props: { stop: { ...explaining, buttons: "chapter2-offer" } }
	});
	await settled();
	const bg = (name: string) =>
		getComputedStyle(page.getByRole("button", { name }).element()).backgroundColor;
	const light = token("--primary-foreground");
	const ghost = "rgba(0, 0, 0, 0)";
	/** The stop's buttons that are light (there's exactly one). */
	const lights = () =>
		[...stopEl()!.querySelectorAll("button")].filter(
			(b) => getComputedStyle(b).backgroundColor === light
		);
	expect(bg("Show me")).toBe(light);
	expect(bg("Not now")).toBe(ghost);
	expect(bg("End tour")).toBe(ghost);
	expect(lights()).toHaveLength(1);
	await screen.rerender({ stop: { ...explaining, buttons: "direct-added" } });
	expect(bg("Done")).toBe(light);
	expect(bg("Try again")).toBe(ghost);
	expect(lights()).toHaveLength(1);
	await screen.rerender({ stop: explaining, status: "paused" });
	await expect.element(page.getByRole("button", { name: "Resume" })).toBeVisible();
	expect(bg("Resume")).toBe(light);
	expect(bg("End tour")).toBe(ghost);
	expect(lights()).toHaveLength(1);
});

for (const [theme, width, height] of [
	["light", 1280, 800],
	["dark", 1280, 800],
	["light", 390, 844],
	["dark", 390, 844]
] as const) {
	for (const status of ["running", "paused"] as const) {
		test(`no axe violations on a stop (${theme}, ${width}×${height}, ${status})`, async () => {
			document.documentElement.setAttribute("data-theme", theme);
			await page.viewport(width, height);
			await render(StopHarness, { props: { stop: linked, status } });
			await settled();
			const results = await axe.run(stopEl()!);
			expect(results.violations).toEqual([]);
		});
	}
}
