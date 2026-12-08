/** The "How do I…" list in Help: search, the answers, and the buttons they name. */
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { STARTER_TITLES, expectNoViolations, widgetTitles } from "./helpers";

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

test("the buttons the answers name exist on the page they name", async ({ page }) => {
	const dialog = await openList(page);
	const questions = [
		"Add a widget",
		"Change what a widget shows",
		"Move, resize or rename widgets"
	];
	const named: string[] = [];
	for (const q of questions) {
		await dialog.getByRole("button", { name: q, exact: true }).click();
		const bold = await dialog.locator("strong").allTextContents();
		named.push(...bold);
	}
	expect(named).toEqual(expect.arrayContaining(["Add widget", "Open in Data Portal"]));
	await page.keyboard.press("Escape");
	await expect(dialog).toBeHidden();
	// The names, as the page shows them: the Add widget button, and a widget's menu items.
	await expect(page.getByRole("button", { name: "Add widget" })).toBeVisible();
	await page.getByRole("button", { name: `Actions for ${STARTER_TITLES[2]}`, exact: true }).click();
	for (const item of ["Open in Data Portal", "Move", "Size", "Rename widget…"]) {
		await expect(page.getByRole("menuitem", { name: item, exact: false }).first()).toBeVisible();
	}
});

test("the list has no violations", async ({ page }) => {
	const dialog = await openList(page);
	await expect(dialog).toBeVisible();
	await expectNoViolations(page);
});
