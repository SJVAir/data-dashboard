/** The "How do I…" list in Help: search, the answers, and the buttons they name. */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	CHART_TITLE,
	STARTER_TITLES,
	expectNoViolations,
	DASHBOARD_URL,
	addToButton,
	NOTE,
	nav,
	renameWidget,
	maria,
	openPicker,
	widgetMenuItem,
	widgetTitles
} from "./helpers";

test.use({ reducedMotion: "reduce", tourOffers: true });

async function openList(page: Page) {
	await page.goto("./");
	await expect(widgetTitles(page)).toHaveText(STARTER_TITLES);
	await page.getByRole("button", { name: "Help", exact: true }).click();
	await page.getByRole("menuitem", { name: "How do I…" }).click();
	const dialog = page.getByRole("dialog", { name: "How do I…" });
	await expect(dialog).toBeVisible();
	return dialog;
}

test("searching 'spreadsheet' leaves only the CSV question", async ({ page }) => {
	const dialog = await openList(page);
	await dialog.getByRole("searchbox", { name: "Search questions" }).fill("spreadsheet");
	const questions = dialog.locator("button[aria-expanded]");
	await expect(questions).toHaveCount(1);
	await expect(questions).toHaveText("Get the data as a spreadsheet");
	await questions.click();
	await expect(dialog.getByText("Download data (CSV)")).toBeVisible();
	await expect(dialog.getByText("Download CSV")).toBeVisible();
	await expect(dialog.getByText("Data Portal", { exact: true })).toBeVisible();
});

test("the add-a-widget answer starts chapter 2 with Show me", async ({ page }) => {
	const dialog = await openList(page);
	await dialog.getByRole("button", { name: "Add a widget", exact: true }).click();
	await dialog.getByRole("button", { name: "Show me" }).click();
	await expect(page.locator("[data-tour-stop]").getByRole("heading")).toHaveText("Add a widget");
});

/** The names of the controls on the page right now (buttons, links, menu items, switches). */
async function controlNames(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const names: string[] = [];
		const selector =
			"button, a, [role=menuitem], [role=menuitemradio], [role=switch], [role=checkbox], [role=tab]";
		for (const el of document.querySelectorAll(selector)) {
			if (el.closest("[data-how-to]")) continue;
			const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
			if (text) names.push(text);
			const label = el.getAttribute("aria-label");
			if (label) names.push(label);
		}
		return names;
	});
}

/** Every bold name in every answer, opening each question in turn. */
async function renderedNames(dialog: Locator): Promise<string[]> {
	const triggers = dialog.locator("h4 button");
	const count = await triggers.count();
	expect(count).toBe(14);
	const names = new Set<string>();
	for (let i = 0; i < count; i++) {
		await triggers.nth(i).click();
		for (const bold of await dialog.locator("strong").allTextContents()) names.add(bold.trim());
	}
	return [...names];
}

test.describe("the buttons the answers name", () => {
	test.use({ account: maria });

	test("every bold name in every answer is on a page or menu it names", async ({
		page,
		documentsServer
	}) => {
		const dialog = await openList(page);
		const wanted = await renderedNames(dialog);
		expect(wanted.length).toBeGreaterThan(20);
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();

		const found = new Set<string>();
		const collect = async () => {
			for (const name of await controlNames(page)) found.add(name);
		};
		const closeMenu = async () => {
			await page.keyboard.press("Escape");
			await expect(page.getByRole("menu")).toHaveCount(0);
		};

		// The starter: the page itself, its dashboard picker and a widget's menu.
		await collect();
		await openPicker(page, "Starter dashboard");
		await collect();
		await closeMenu();
		// A chart's menu, and a calendar's: only a widget with data to download offers Download data.
		for (const title of [CHART_TITLE, STARTER_TITLES[6]]) {
			await page.getByRole("button", { name: `Actions for ${title}`, exact: true }).click();
			await collect();
			await closeMenu();
		}

		// The person's own copy: the dashboard's ⋯ menu, its Share dialog, and the Data Portal opened
		// on a widget (Save changes).
		await renameWidget(page, NOTE, "My first widget");
		await expect(page).toHaveURL(DASHBOARD_URL);
		await expect(nav(page).getByText("Saved to your account", { exact: true })).toBeVisible();
		await page.getByRole("button", { name: "Dashboard actions" }).click();
		await collect();
		await closeMenu();
		await openPicker(
			page,
			(await page.getByRole("heading", { level: 1 }).first().textContent())!.trim()
		);
		await page.getByRole("menuitem", { name: "Share…" }).click();
		const share = page.getByRole("dialog", { name: "Share dashboard" });
		await expect(share).toBeVisible();
		await collect();
		await share.getByRole("button", { name: "Create link" }).click();
		const link = share.getByRole("textbox", { name: "Live link" });
		await expect(link).toHaveValue(/\/shared\//);
		const url = await link.inputValue();
		await page.keyboard.press("Escape");
		await expect(share).toBeHidden();
		// What someone with the live link sees (Make a copy).
		const viewer = await documentsServer.newDevice();
		viewer.account.set(null);
		await viewer.page.goto(url);
		await expect(viewer.page.getByRole("button", { name: "Make a copy" })).toBeVisible();
		for (const name of await controlNames(viewer.page)) found.add(name);

		await widgetMenuItem(page, CHART_TITLE, "Open in Data Portal");
		await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
		await collect();
		await page.goto("./data");
		await expect(addToButton(page)).toBeVisible();
		await collect();

		// Deleting the copy: the picker's Recently deleted, and its Restore.
		await page.goBack();
		await page.goBack();
		const dashboard = page.url();
		expect(dashboard).toMatch(DASHBOARD_URL);
		await openPicker(
			page,
			(await page.getByRole("heading", { level: 1 }).first().textContent())!.trim()
		);
		await page.getByRole("menuitem", { name: "Delete dashboard" }).click();
		await expect(page.getByRole("listitem").filter({ hasText: "Dashboard deleted" })).toBeVisible();
		await expect(page).not.toHaveURL(dashboard);
		await openPicker(
			page,
			(await page.getByRole("heading", { level: 1 }).first().textContent())!.trim()
		);
		await collect();
		await page.getByRole("menuitem", { name: /^Recently deleted/ }).click();
		await expect(page.getByRole("button", { name: /^Restore / })).toBeVisible();
		await collect();

		// A name matches a control with the same text, or one that continues it ("Recently deleted
		// (1)", "Restore {dashboard}"); a name ending in "…" stands for a variable end ("Add to …").
		const shown = [...found];
		const isShown = (name: string) => {
			const stem = name.replace(/\s*…$/, name.endsWith(" …") ? " " : "…");
			return shown.some(
				(control) =>
					control === name ||
					(name.endsWith(" …") && control.startsWith(stem) && control.length > stem.length) ||
					(control.startsWith(name) && /^[\s(]/.test(control.slice(name.length)))
			);
		};
		const missing = wanted.filter((name) => !isShown(name));
		expect(missing, "bold names in answers that no page or menu shows").toEqual([]);
	});
});

for (const colorScheme of ["light", "dark"] as const) {
	for (const [size, viewport] of [
		["desktop", { width: 1280, height: 800 }],
		["phone", { width: 390, height: 844 }]
	] as const) {
		test.describe(`${colorScheme} mode, ${size}`, () => {
			test.use({ colorScheme, viewport });

			test("the list, with an answer open, has no violations", async ({ page }) => {
				const dialog = await openList(page);
				await dialog.getByRole("button", { name: "Add a widget" }).click();
				await expect(dialog.getByRole("button", { name: "Show me" })).toBeVisible();
				await expectNoViolations(page);
			});
		});
	}
}

test("Help, How do I add a widget? starts chapter 2 on the dashboard", async ({ page }) => {
	await page.goto("./");
	await expect(widgetTitles(page)).toHaveText(STARTER_TITLES);
	await page.getByRole("button", { name: "Help", exact: true }).click();
	await page.getByRole("menuitem", { name: "How do I add a widget?" }).click();
	const stop = page.locator("[data-tour-stop]");
	await expect(stop.getByRole("heading", { name: "Add a widget", exact: true })).toBeVisible();
	await expect(page.getByRole("button", { name: "Add widget" })).toHaveAttribute(
		"data-tour-active",
		""
	);
});
