/**
 * The Healthy Places Index on a Map, end to end (HPI spec 2): the Data Portal's HPI section turns
 * it on with a field and the outline, and the Map shades the tracts and lists both in its legend.
 * HPI's meta, values, catalog entry and tract shapes come from `routeMapHPI` (the server's shapes).
 * Firefox in Playwright's container has no WebGL, so the map itself (its legend) is checked only
 * where WebGL exists; the Data Portal and the saved choices are checked everywhere.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	addToButton,
	expectSaved,
	hasWebGL,
	newBlankDashboard,
	openSection,
	widgetMenuItem,
	widgetTitles
} from "./helpers";
import { routeMapHPI, routeMapMeta } from "./map-data-server";

test.use({ reducedMotion: "reduce" });

const SECTION = /^Healthy Places Index/;
const SWITCH = "Show Healthy Places Index";
const OUTLINE = "Outline the least healthy 25%";
const PM25 = "Fine particles (PM2.5)";
const MAP = "PM2.5 map · Fresno County";
/** The outline's one level (meta's `outline` scale). */
const OUTLINE_LEVEL = "Least healthy 25% of California tracts";

let fields: string[];

test.beforeEach(async ({ context }) => {
	await routeMapMeta(context);
	fields = await routeMapHPI(context);
});

function picker(page: Page): Locator {
	return page.getByRole("button", { name: /^Shade tracts by/ });
}

/** Turns HPI on in the open Data Portal, shades by PM2.5 and ticks the outline. */
async function turnOnHPI(page: Page): Promise<void> {
	await openSection(page, SECTION);
	const on = page.getByRole("switch", { name: SWITCH });
	await expect(on).not.toBeChecked();
	await on.click();
	await expect(on).toBeChecked();
	// On, it starts on the overall score with no outline.
	await expect(picker(page)).toHaveAccessibleName("Shade tracts by Healthy Places Index score");
	await picker(page).click();
	const listbox = page.getByRole("listbox");
	// Meta's groups, in order, each with its screen-reader name.
	for (const name of ["Overall", "Clean environment", "About the people"]) {
		await expect(listbox.getByRole("group", { name })).toBeAttached();
	}
	await listbox.getByRole("option", { name: PM25, exact: true }).click();
	await expect(picker(page)).toHaveAccessibleName(`Shade tracts by ${PM25}`);
	const outline = page.getByRole("checkbox", { name: OUTLINE });
	await expect(outline).not.toBeChecked();
	await outline.check();
}

test("a Map with HPI from the Data Portal shades by the chosen field and outlines the least healthy", async ({
	page
}) => {
	await newBlankDashboard(page);
	await page.getByRole("button", { name: "Add widget" }).click();
	await page.getByRole("menuitem", { name: "Map", exact: true }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(page.getByRole("radio", { name: "Map" })).toBeChecked();
	await turnOnHPI(page);
	await addToButton(page).click();
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeHidden();
	await expect(widgetTitles(page)).toHaveText([MAP]);
	await expectSaved(page);

	if (await hasWebGL(page)) {
		const map = page.getByRole("region", { name: MAP, exact: true });
		const toggle = map.getByRole("button", { name: "Legend", exact: true });
		if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
		const legend = map.getByRole("region", { name: "Legend", exact: true });
		// The tracts are drawn, each counted under its level; the unscored one as the server says.
		await expect(
			map.getByText(
				`${PM25}: 1 Healthier than 0–20% of California tracts, ` +
					"1 Healthier than 60–80% of California tracts, 1 No HPI score",
				{ exact: true }
			)
		).toBeVisible();
		// The field's section, titled with its label alone (a rank scale has no units), with the no-score row.
		const section = legend.getByRole("heading", { level: 3, name: PM25, exact: true });
		await expect(section).toBeVisible();
		await expect(legend.getByText("No HPI score", { exact: true })).toBeVisible();
		await expect(legend.getByText("Data years: 2015–2019", { exact: true })).toBeVisible();
		// The outline's own section.
		await expect(
			legend.getByRole("heading", { level: 3, name: OUTLINE_LEVEL, exact: true })
		).toBeVisible();
		// The field, the score (outline, card) and life expectancy (card), each asked once.
		expect([...fields].sort()).toEqual(["hpi-life-expectancy", "hpi-pm25", "hpi-score"]);
	}

	// Saved: Open in Data Portal shows HPI on, PM2.5 and the outline.
	await widgetMenuItem(page, MAP, "Open in Data Portal");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await openSection(page, SECTION);
	await expect(page.getByRole("switch", { name: SWITCH })).toBeChecked();
	await expect(picker(page)).toHaveAccessibleName(`Shade tracts by ${PM25}`);
	await expect(page.getByRole("checkbox", { name: OUTLINE })).toBeChecked();
});

test("a Chart doesn't offer HPI: its section is greyed out, Only for Map", async ({ page }) => {
	await page.goto("data");
	await expect(page.getByRole("group", { name: "Chart of Fresno County" })).toBeVisible();
	const trigger = page.getByRole("heading").getByRole("button", { name: SECTION });
	await expect(trigger).toBeDisabled();
	await expect(trigger).toHaveAccessibleDescription("Only for Map");
});
