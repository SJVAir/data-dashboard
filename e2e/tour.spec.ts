/**
 * The welcome tour end to end, on the API fixtures: the offer card and its three-visit limit, chapter
 * 1 and chapter 2 on the starter (desktop and phone), the direct-add ending, wandering off and
 * resuming, the viewer tour and the copy offer, the Data Portal's own card, Help, Escape order, and
 * "Clear browser data" bringing the card back. Every offer starts unanswered here (`tourOffers`).
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test, type DocumentsServer } from "./fixtures";
import {
	CHART_TITLE,
	STARTER_TITLES,
	addToButton,
	dashboardHeading,
	expectNoViolations,
	maria,
	nav,
	openPicker,
	openSharedDoc,
	sharedDoc,
	widgetMenuItem,
	widgetTitles
} from "./helpers";

test.use({ reducedMotion: "reduce", tourOffers: true });

const TOUR_KEY = "sjvair-workspace:tour";

function offer(page: Page, name = "New here?"): Locator {
	return page.getByRole("region", { name, exact: true });
}

/** The tour's open stop (a non-modal dialog named by its heading). */
function stop(page: Page, title?: string): Locator {
	const all = page.locator("[data-tour-stop]");
	return title ? all.filter({ has: page.getByRole("heading", { name: title, exact: true }) }) : all;
}

async function expectStop(page: Page, title: string): Promise<void> {
	await expect(stop(page, title)).toBeVisible();
}

async function next(page: Page, title: string): Promise<void> {
	await stop(page).getByRole("button", { name: "Next", exact: true }).click();
	await expectStop(page, title);
}

/** The stop's target shows (at least its first 40 px) above the phone's stop sheet. */
async function expectTargetAboveSheet(page: Page, title: string): Promise<void> {
	const target = page.locator("[data-tour-active]").first();
	await expect
		.poll(
			async () => {
				const t = await target.boundingBox();
				const s = await stop(page).boundingBox();
				if (!t || !s) return false;
				const shown = Math.min(t.y + t.height, s.y) - Math.max(t.y, 0);
				return shown >= Math.min(t.height, 40) - 1;
			},
			{ message: `the "${title}" target shows above the sheet` }
		)
		.toBe(true);
}

async function startFromOffer(page: Page): Promise<void> {
	await offer(page).getByRole("button", { name: "Start tour" }).click();
	await expectStop(page, "Your dashboard");
}

/**
 * Waits long enough that an offer that was going to show would have: the host shows it after two
 * frames and an idle callback with a 2 s timeout (`TourHost.svelte`). The host exposes nothing to
 * wait on when it decides not to show, so a negative check has to wait out that bound.
 */
async function waitPastOffer(page: Page): Promise<void> {
	await page.waitForTimeout(2500);
}

type Box = { x: number; y: number; width: number; height: number };

/** The two boxes don't overlap (by more than a pixel's rounding). */
function apart(a: Box, b: Box): boolean {
	return (
		a.x + a.width <= b.x + 1 ||
		b.x + b.width <= a.x + 1 ||
		a.y + a.height <= b.y + 1 ||
		b.y + b.height <= a.y + 1
	);
}

async function gotoStarter(page: Page): Promise<void> {
	await page.goto("./");
	await expect(widgetTitles(page)).toHaveText(STARTER_TITLES);
}

async function storedFlags(page: Page): Promise<unknown> {
	return page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "null"), TOUR_KEY);
}

/** Chapter 1's five stops, then Show me: the "Add a widget" stop is up. */
async function chapter1ToShowMe(page: Page): Promise<void> {
	await startFromOffer(page);
	await next(page, "Change place");
	await next(page, "A widget's menu");
	await next(page, "Undo and saving");
	await next(page, "Help is here");
	await stop(page).getByRole("button", { name: "Show me" }).click();
	await expectStop(page, "Add a widget");
}

/** Presses Add widget and picks `type`. */
async function pickType(page: Page, type: string, onPhone = false): Promise<void> {
	await page.getByRole("button", { name: "Add widget" }).click();
	await expectStop(page, "Pick a type");
	// The open menu (in a fixed wrapper, not a bar pinned to the bottom) shows above the sheet.
	if (onPhone) await expectTargetAboveSheet(page, "Pick a type");
	await page.getByRole("menuitem", { name: type, exact: true }).click();
}

test("offers the tour after the starter paints, and No thanks keeps it away after reload", async ({
	page
}) => {
	await gotoStarter(page);
	await expect(offer(page)).toBeVisible();
	await expect(stop(page)).toHaveCount(0);
	await offer(page).getByRole("button", { name: "No thanks" }).click();
	await expect(offer(page)).toBeHidden();
	await page.reload();
	await expect(widgetTitles(page)).toHaveText(STARTER_TITLES);
	await waitPastOffer(page);
	await expect(offer(page)).toHaveCount(0);
});

test("stops offering after 3 ignored visits", async ({ page }) => {
	for (let visit = 1; visit <= 3; visit++) {
		await gotoStarter(page);
		await expect(offer(page)).toBeVisible();
	}
	await gotoStarter(page);
	await waitPastOffer(page);
	await expect(offer(page)).toHaveCount(0);
	expect(await storedFlags(page)).toMatchObject({ dashboardOffer: { answered: true, shown: 3 } });
});

test("chapter 1 then chapter 2 on the starter, and Undo removes the new widget", async ({
	page
}) => {
	await gotoStarter(page);
	await chapter1ToShowMe(page);
	await pickType(page, "Chart");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expectStop(page, "The Data Portal");
	await next(page, "Preview");
	await next(page, "When");
	await next(page, "Where");
	await next(page, "What");
	await next(page, "Add it");
	await addToButton(page).click();
	await expectStop(page, "Your new widget");
	await expect(page.getByText("Saved as your own dashboard")).toBeVisible();
	await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length + 1);
	await stop(page).getByRole("button", { name: "Done" }).click();
	await expect(stop(page)).toHaveCount(0);
	await nav(page).getByRole("button", { name: "Undo", exact: true }).click();
	await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length);
	expect(await storedFlags(page)).toMatchObject({
		dashboardOffer: { answered: true },
		chapter2Done: true
	});
});

test("picking Map in chapter 2 goes into the Data Portal with Show as Map", async ({ page }) => {
	await gotoStarter(page);
	await chapter1ToShowMe(page);
	await pickType(page, "Map");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(page.getByRole("radio", { name: "Map" })).toBeChecked();
	await expectStop(page, "The Data Portal");
});

test("picking Note in chapter 2 ends on the direct-added stop", async ({ page }) => {
	await gotoStarter(page);
	await chapter1ToShowMe(page);
	// Watch for the Added stop while the add runs: it doesn't show until the Note's editor closes.
	await page.evaluate(() => {
		const seen = { stop: false };
		(window as unknown as { tourSeen: typeof seen }).tourSeen = seen;
		new MutationObserver(() => {
			const headings = document.querySelectorAll("[data-tour-stop] h2");
			if ([...headings].some((h) => h.textContent?.trim() === "Added")) seen.stop = true;
		}).observe(document.body, { subtree: true, childList: true, characterData: true });
	});
	await pickType(page, "Note");
	const editor = page.getByRole("dialog", { name: "Edit note" });
	await expect(editor).toBeVisible();
	await expect(stop(page)).toHaveCount(0);
	expect(
		await page.evaluate(() => (window as unknown as { tourSeen: { stop: boolean } }).tourSeen.stop)
	).toBe(false);
	await page.keyboard.press("Escape");
	await expect(editor).toBeHidden();
	await expectStop(page, "Added");
	await expect(stop(page, "Added")).toContainText("This widget is added straight away");
	await expect(stop(page, "Added").getByRole("button", { name: "Try again" })).toBeVisible();
	await stop(page).getByRole("button", { name: "Done" }).click();
	await expect(stop(page)).toHaveCount(0);
});

test("Cancel in the Data Portal pauses the tour, and Resume returns to it", async ({ page }) => {
	await gotoStarter(page);
	await chapter1ToShowMe(page);
	await pickType(page, "Chart");
	await expectStop(page, "The Data Portal");
	await page.getByRole("button", { name: "Cancel", exact: true }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeHidden();
	await expectStop(page, "You've left the tour's path.");
	await stop(page).getByRole("button", { name: "Resume" }).click();
	await expectStop(page, "Add a widget");
});

test("the Data Portal card on /data ends on Add to", async ({ page }) => {
	await page.goto("./data");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(offer(page, "New to the Data Portal?")).toBeVisible();
	await offer(page, "New to the Data Portal?").getByRole("button", { name: "Take a look" }).click();
	await expectStop(page, "The Data Portal");
	await next(page, "Preview");
	await next(page, "When");
	await next(page, "Where");
	await next(page, "What");
	await next(page, "Finish");
	await expect(stop(page, "Finish")).toContainText("Add to");
	await expect(addToButton(page)).toHaveAttribute("data-tour-active", "");
	await stop(page).getByRole("button", { name: "Done" }).click();
	await expect(stop(page)).toHaveCount(0);
});

test("the Data Portal opened on a widget ends on Save", async ({ page }) => {
	await gotoStarter(page);
	await offer(page).getByRole("button", { name: "No thanks" }).click();
	await widgetMenuItem(page, CHART_TITLE, "Open in Data Portal");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await offer(page, "New to the Data Portal?").getByRole("button", { name: "Take a look" }).click();
	await expectStop(page, "The Data Portal");
	await next(page, "Preview");
	await next(page, "When");
	await next(page, "Where");
	await next(page, "What");
	await next(page, "Finish");
	await expect(stop(page, "Finish")).toContainText("Save changes");
});

test("Help, Take the tour from the dashboards list goes home and starts", async ({ page }) => {
	await page.goto("./dashboards");
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	await page.getByRole("button", { name: "Help", exact: true }).click();
	await page.getByRole("menuitem", { name: "Take the tour" }).click();
	await expectStop(page, "Your dashboard");
	await expect(page).toHaveURL(/\/workspace\/(dashboards\/[0-9a-f-]{36})?$/);
	await expect(widgetTitles(page)).toHaveText(STARTER_TITLES);
});

test("Clear browser data brings the card back", async ({ page }) => {
	await gotoStarter(page);
	await offer(page).getByRole("button", { name: "No thanks" }).click();
	await page.goto("./dashboards");
	await page.getByRole("button", { name: "Clear browser data…" }).click();
	const dialog = page.getByRole("dialog", { name: "Clear browser data?" });
	await dialog.getByRole("button", { name: "Clear everything" }).click();
	await expect(dialog).toBeHidden();
	await page.goto("./");
	await expect(widgetTitles(page)).toHaveText(STARTER_TITLES);
	await expect(offer(page)).toBeVisible();
});

test.describe("fullscreen takes the first Escape", () => {
	for (const [size, viewport] of [
		["desktop", { width: 1280, height: 800 }],
		["phone", { width: 390, height: 844 }]
	] as const) {
		test(`then the tour ends (${size})`, async ({ page }) => {
			await page.setViewportSize(viewport);
			await gotoStarter(page);
			await startFromOffer(page);
			await widgetMenuItem(page, STARTER_TITLES[2], "Fullscreen");
			await expect(page.getByRole("button", { name: "Exit fullscreen" })).toBeVisible();
			await page.keyboard.press("Escape");
			await expect(page.getByRole("button", { name: "Exit fullscreen" })).toBeHidden();
			// The tour is still going: it waited while the widget was fullscreen.
			await expectStop(page, "Your dashboard");
			// Escape from the stop ends it (Escape on other controls is theirs).
			await stop(page).getByRole("heading", { name: "Your dashboard" }).focus();
			await page.keyboard.press("Escape");
			await expect(stop(page)).toHaveCount(0);
		});
	}
});

test.describe("the viewer tour", () => {
	test.use({ account: maria });

	async function viewerPage(page: Page, server: DocumentsServer): Promise<Page> {
		const doc = sharedDoc("Field trip", ["Alpha", "Beta"]);
		await openSharedDoc(page, doc);
		await openPicker(page, "Field trip");
		await page.getByRole("menuitem", { name: "Share…" }).click();
		const share = page.getByRole("dialog", { name: "Share dashboard" });
		await share.getByRole("button", { name: "Create link" }).click();
		const link = share.getByRole("textbox", { name: "Live link" });
		await expect(link).toHaveValue(/\/workspace\/shared\/[^/]+$/);
		const url = await link.inputValue();
		const device = await server.newDevice();
		await device.page.goto(url);
		await expect(dashboardHeading(device.page, "Field trip")).toBeVisible();
		await expect(widgetTitles(device.page)).toHaveText(["Alpha", "Beta"]);
		return device.page;
	}

	test("the viewer tour on a share link, then the copy offer after Make a copy", async ({
		page,
		documentsServer
	}) => {
		const viewer = await viewerPage(page, documentsServer);
		await expect(offer(viewer)).toBeVisible();
		await expect(offer(viewer)).toContainText("shared dashboard");
		await offer(viewer).getByRole("button", { name: "Start tour" }).click();
		await expectStop(viewer, "A shared dashboard");
		await next(viewer, "A widget's menu");
		await next(viewer, "Make a copy");
		await next(viewer, "Help is here");
		await stop(viewer).getByRole("button", { name: "Done" }).click();
		await expect(stop(viewer)).toHaveCount(0);

		await viewer.getByRole("button", { name: "Make a copy" }).click();
		await expect(viewer).toHaveURL(/\/workspace\/dashboards\/[0-9a-f-]{36}$/);
		await expect(offer(viewer, "This copy is yours")).toBeVisible();
	});

	test("Make a copy at the Make a copy stop ends the tour quietly and offers chapter 2", async ({
		page,
		documentsServer
	}) => {
		const viewer = await viewerPage(page, documentsServer);
		await offer(viewer).getByRole("button", { name: "Start tour" }).click();
		await expectStop(viewer, "A shared dashboard");
		await next(viewer, "A widget's menu");
		await next(viewer, "Make a copy");
		await viewer.getByRole("button", { name: "Make a copy" }).click();
		await expect(viewer).toHaveURL(/\/workspace\/dashboards\/[0-9a-f-]{36}$/);
		await expect(offer(viewer, "This copy is yours")).toBeVisible();
		await expect(stop(viewer)).toHaveCount(0);
		await expect(viewer.getByText("You've left the tour's path.")).toHaveCount(0);
		await expect(viewer.getByText("Tour ended.", { exact: false })).toHaveCount(0);
		expect(await storedFlags(viewer)).toMatchObject({ dashboardOffer: { answered: true } });
	});
});

test.describe("phone", () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test("stop sheet leaves its target visible, through chapter 1 on the stacked starter", async ({
		page
	}) => {
		await gotoStarter(page);
		await startFromOffer(page);
		const titles = [
			"Your dashboard",
			"Change place",
			"A widget's menu",
			"Undo and saving",
			"Help is here"
		];
		for (const [i, title] of titles.entries()) {
			await expectStop(page, title);
			const target = page.locator("[data-tour-active]").first();
			await expect(target).toHaveCount(1);
			await expect
				.poll(
					async () => {
						const t = await target.boundingBox();
						const s = await stop(page).boundingBox();
						if (!t || !s) return false;
						return t.y >= 0 && t.y + t.height <= s.y + 1 && t.y + t.height <= 844;
					},
					{ message: `the "${title}" target sits above the sheet` }
				)
				.toBe(true);
			if (i < titles.length - 1) await next(page, titles[i + 1]);
		}
		await expect(stop(page).getByRole("button", { name: "Show me" })).toBeVisible();
	});

	test("chapter 1 then chapter 2 on the starter, and Undo removes the new widget", async ({
		page
	}) => {
		await gotoStarter(page);
		await chapter1ToShowMe(page);
		await pickType(page, "Chart", true);
		await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
		await expectStop(page, "The Data Portal");
		// The preview comes right after the intro: below the stacked columns on a phone, it's
		// scrolled up into view, then When is scrolled back to, each clear of the sheet.
		for (const title of ["Preview", "When", "Where", "What"]) {
			await next(page, title);
			await expectTargetAboveSheet(page, title);
		}
		await next(page, "Add it");
		await expect
			.poll(async () => {
				const add = await addToButton(page).boundingBox();
				const s = await stop(page).boundingBox();
				return !!add && !!s && add.y + add.height <= s.y + 1;
			}, "Add to sits above the sheet")
			.toBe(true);
		await addToButton(page).click();
		await expectStop(page, "Your new widget");
		await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length + 1);
		await stop(page).getByRole("button", { name: "Done" }).click();
		await expect(stop(page)).toHaveCount(0);
		await nav(page).getByRole("button", { name: "Undo", exact: true }).click();
		await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length);
	});

	test("the card leaves room to scroll Add widget clear of it", async ({ page }) => {
		await gotoStarter(page);
		await expect(offer(page)).toBeVisible();
		const add = page.getByRole("button", { name: "Add widget" }).last();
		await add.focus();
		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		await expect
			.poll(async () => {
				const a = await add.boundingBox();
				const o = await offer(page).boundingBox();
				return !!a && !!o && a.y + a.height <= o.y + 1;
			}, "Add widget sits above the card")
			.toBe(true);
	});
});

for (const [size, viewport] of [
	["desktop", { width: 1280, height: 800 }],
	["phone", { width: 390, height: 844 }]
] as const) {
	test(`the Data Portal card leaves the action bar reachable (${size})`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.goto("./data");
		await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
		const card = offer(page, "New to the Data Portal?");
		await expect(card).toBeVisible();
		for (const name of ["Cancel", "Download CSV"]) {
			const button = page.getByRole("button", { name, exact: true });
			await expect
				.poll(async () => {
					const b = await button.boundingBox();
					const o = await card.boundingBox();
					return !!b && !!o && apart(b, o);
				}, `${name} is clear of the card`)
				.toBe(true);
		}
		// Focused by keyboard, Add to stays in view and clear of the card, and a click reaches it.
		await addToButton(page).focus();
		const add = await addToButton(page).boundingBox();
		const box = await card.boundingBox();
		expect(add && box && apart(add, box)).toBe(true);
		expect(add!.y + add!.height).toBeLessThanOrEqual(viewport.height + 1);
		await addToButton(page).click({ trial: true });
	});
}

for (const colorScheme of ["light", "dark"] as const) {
	for (const [size, viewport] of [
		["desktop", { width: 1280, height: 800 }],
		["phone", { width: 390, height: 844 }]
	] as const) {
		test.describe(`${colorScheme} mode, ${size}`, () => {
			test.use({ colorScheme, viewport });

			test("the offer card and a stop have no violations", async ({ page }) => {
				await gotoStarter(page);
				await expect(offer(page)).toBeVisible();
				await expectNoViolations(page);
				await startFromOffer(page);
				await expectNoViolations(page);
			});
		});
	}
}
