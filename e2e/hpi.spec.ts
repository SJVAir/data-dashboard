/**
 * The Healthy Places Index end to end. On a Map (HPI spec 2): the Data Portal's HPI section turns
 * it on with a field and the outline, and the Map shades the tracts and lists both in its legend.
 * The Map draws only its Where's tracts (the spec amendment of 2026-12-16).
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
const OUTLINE = "Outline the least healthy 25% of California tracts";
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

test("a Chart doesn't offer HPI: its section is greyed out, Only for the HPI types and Map", async ({
	page
}) => {
	await page.goto("data");
	await expect(page.getByRole("group", { name: "Chart of Fresno County" })).toBeVisible();
	const trigger = page.getByRole("heading").getByRole("button", { name: SECTION });
	await expect(trigger).toBeDisabled();
	await expect(trigger).toHaveAccessibleDescription(
		"Only for Neighborhood profile, Ranked tracts, and Map"
	);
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

/** Opens `doc` through a share link (which saves a copy) and waits for its `count` widgets. */
async function openDoc(page: Page, doc: ReturnType<typeof profileDoc>, count = 1): Promise<void> {
	await page.goto(shareLinkFor(doc));
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expect(widgetTitles(page)).toHaveCount(count);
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
	// Each indicator's rank in meta's words for a single field.
	await expect(
		profile
			.locator('[data-profile-indicator="hpi-employed"]')
			.getByText(/^Better than \S+ of California census tracts$/)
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

/** A Map widget at `place` with HPI on, shading by PM2.5 and drawing no monitors. */
function hpiMapWidget(id: string, x: number, place: Place) {
	return {
		id,
		type: "map",
		title: null,
		rect: { x, y: 0, w: 6, h: 10 },
		data: {
			place,
			layers: [{ dataset: "air-quality", entryType: "pm25", monitorTypes: [] }, { dataset: "hpi" }]
		},
		options: { hpiField: "hpi-pm25" }
	};
}

/** The tract list's path (`hpi/3.0/`), as `routeHPIData` serves it. */
const HPI_LIST_PATH = /\/api\/2\.0\/hpi\/3\.0\/$/;

/** The tract rows of `map`'s feature list (it opens the list). */
async function listedTracts(map: Locator): Promise<Locator> {
	const button = map.getByRole("button", { name: "List of features on the map" });
	await button.focus();
	await button.press("Enter");
	return map
		.getByRole("listbox", { name: "Features on the map" })
		.getByRole("option", { name: /^Census Tract / });
}

test("a Map's HPI shades only the tracts of its Where", async ({ page, context }) => {
	const lists: URLSearchParams[] = [];
	await routeMapHPI(context, lists);
	// Madera County's tract list (its server id, `4fjmg`) answers with one of the Map's tracts,
	// 06019000100 (the list fixture's record); routed after `routeMapHPI`, so this wins.
	const page1 = JSON.parse(
		await readFile(new URL("./fixtures/hpi-tracts-page.json", import.meta.url), "utf8")
	) as { data: { tract: string }[] };
	const one = page1.data.filter((t) => t.tract === "06019000100");
	await context.route(
		(url) => HPI_LIST_PATH.test(url.pathname) && url.searchParams.get("region_id") === "4fjmg",
		(route) => {
			lists.push(new URL(route.request().url()).searchParams);
			return route.fulfill({
				json: {
					page: 1,
					count: one.length,
					pages: 1,
					has_next_page: false,
					has_previous_page: false,
					data: one
				}
			});
		}
	);
	// Side by side: the city of Fresno, whose tracts the list fixture has (all three of the Map's),
	// and Madera County, answered with one of them. Every region's outline is Fresno County's in
	// the fixtures, so the Madera map's view holds the same three tract shapes.
	const doc = profileDoc({ kind: "region", type: "city", code: "0627000" });
	doc.body.widgets = [
		hpiMapWidget("w0", 0, { kind: "region", type: "city", code: "0627000" }),
		hpiMapWidget("w1", 6, { kind: "region", type: "county", code: "06039" })
	] as never;
	await openDoc(page, doc, 2);
	const fresno = "PM2.5 map · Fresno";
	const madera = "PM2.5 map · Madera County";
	await expect(widgetTitles(page)).toHaveText([fresno, madera]);
	test.skip(!(await hasWebGL(page)), "no WebGL: the map draws no tracts");

	// The city's tracts, each counted: the values and shapes have loaded (shared by both maps).
	const city = page.getByRole("region", { name: fresno, exact: true });
	await expect(
		city.getByText(
			`${PM25}: 1 Healthier than 0–20% of California tracts, ` +
				"1 Healthier than 60–80% of California tracts, 1 No HPI score",
			{ exact: true }
		)
	).toBeVisible();
	await expect(await listedTracts(city)).toHaveCount(3);
	// Madera County's: only the one its list names, though all three shapes are in its view. A
	// count of exactly 1 is reached only once its own lookup has answered (0 before), and never by
	// drawing every tract (3).
	const county = page.getByRole("region", { name: madera, exact: true });
	const tracts = await listedTracts(county);
	await expect(tracts).toHaveCount(1);
	await expect(tracts).toHaveAccessibleName(/^Census Tract 1, Fresno County/);

	// Looked up as Ranked tracts looks each up: by server id, tracts overlapping a city and
	// contained in a county; never every Valley tract.
	const asked = (id: string) => lists.filter((l) => l.get("region_id") === id);
	expect(asked("njyup").length).toBeGreaterThan(0);
	expect(asked("njyup").every((l) => l.get("within_mode") === "overlaps")).toBe(true);
	expect(asked("4fjmg").length).toBeGreaterThan(0);
	expect(asked("4fjmg").every((l) => l.get("within_mode") === "contained")).toBe(true);
	expect(lists.every((l) => !l.has("least_healthy_25pct"))).toBe(true);
	expect(lists.filter((l) => !l.has("region_id"))).toEqual([]);
});

// Ranked tracts (HPI spec 4). The tract list comes from `routeMapHPI`'s `hpi/3.0/` (six of the
// local stack's tracts for the city of Fresno or Fresno County, `HPI_LIST_TRACTS`).

const RANKED = "Ranked tracts";
const CITY: Place = { kind: "region", type: "city", code: "0627000" };
const COUNTY: Place = { kind: "region", type: "county", code: "06019" };
const SCORE = "Healthy Places Index score";
const LIFE = "Life expectancy at birth";
const EDGE_NOTE = "Tracts on an area's edge are included.";
const CREDIT =
	"Data: California Healthy Places Index, Public Health Alliance of Southern California";
/** The fixture tracts by the overall score's percentile, least healthy first; unscored last, by code. */
const BY_SCORE = [
	"06019000200",
	HPI_RECORD_TRACT,
	"06019001412",
	"06019001409",
	"06019000100",
	"06019000702"
];

/** A dashboard document with one Ranked tracts widget at `place`, ranked by `fields`. */
function rankedDoc(place: Place, fields = ["hpi-score"], options?: Record<string, unknown>) {
	const doc = profileDoc(place);
	doc.id = "shared-ranked-1";
	Object.assign(doc.body.widgets[0], {
		type: "hpi-ranked",
		rect: { x: 0, y: 0, w: 8, h: 10 },
		data: { place, layers: fields.map((entryType) => ({ dataset: "hpi", entryType })) },
		...(options ? { options } : {})
	});
	return doc;
}

/** The Ranked tracts widget titled `title`: its frame. */
function rankedOf(page: Page, title = "Fresno"): Locator {
	return profileOf(page, title);
}

/** The tract codes of the table's rows, in order. */
function rowCodes(scope: Locator): Promise<(string | null)[]> {
	return scope
		.locator("tr[data-ranked-tract]")
		.evaluateAll((rows) => rows.map((row) => row.getAttribute("data-ranked-tract")));
}

test("Data Portal: Show as Ranked tracts at a city lists its tracts with the edge note", async ({
	page,
	context
}) => {
	const lists: URLSearchParams[] = [];
	await routeMapHPI(context, lists);
	await newBlankDashboard(page);
	await page.getByRole("button", { name: "Add widget" }).click();
	await page.getByRole("menuitem", { name: "Chart", exact: true }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await page.getByRole("radio", { name: RANKED }).click();
	await expect(page.getByRole("radio", { name: RANKED })).toBeChecked();
	// Timeless: no When.
	await expect(page.getByRole("button", { name: /^Dates/ })).toHaveCount(0);

	// The city of Fresno in place of the Chart's county.
	await page.getByRole("button", { name: /^Change places?$/ }).click();
	await placePicker(page).getByRole("combobox", { name: "Search for a place" }).fill("fre");
	const results = placePicker(page).getByRole("listbox", { name: "Places found" });
	await results.getByRole("option", { name: /^Fresno Fresno County City/ }).click();
	const chosen = placePicker(page).getByRole("list", { name: "Chosen places" });
	await chosen.getByRole("button", { name: /Fresno County/ }).click();
	await placePicker(page).getByRole("button", { name: "Done" }).click();
	await expect(placePicker(page)).toBeHidden();
	await expect(page.getByTestId("where-summary")).toHaveText("Fresno");

	const preview = page.getByTestId("get-data-preview");
	await expect(preview.locator("tr[data-ranked-tract]")).toHaveCount(6);
	await expect(preview.getByText(EDGE_NOTE, { exact: true })).toBeVisible();
	// In the preview, tract names are plain text (they don't open profiles).
	await expect(preview.locator("tr[data-ranked-tract] th button")).toHaveCount(0);

	await addToButton(page).click();
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expect(widgetTitles(page)).toHaveText(["Fresno"]);
	await expectSaved(page);
	const ranked = rankedOf(page);
	// The table: a caption, the tract and the overall score as columns, every tract (both pages).
	const table = ranked.getByRole("table", { name: "Census tracts in Fresno" });
	await expect(table.getByRole("columnheader")).toHaveText(["Tract", SCORE]);
	await expect(ranked.getByText("6 tracts · 2 least healthy", { exact: true })).toBeVisible();
	// Least healthy first; the unscored last, saying so.
	await expect.poll(() => rowCodes(table)).toEqual(BY_SCORE);
	await expect(
		table.locator('tr[data-ranked-tract="06019000100"] td').getByText("No HPI score")
	).toBeVisible();
	// The ⚑ carries words for screen readers (meta's quartile wording).
	await expect(
		table.getByRole("rowheader", {
			name: `Census Tract 2, Fresno County Least healthy 25% of California tracts`
		})
	).toBeVisible();
	await expect(
		table.getByRole("rowheader", { name: "Census Tract 14.09, Fresno County" })
	).toBeVisible();
	await expect(ranked.getByText(EDGE_NOTE, { exact: true })).toBeVisible();
	await expect(ranked.getByText(CREDIT)).toBeVisible();
	// Asked of the city with `overlaps`, every page read.
	const city = lists.filter((l) => l.get("region_id") === "njyup");
	expect(city.length).toBeGreaterThan(0);
	expect(city.every((l) => l.get("within_mode") === "overlaps")).toBe(true);
	expect(city.some((l) => l.get("page") === "2")).toBe(true);
});

test("sorting Ranked tracts by a column by keyboard", async ({ page }) => {
	await openDoc(page, rankedDoc(CITY, ["hpi-score", "hpi-life-expectancy"]));
	await expect(widgetTitles(page)).toHaveText(["Fresno"]);
	const table = rankedOf(page).getByRole("table", { name: "Census tracts in Fresno" });
	await expect(table.locator("tr[data-ranked-tract]")).toHaveCount(6);
	const score = table.getByRole("columnheader", { name: SCORE });
	const life = table.getByRole("columnheader", { name: LIFE });
	// The first field sorts by default, ascending (least healthy first).
	await expect(score).toHaveAttribute("aria-sort", "ascending");
	await expect(life).not.toHaveAttribute("aria-sort");
	await expect.poll(() => rowCodes(table)).toEqual(BY_SCORE);

	// Life expectancy, a context field, by value: shortest first; the tract with none last.
	await life.getByRole("button").focus();
	await page.keyboard.press("Enter");
	await expect(life).toHaveAttribute("aria-sort", "ascending");
	await expect(score).not.toHaveAttribute("aria-sort");
	await expect
		.poll(() => rowCodes(table))
		.toEqual([
			HPI_RECORD_TRACT,
			"06019000200",
			"06019000702",
			"06019001409",
			"06019001412",
			"06019000100"
		]);
	// Again: longest first, the tract with none still last.
	await page.keyboard.press("Space");
	await expect(life).toHaveAttribute("aria-sort", "descending");
	await expect.poll(async () => (await rowCodes(table)).at(-1)).toBe("06019000100");
	await expect.poll(async () => (await rowCodes(table))[0]).toBe("06019001412");
});

test("the Ranked tracts switch narrows to the least healthy and is saved", async ({
	page,
	context
}) => {
	const lists: URLSearchParams[] = [];
	await routeMapHPI(context, lists);
	await openDoc(page, rankedDoc(CITY));
	const ranked = rankedOf(page);
	const table = ranked.getByRole("table", { name: "Census tracts in Fresno" });
	await expect(table.locator("tr[data-ranked-tract]")).toHaveCount(6);
	const only = ranked.getByRole("switch", {
		name: "Only the least healthy 25% of California tracts"
	});
	await expect(only).not.toBeChecked();

	await only.check();
	await expect(only).toBeChecked();
	await expect.poll(() => rowCodes(table)).toEqual(["06019000200", HPI_RECORD_TRACT]);
	await expect(ranked.getByText("2 tracts · 2 least healthy", { exact: true })).toBeVisible();
	expect(lists.some((l) => l.get("least_healthy_25pct") === "true")).toBe(true);
	await expectSaved(page);

	// Saved: a reload keeps it on.
	await page.reload();
	await expect(widgetTitles(page)).toHaveText(["Fresno"]);
	await expect(
		rankedOf(page).getByRole("switch", { name: "Only the least healthy 25% of California tracts" })
	).toBeChecked();
	await expect(rankedOf(page).locator("tr[data-ranked-tract]")).toHaveCount(2);
});

test("a Ranked tracts tract name opens its profile in the Data Portal", async ({ page }) => {
	await openDoc(page, rankedDoc(CITY));
	const ranked = rankedOf(page);
	await expect(ranked.locator("tr[data-ranked-tract]")).toHaveCount(6);
	await ranked.getByRole("button", { name: new RegExp(`^${TRACT_NAME}`) }).click();

	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(page.getByRole("radio", { name: PROFILE })).toBeChecked();
	await expect(page.getByTestId("where-summary")).toHaveText(new RegExp(HPI_RECORD_TRACT));
	await expect(
		page
			.getByTestId("get-data-preview")
			.locator(`[data-profile-tract="${HPI_RECORD_TRACT}"] header`)
			.getByRole("heading", { name: TRACT_NAME })
	).toBeVisible();
});

test("adding, moving and removing Ranked tracts fields in the Data Portal", async ({ page }) => {
	await openDoc(page, rankedDoc(CITY));
	await expect(rankedOf(page).locator("tr[data-ranked-tract]")).toHaveCount(6);
	await widgetMenuItem(page, "Fresno", "Open in Data Portal");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await openSection(page, SECTION);
	const list = page.getByRole("list", { name: "Columns, in order" });
	await expect(list.getByRole("listitem")).toHaveText([SCORE]);
	// One field: it can't be removed or moved.
	await expect(list.getByRole("button", { name: `Remove ${SCORE}` })).toBeDisabled();

	// Add life expectancy, then PM2.5.
	for (const field of [LIFE, PM25]) {
		await page.getByRole("button", { name: /^Add a field/ }).click();
		await page.getByRole("listbox").getByRole("option", { name: field, exact: true }).click();
		await expect(
			page.getByRole("status").filter({ hasText: `${field} added as column` })
		).toBeAttached();
	}
	await expect(list.getByRole("listitem")).toHaveText([SCORE, LIFE, PM25]);

	// Move PM2.5 up, by keyboard: announced, and focus stays on its Move up.
	const up = list.getByRole("button", { name: `Move ${PM25} up` });
	await up.focus();
	await page.keyboard.press("Enter");
	await expect(list.getByRole("listitem")).toHaveText([SCORE, PM25, LIFE]);
	await expect(
		page.getByRole("status").filter({ hasText: `${PM25} moved to position 2 of 3` })
	).toBeAttached();
	await expect(up).toBeFocused();

	// Remove the score.
	await list.getByRole("button", { name: `Remove ${SCORE}` }).click();
	await expect(list.getByRole("listitem")).toHaveText([PM25, LIFE]);
	await expect(page.getByRole("status").filter({ hasText: `${SCORE} removed` })).toBeAttached();

	// The preview follows the columns, and so does the saved widget.
	const preview = page.getByTestId("get-data-preview");
	await expect(preview.getByRole("columnheader")).toHaveText(["Tract", PM25, LIFE]);
	await page.getByRole("button", { name: "Save changes" }).click();
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expectSaved(page);
	await expect(rankedOf(page).getByRole("columnheader")).toHaveText(["Tract", PM25, LIFE]);
});

test("Ranked tracts' Download data (CSV) starts with HPI's attribution and the switch note", async ({
	page
}) => {
	await openDoc(page, rankedDoc(CITY, ["hpi-score"], { leastHealthyOnly: true }));
	await expect(rankedOf(page).locator("tr[data-ranked-tract]")).toHaveCount(2);
	const download = page.waitForEvent("download");
	await widgetMenuItem(page, "Fresno", "Download data (CSV)");
	const file = await download;
	const path = test.info().outputPath("ranked.csv");
	await file.saveAs(path);
	const lines = (await readFile(path, "utf8")).split(/\r?\n/);
	expect(lines[0]).toBe(`"${CREDIT}"`);
	expect(lines[1]).toMatch(/^"Bodenreider C, .* Accessed [^{}]+\. https:/);
	const header = lines.indexOf(
		"tract,tract_name,least_healthy_25pct,hpi-score_value,hpi-score_unit,hpi-score_percentile"
	);
	// After the attribution, the notes that apply (the switch, then the city's edge) and a blank line.
	expect(lines[header - 1]).toBe("");
	expect(lines.slice(header - 3, header - 1)).toEqual([
		`"Only tracts in California's least healthy 25% are listed."`,
		`"${EDGE_NOTE}"`
	]);
	// The two tracts the widget shows, in its order.
	expect(lines[header + 1]).toMatch(/^06019000200,"Census Tract 2, Fresno County",true,/);
	expect(lines[header + 2]).toMatch(new RegExp(`^${HPI_RECORD_TRACT},"${TRACT_NAME}",true,`));
	expect(lines[header + 3]).toBe("");
});

test("the profile's area note opens Ranked tracts of the area", async ({ page, context }) => {
	const lists: URLSearchParams[] = [];
	await routeMapHPI(context, lists);
	await openDoc(page, profileDoc(COUNTY));
	const profile = profileOf(page, PROFILE);
	await profile.getByRole("button", { name: "Show as Ranked tracts" }).click();

	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await expect(page.getByRole("radio", { name: RANKED })).toBeChecked();
	await expect(page.getByTestId("where-summary")).toHaveText("Fresno County");
	const preview = page.getByTestId("get-data-preview");
	await expect(preview.locator("tr[data-ranked-tract]")).toHaveCount(6);
	// A county holds its own tracts: no edge note, asked with `contained`.
	await expect(preview.getByText(EDGE_NOTE)).toHaveCount(0);
	const county = lists.filter((l) => l.get("region_id") === "r6phe");
	expect(county.length).toBeGreaterThan(0);
	expect(county.every((l) => l.get("within_mode") === "contained")).toBe(true);
});

test("Ranked tracts has no WCAG 2.2 AA violations", async ({ page }) => {
	await openDoc(page, rankedDoc(CITY, ["hpi-score", "hpi-life-expectancy"]));
	await expect(rankedOf(page).locator("tr[data-ranked-tract]")).toHaveCount(6);
	await expectNoViolations(page);
	// And in the Data Portal, the HPI section open (its Selects closed: DEFERRED, bits-ui's open trigger).
	await widgetMenuItem(page, "Fresno", "Open in Data Portal");
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await openSection(page, SECTION);
	await expect(page.getByRole("list", { name: "Columns, in order" })).toBeVisible();
	await expect(page.getByTestId("get-data-preview").locator("tr[data-ranked-tract]")).toHaveCount(
		6
	);
	await expectNoViolations(page);
});
