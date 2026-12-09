import { expect, test } from "./fixtures";
import {
	AIR_QUALITY_SECTION,
	CHART_TITLE,
	DASHBOARD_URL,
	NOTE,
	STARTER_TITLES,
	addWidget,
	dashboardHeading,
	expectNoViolations,
	makeOwnCopy,
	openPicker,
	openSection,
	openTypeOptions,
	shareLinkFor,
	sharedDoc,
	widgetMenuItem,
	widgetTitles
} from "./helpers";

// Motion collapses, so menus and dialogs are fully shown when checked.
test.use({ reducedMotion: "reduce" });

// Every check runs in both modes: light, and dark as the system scheme.
for (const colorScheme of ["light", "dark"] as const) {
	test.describe(`${colorScheme} mode`, () => {
		test.use({ colorScheme });

		test("the starter", async ({ page }) => {
			await page.goto("./");
			await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length);
			await expectNoViolations(page);
		});

		test("a dashboard with widgets", async ({ page }) => {
			await makeOwnCopy(page);
			await expectNoViolations(page);
		});

		test("a Chart and a Data table", async ({ page }) => {
			await page.goto("./");
			await addWidget(page, "Chart");
			await addWidget(page, "Data table");
			// The one just added (the starter has a Chart of its own).
			const chart = page.getByRole("group", { name: "Chart of Fresno County" }).last();
			await expect(chart.getByRole("list", { name: "Series" })).toBeVisible();
			await expect(chart.getByRole("list", { name: "Levels" })).toBeAttached();
			await expect(
				page.getByRole("region", { name: "Data table values" }).getByRole("rowheader")
			).not.toHaveCount(0);
			// With the readout showing.
			await chart.focus();
			await page.keyboard.press("End");
			await expect(chart.locator("[aria-live=polite]")).not.toBeEmpty();
			await expectNoViolations(page);
		});

		test("the Data Portal: a Chart's What, then a Map's (greyed sections and their reasons)", async ({
			page
		}) => {
			await page.goto("data");
			await expect(page.getByRole("group", { name: "Chart of Fresno County" })).toBeVisible();
			// The Map's own settings aren't in a Chart's What at all.
			await expect(page.getByRole("button", { name: "Fill regions by" })).toHaveCount(0);
			await expectNoViolations(page);
			await page.getByRole("radio", { name: "Map" }).click();
			await expect(page.getByRole("button", { name: /^Weather/ })).toBeDisabled();
			await expectNoViolations(page);
			// The Map's options panel, open.
			await openTypeOptions(page, "Map options");
			await expect(page.getByRole("heading", { name: "Points of interest" })).toBeVisible();
			await expectNoViolations(page);
		});

		test("the Data Portal with a What section open", async ({ page }) => {
			await page.goto("data");
			await expect(page.getByRole("group", { name: "Chart of Fresno County" })).toBeVisible();
			await openSection(page, AIR_QUALITY_SECTION);
			await expectNoViolations(page);
		});

		test("a widget's Edit data with a What section open", async ({ page }) => {
			await makeOwnCopy(page);
			await addWidget(page, "Chart");
			await widgetMenuItem(page, CHART_TITLE, "Open in Data Portal", 1);
			await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeFocused();
			await openSection(page, AIR_QUALITY_SECTION);
			await expectNoViolations(page);
		});

		test("an empty dashboard", async ({ page }) => {
			await page.goto("./dashboards");
			await page.getByRole("button", { name: "New blank dashboard" }).click();
			await expect(page).toHaveURL(DASHBOARD_URL);
			await expect(page.getByText("This dashboard is empty.")).toBeVisible();
			await expectNoViolations(page);
		});

		test("the picker open", async ({ page }) => {
			await makeOwnCopy(page);
			await openPicker(page, "My dashboard");
			await expectNoViolations(page);
		});

		test("the context menu open", async ({ page }) => {
			await page.goto("./");
			await page.getByRole("group", { name: NOTE }).click({ button: "right" });
			await expect(page.getByRole("menu")).toBeVisible();
			await expectNoViolations(page);
		});

		test("the rename dialog", async ({ page }) => {
			await page.goto("./");
			await widgetMenuItem(page, NOTE, "Rename widget…");
			await expect(page.getByRole("dialog", { name: "Rename widget" })).toBeVisible();
			await expectNoViolations(page);
		});

		test("the list page", async ({ page }) => {
			await makeOwnCopy(page);
			await page.goto("./dashboards");
			await expect(page.getByRole("heading", { level: 1, name: "Your dashboards" })).toBeVisible();
			await expect(page.getByRole("link", { name: /My dashboard/ })).toBeVisible();
			await expectNoViolations(page);
		});

		test("the Share dialog", async ({ page }) => {
			await makeOwnCopy(page);
			await openPicker(page, "My dashboard");
			await page.getByRole("menuitem", { name: "Share…" }).click();
			const dialog = page.getByRole("dialog", { name: "Share dashboard" });
			await expect(dialog.getByRole("textbox", { name: "Link" })).toBeVisible();
			await expectNoViolations(page);
		});

		test("the /import error page", async ({ page }) => {
			const link = shareLinkFor(sharedDoc("Fresno schools", ["Alpha"]));
			await page.goto(link.slice(0, -12));
			await expect(
				page.getByRole("heading", { level: 1, name: "This link can't be opened." })
			).toBeVisible();
			await expectNoViolations(page);
		});

		test("the existing-copy dialog", async ({ page }) => {
			const link = shareLinkFor(sharedDoc("Fresno schools", ["Alpha"]));
			await page.goto(link);
			await expect(page).toHaveURL(DASHBOARD_URL);
			await page.goto(link);
			const dialog = page.getByRole("dialog");
			await expect(dialog.getByText("You already have a copy of this dashboard")).toBeVisible();
			await expectNoViolations(page);
		});

		test("the list with Recently deleted showing", async ({ page }) => {
			await makeOwnCopy(page);
			await openPicker(page, "My dashboard");
			await page.getByRole("menuitem", { name: "Delete dashboard" }).click();
			const toast = page.getByRole("listitem").filter({ hasText: "Dashboard deleted" });
			await expect(toast).toBeVisible();
			await expect(toast).toBeHidden({ timeout: 15_000 });
			await page.goto("./dashboards#recently-deleted");
			await expect(page.getByRole("heading", { level: 2, name: "Recently deleted" })).toBeVisible();
			await expectNoViolations(page);
		});

		test("the Clear browser data dialog", async ({ page }) => {
			await page.goto("./dashboards");
			await page.getByRole("button", { name: "Clear browser data…" }).click();
			await expect(page.getByRole("dialog", { name: "Clear browser data?" })).toBeVisible();
			await expectNoViolations(page);
		});

		test("the storage popover open", async ({ page }) => {
			await page.goto("./");
			await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length);
			await page.getByRole("button", { name: /Storage status/ }).click();
			await expect(page.getByText("Dashboards are stored in this browser.")).toBeVisible();
			await expectNoViolations(page);
		});

		test("a dashboard with the backup reminder", async ({ page }) => {
			// Storage reads as unprotected in every engine.
			await page.addInitScript(() => {
				if (navigator.storage) navigator.storage.persisted = async () => false;
			});
			await makeOwnCopy(page);
			// A later Pacific day, so the dashboard counts as made on an earlier one.
			await page.clock.setFixedTime(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000));
			await page.goto("./");
			await expect(page.getByRole("status").getByText(/only stored in this browser/)).toBeVisible();
			await expectNoViolations(page);
		});

		test("a dashboard with the reload bar", async ({ page }) => {
			await page.route("**/workspace/version.json", (route) =>
				route.fulfill({
					contentType: "application/json",
					body: JSON.stringify({ buildId: "other" })
				})
			);
			await makeOwnCopy(page);
			await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
			await expect(page.getByText("A new version is available.")).toBeVisible();
			await expectNoViolations(page);
		});
	});
}

test("menus and dialogs don't animate under reduced motion", async ({ page }) => {
	await page.goto("./");
	await widgetMenuItem(page, NOTE, "Rename widget…");
	const dialog = page.getByRole("dialog", { name: "Rename widget" });
	await expect(dialog).toBeVisible();
	const durations = await dialog.evaluate((el) => {
		const overlay = document.querySelector("[data-slot=dialog-overlay]");
		return [el, overlay].map((node) => (node ? getComputedStyle(node).animationDuration : null));
	});
	expect(durations).toEqual(["0s", "0s"]);
});

test("the context menu opens with Shift+F10 on a focused widget title bar", async ({ page }) => {
	await page.goto("./");
	await expect(dashboardHeading(page, "Starter dashboard")).toBeAttached();
	await page.getByRole("group", { name: NOTE }).focus();
	await page.keyboard.press("Shift+F10");
	const menu = page.getByRole("menu");
	await expect(menu).toBeVisible();
	// The first item (the Note's Edit note, ahead of the Move submenu) takes focus.
	await expect(menu.getByRole("menuitem").first()).toHaveAccessibleName("Edit note");
	await expect(menu.getByRole("menuitem", { name: "Edit note", exact: true })).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();
});
