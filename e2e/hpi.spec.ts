/**
 * The Healthy Places Index end to end. On a Map (HPI spec 2): the Data Portal's HPI section turns
 * it on with a field and the outline, and the Map shades the tracts and lists both in its legend.
 * The Neighborhood profile (HPI spec 3): Show as in the Data Portal, a school's tract, the area
 * note, the policy areas' indicators, the CSV with HPI's attribution, the Map's tract card, and a
 * shared "your location" swapped for its tract.
 * HPI's meta, values, catalog entry, tract shapes, the one tract record, the tract lookup and the
 * tract regions come from `routeMapHPI` (the server's shapes). Firefox in Playwright's container
 * has no WebGL, so the map itself (its legend, its tract card) is checked only where WebGL exists;
 * the Data Portal, the profile and the saved choices are checked everywhere.
 */
import { readFile } from "node:fs/promises";
import type { Locator, Page } from "@playwright/test";
import LZString from "lz-string";
import { expect, test } from "./fixtures";
import {
	addToButton,
	DASHBOARD_URL,
	expectNoViolations,
	expectSaved,
	hasWebGL,
	newBlankDashboard,
	openPicker,
	openSection,
	shareLinkFor,
	widgetMenuItem,
	widgetTitles
} from "./helpers";
import { HPI_RECORD_TRACT, HPI_TRACTS, routeMapHPI, routeMapMeta } from "./map-data-server";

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

test("a Chart doesn't offer HPI: its section is greyed out, Only for Neighborhood profile and Map", async ({
	page
}) => {
	await page.goto("data");
	await expect(page.getByRole("group", { name: "Chart of Fresno County" })).toBeVisible();
	const trigger = page.getByRole("heading").getByRole("button", { name: SECTION });
	await expect(trigger).toBeDisabled();
	await expect(trigger).toHaveAccessibleDescription("Only for Neighborhood profile and Map");
});

// The Neighborhood profile (HPI spec 3).

const PROFILE = "Neighborhood profile";
/** The fixture record's name (`fixtures/hpi-tract.json`), the profile's generated title. */
const TRACT_NAME = "Census Tract 6.02, Fresno County";
/** Somewhere in downtown Fresno: the tract lookup puts any point in `HPI_RECORD_TRACT`. */
const POSITION = { latitude: 36.7372, longitude: -119.7871 };
const NAME = "School neighborhoods";

type Place = Record<string, unknown>;

/** A dashboard document with one Neighborhood profile at `place`. */
function profileDoc(place: Place) {
	return {
		kind: "dashboard",
		schemaVersion: 1,
		id: "shared-profile-1",
		name: NAME,
		body: {
			widgets: [
				{
					id: "w0",
					type: "hpi-profile",
					title: null,
					rect: { x: 0, y: 0, w: 4, h: 10 },
					data: { place, layers: [{ dataset: "hpi" }] }
				}
			]
		}
	};
}

/** Opens `doc` through a share link (which saves a copy) and waits for its widget. */
async function openDoc(page: Page, doc: ReturnType<typeof profileDoc>): Promise<void> {
	await page.goto(shareLinkFor(doc));
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expect(widgetTitles(page)).toHaveCount(1);
}

function placePicker(page: Page): Locator {
	return page.getByRole("dialog", { name: /^Choose (a place|places)$/ });
}

/** The profile widget titled `title`: its frame (title bar and body). */
function profileOf(page: Page, title = TRACT_NAME): Locator {
	return page
		.locator("section")
		.filter({ has: page.getByRole("heading", { level: 2, name: title, exact: true }) });
}

/** Picks Roosevelt High in the open place picker (a one-place picker closes on the pick). */
async function pickSchool(page: Page): Promise<void> {
	await placePicker(page).getByRole("combobox", { name: "Search for a place" }).fill("roo");
	const results = placePicker(page).getByRole("listbox", { name: "Places found" });
	await results.getByRole("option", { name: /^Roosevelt High/ }).click();
	await expect(placePicker(page)).toBeHidden();
}

test("Data Portal: Show as Neighborhood profile at a school adds a profile showing its tract", async ({
	page
}) => {
	await newBlankDashboard(page);
	await page.getByRole("button", { name: "Add widget" }).click();
	await page.getByRole("menuitem", { name: "Chart", exact: true }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await page.getByRole("radio", { name: PROFILE }).click();
	await expect(page.getByRole("radio", { name: PROFILE })).toBeChecked();
	// Timeless: no When.
	await expect(page.getByRole("button", { name: /^Dates/ })).toHaveCount(0);

	await page.getByRole("button", { name: /^Change place/ }).click();
	await pickSchool(page);
	await expect(page.getByTestId("where-summary")).toHaveText(/Roosevelt High/);
	// The preview: the school's tract, named as HPI names it, and the school that led there.
	const preview = page.getByTestId("get-data-preview");
	await expect(
		preview.locator("[data-profile-tract] header").getByRole("heading", { name: TRACT_NAME })
	).toBeVisible();
	await expect(preview.getByText("The tract containing Roosevelt High")).toBeVisible();

	await addToButton(page).click();
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expect(widgetTitles(page)).toHaveText([TRACT_NAME]);
	await expectSaved(page);
	const profile = profileOf(page);
	await expect(profile.locator(`[data-profile-tract="${HPI_RECORD_TRACT}"]`)).toBeVisible();
	await expect(profile.getByText("The tract containing Roosevelt High")).toBeVisible();
	// The overall rank in meta's words, with the quartile; life expectancy in its units.
	await expect(
		profile.getByText("Least healthy 25% of California tracts", { exact: true })
	).toBeVisible();
	await expect(
		profile.locator("[data-profile-life-expectancy]").getByText(/70\.4 years/)
	).toBeVisible();
	await expect(
		profile.getByText(
			`Data: California Healthy Places Index, Public Health Alliance of Southern California`
		)
	).toBeVisible();
});

test("an area place shows the area note", async ({ page }) => {
	await openDoc(page, profileDoc({ kind: "region", type: "county", code: "06019" }));
	await expect(widgetTitles(page)).toHaveText([PROFILE]);
	const profile = profileOf(page, PROFILE);
	await expect(
		profile.getByText(
			"This area isn't one census tract. The profile shows one tract: choose a school, a point or a tract."
		)
	).toBeVisible();
	await profile.getByRole("button", { name: "Change place" }).click();
	await pickSchool(page);
	await expect(widgetTitles(page)).toHaveText([TRACT_NAME]);
});

test("opening a policy area by keyboard shows its indicators", async ({ page }) => {
	await openDoc(page, profileDoc({ kind: "region", type: "tract", code: HPI_RECORD_TRACT }));
	await expect(widgetTitles(page)).toHaveText([TRACT_NAME]);
	const profile = profileOf(page);
	const areas = profile.locator("[data-profile-area] h4 button");
	// Meta's policy areas in its order, all closed.
	const economic = profile.getByRole("button", { name: "Economic", exact: true });
	await expect(economic).toHaveAttribute("aria-expanded", "false");
	await expect(areas).toHaveText([
		"Economic",
		"Education",
		"Social",
		"Transportation",
		"Housing",
		"Healthcare access",
		"Clean environment",
		"Neighborhood"
	]);
	await expect(profile.getByText("Employed", { exact: true })).toHaveCount(0);

	await economic.focus();
	await page.keyboard.press("Enter");
	await expect(economic).toHaveAttribute("aria-expanded", "true");
	const indicators = profile.locator("[data-profile-indicator]");
	await expect(indicators).toHaveCount(3);
	await expect(profile.getByText("Employed", { exact: true })).toBeVisible();
	// Each indicator's rank in meta's words.
	await expect(
		profile
			.locator('[data-profile-indicator="hpi-employed"]')
			.getByText(/^Healthier conditions than \S+ of California census tracts$/)
	).toBeVisible();

	await page.keyboard.press("Space");
	await expect(economic).toHaveAttribute("aria-expanded", "false");
	await expect(indicators).toHaveCount(0);
});

test("Download data (CSV) starts with HPI's attribution", async ({ page }) => {
	await openDoc(page, profileDoc({ kind: "region", type: "tract", code: HPI_RECORD_TRACT }));
	await expect(widgetTitles(page)).toHaveText([TRACT_NAME]);
	await expect(profileOf(page).locator("[data-profile-overall]")).toBeVisible();
	const download = page.waitForEvent("download");
	await widgetMenuItem(page, TRACT_NAME, "Download data (CSV)");
	const file = await download;
	const path = test.info().outputPath("profile.csv");
	await file.saveAs(path);
	const lines = (await readFile(path, "utf8")).split(/\r?\n/);
	// The widget's "Data: {credit}", then the citation dated today (Pacific).
	expect(lines[0]).toBe(
		'"Data: California Healthy Places Index, Public Health Alliance of Southern California"'
	);
	expect(lines[1]).toMatch(/^"Bodenreider C, .* Accessed [^{}]+\. https:/);
	// Then a blank line and the header row, the first field the overall score.
	const header = lines.indexOf("tract,tract_name,group,entry_type,field,value,unit,percentile");
	expect(header).toBeGreaterThan(2);
	expect(lines[header - 1]).toBe("");
	expect(lines[header + 1]).toMatch(
		new RegExp(`^${HPI_RECORD_TRACT},"${TRACT_NAME}",Overall,hpi-score,`)
	);
});

test("the Map's tract card opens a profile in the Data Portal", async ({ page }) => {
	await newBlankDashboard(page);
	await page.getByRole("button", { name: "Add widget" }).click();
	await page.getByRole("menuitem", { name: "Map", exact: true }).click();
	await turnOnHPI(page);
	await addToButton(page).click();
	await expect(widgetTitles(page)).toHaveText([MAP]);
	test.skip(!(await hasWebGL(page)), "no WebGL: the map draws no tracts");

	const map = page.getByRole("region", { name: MAP, exact: true });
	const [tract] = HPI_TRACTS;
	// The tract's row in the map's feature list pins its card.
	const button = map.getByRole("button", { name: "List of features on the map" });
	await button.focus();
	await button.press("Enter");
	const list = map.getByRole("listbox", { name: "Features on the map" });
	await list.getByRole("option", { name: new RegExp(tract.name) }).click();
	// The pinned card, a group named by the tract (map-sdk's card).
	const card = map.getByRole("group", { name: tract.name, exact: true });
	await expect(card).toBeVisible();
	await card.getByRole("button", { name: "Open as Neighborhood profile" }).click();

	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(page.getByRole("radio", { name: PROFILE })).toBeChecked();
	await expect(page.getByTestId("where-summary")).toHaveText(new RegExp(tract.code));
	// The preview is the tract's profile, named as HPI names it.
	const preview = page.getByTestId("get-data-preview");
	await expect(
		preview
			.locator(`[data-profile-tract="${tract.code}"] header`)
			.getByRole("heading", { name: tract.name })
	).toBeVisible();
	await expect(preview.locator("[data-profile-overall]")).toBeVisible();
});

test("sharing a profile at your location shares its tract and the notice names it", async ({
	page,
	context
}) => {
	await context.grantPermissions(["geolocation"]);
	await context.setGeolocation(POSITION);
	await openDoc(page, profileDoc({ kind: "region", type: "county", code: "06019" }));
	await profileOf(page, PROFILE).getByRole("button", { name: "Change place" }).click();
	await placePicker(page).getByRole("button", { name: "Use my location" }).click();
	await expect(placePicker(page)).toBeHidden();
	await expect(widgetTitles(page)).toHaveText([TRACT_NAME]);
	await expect(profileOf(page).getByText("The tract containing your location")).toBeVisible();
	await expectSaved(page);

	await openPicker(page, NAME);
	await page.getByRole("menuitem", { name: "Share…" }).click();
	const dialog = page.getByRole("dialog", { name: "Share dashboard" });
	await expect(dialog).toBeVisible();
	// The notice names the tract as the regions name it (by its code, as the server does).
	await expect(
		dialog.getByText(
			`Your location is shared as Census Tract ${HPI_RECORD_TRACT}, not your exact position.`
		)
	).toBeVisible();
	const link = dialog.getByRole("textbox", { name: "Link", exact: true });
	await expect(link).toHaveValue(/#1\./);
	const url = await link.inputValue();
	const envelope = JSON.parse(
		LZString.decompressFromEncodedURIComponent(url.slice(url.indexOf("#1.") + 3))
	);
	const shared = envelope.documents[0] as ReturnType<typeof profileDoc>;
	// The current 2020 tract, never the retired 2010 one the lookup also returns.
	expect(shared.body.widgets[0].data.place).toEqual({
		kind: "region",
		type: "tract",
		code: HPI_RECORD_TRACT
	});
	expect(JSON.stringify(shared)).not.toContain('"kind":"point"');
});

test("the profile has no WCAG 2.2 AA violations", async ({ page }) => {
	await openDoc(page, profileDoc({ kind: "region", type: "tract", code: HPI_RECORD_TRACT }));
	const profile = profileOf(page);
	await expect(profile.locator("[data-profile-overall]")).toBeVisible();
	await profile.getByRole("button", { name: "Education", exact: true }).click();
	await expect(profile.locator("[data-profile-indicator]")).toHaveCount(3);
	await expectNoViolations(page);
	// And in the Data Portal's preview (its Selects closed: DEFERRED, bits-ui's open trigger).
	await widgetMenuItem(page, TRACT_NAME, "Open in Data Portal");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(
		page
			.getByTestId("get-data-preview")
			.locator("[data-profile-tract] header")
			.getByRole("heading", { name: TRACT_NAME })
	).toBeVisible();
	await expectNoViolations(page);
});
