import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import LZString from "lz-string";
import type { AccountUser } from "../src/lib/account/identity";

/** The signed-in person in account specs (`test.use({ account: maria })`). */
export const maria: AccountUser = {
	id: "6NKDOOsxRyOUFE4rXMr1nQ",
	full_name: "Maria Lopez",
	email: "maria@example.com",
	phone: null,
	phone_verified: false,
	language: "en"
};

/** Sets `document.visibilityState` and fires `visibilitychange`, as switching tabs would. */
export async function setVisibility(page: Page, state: "hidden" | "visible"): Promise<void> {
	await page.evaluate((value) => {
		Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
		document.dispatchEvent(new Event("visibilitychange"));
	}, state);
}

export const PLACEHOLDER = "Placeholder widget";
export const DASHBOARD_URL = /\/workspace\/dashboards\/[0-9a-f-]{36}$/;

export function nav(page: Page): Locator {
	return page.getByRole("navigation", { name: "Main" });
}

/** The widgets' titles, in reading order. */
export function widgetTitles(page: Page): Locator {
	return page.getByRole("main").getByRole("heading", { level: 2 });
}

/** The dashboard's name (a visually hidden heading). */
export function dashboardHeading(page: Page, name: string): Locator {
	return page.getByRole("heading", { level: 1, name, exact: true });
}

/** Waits until the current dashboard's edits are stored. */
export async function expectSaved(page: Page): Promise<void> {
	await expect(nav(page).getByText("Saved", { exact: true })).toBeVisible();
}

/** Opens the `index`th widget titled `title`'s ⋯ menu and picks `item`. */
export async function widgetMenuItem(
	page: Page,
	title: string,
	item: string,
	index = 0
): Promise<void> {
	await page
		.getByRole("button", { name: `Actions for ${title}`, exact: true })
		.nth(index)
		.click();
	await page.getByRole("menuitem", { name: item }).click();
}

/** A new Chart's generated title (its data: Fresno County PM2.5, from the API fixtures). */
export const CHART_TITLE = "PM2.5 · Fresno County · Last 30 days";

/** The starter's welcome Note's title. */
export const NOTE = "Note";

/**
 * Whether the page's browser can make a WebGL context. Firefox in Playwright's container has none,
 * so a Map there shows no map region (only its frame and title): a test asserts the region only
 * where this is true, and everything else regardless.
 */
export function hasWebGL(page: Page): Promise<boolean> {
	return page.evaluate(() => {
		const canvas = document.createElement("canvas");
		return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
	});
}

/** The starter's Map's generated title: its pollutant in Fresno County. */
export const MAP_TITLE = "PM2.5 map · Fresno County";

/** The starter's widgets' generated titles, in reading order (PM2.5 in Fresno County). */
export const STARTER_TITLES = [
	NOTE,
	MAP_TITLE,
	"PM2.5 · Fresno County",
	"Can we go outside? · Fresno County",
	"Forecast · Fresno County",
	CHART_TITLE,
	"PM2.5 · Fresno County · This month so far"
];

/** The data types, which "Add widget" opens in Get data rather than adding directly. */
const DATA_TYPES = ["Chart", "Data table", "Map"];

/** Get data's "Add to {dashboard}" button (not the arrow listing the other dashboards). */
export function addToButton(page: Page): Locator {
	return page.getByRole("button", { name: /^Add to (?!another dashboard$)/ });
}

/**
 * Adds a widget through "Add widget" ▸ `type`. A data type opens Get data, which starts filled
 * in (the default or the last draft); "Add to …" puts it on the dashboard as it stands.
 */
export async function addWidget(page: Page, type = "Chart"): Promise<void> {
	await page.getByRole("button", { name: "Add widget" }).click();
	await page.getByRole("menuitem", { name: type, exact: true }).click();
	if (!DATA_TYPES.includes(type)) return;
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeVisible();
	await addToButton(page).click();
	await expect(page.getByRole("heading", { level: 1, name: "Data Portal" })).toBeHidden();
}

/** Fills the open rename dialog with `value` and saves. */
export async function saveRename(page: Page, value: string): Promise<void> {
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("textbox", { name: "Name" }).fill(value);
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).toBeHidden();
}

export async function renameWidget(
	page: Page,
	title: string,
	to: string,
	index = 0
): Promise<void> {
	await widgetMenuItem(page, title, "Rename widget…", index);
	await saveRename(page, to);
}

/** Opens the dashboard picker (its trigger is named after the current dashboard). */
export async function openPicker(page: Page, current: string): Promise<void> {
	await nav(page).getByRole("button", { name: current, exact: true }).click();
	await expect(page.getByRole("menu")).toBeVisible();
}

/** Opens the dashboards list through the picker's "All dashboards" (the nav has no link to it). */
export async function openAllDashboards(page: Page, current: string): Promise<void> {
	await openPicker(page, current);
	await page.getByRole("menuitem", { name: "All dashboards" }).click();
	await expect(page).toHaveURL(/\/workspace\/dashboards$/);
}

/** From the starter: rename its welcome Note, which saves it as the person's own copy. */
export async function makeOwnCopy(page: Page, title = "My first widget"): Promise<void> {
	await page.goto("./");
	await expect(widgetTitles(page)).toHaveCount(STARTER_TITLES.length);
	await renameWidget(page, NOTE, title);
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expectSaved(page);
}

/** Makes a new blank dashboard from the list page and opens it. */
export async function newBlankDashboard(page: Page): Promise<void> {
	await page.goto("./dashboards");
	await page.getByRole("button", { name: "New blank dashboard" }).click();
	await expect(page).toHaveURL(DASHBOARD_URL);
}

/** The taskbar of minimized widgets. */
export function taskbar(page: Page): Locator {
	return page.getByRole("toolbar", { name: "Minimized widgets" });
}

/** The restore button for the minimized widget titled `title`. */
export function taskbarItem(page: Page, title: string): Locator {
	return taskbar(page).getByRole("button", { name: `Restore ${title}`, exact: true });
}

/** The fullscreen widget's frame (the one with an "Exit fullscreen" button). */
export function fullscreenFrame(page: Page): Locator {
	return page
		.locator("section")
		.filter({ has: page.getByRole("button", { name: "Exit fullscreen" }) });
}

type Rect = { x: number; y: number; w: number; h: number };

/** A widget as a saved or shared document carries it (the fakes build these by hand). */
export type DocWidget = {
	id: string;
	type: string;
	title: string | null;
	rect: Rect;
	data: { layers: unknown[]; dateRange?: unknown };
	options?: unknown;
};

/** A dashboard document as a link or file carries it. */
export type SharedDocument = {
	kind: string;
	schemaVersion: number;
	id: string;
	name: string;
	body: { widgets: DocWidget[] };
};

/**
 * A placeholder-widget dashboard document as a link or file carries it. Widget `i` has id `w{i}`
 * and `rects[i]` (default: stacked in the left half).
 */
export function sharedDoc(name: string, widgetTitles: string[], rects?: Rect[]): SharedDocument {
	return {
		kind: "dashboard",
		schemaVersion: 1,
		id: "shared-source-1",
		name,
		body: {
			widgets: widgetTitles.map((title, i) => ({
				id: `w${i}`,
				type: "placeholder",
				title,
				rect: rects?.[i] ?? { x: 0, y: i, w: 6, h: 1 },
				data: { layers: [] }
			}))
		}
	};
}

/** The `import#…` path for a shared document, built the way the app builds it (`1.` + lz-string). */
export function shareLinkFor(doc: unknown): string {
	const envelope = {
		format: "sjvair-workspace",
		type: "document",
		formatVersion: 1,
		exportedAt: new Date().toISOString(),
		documents: [doc]
	};
	return `import#1.${LZString.compressToEncodedURIComponent(JSON.stringify(envelope))}`;
}

/** Opens `doc` through a share link (which saves a copy) and waits for its widgets. */
export async function openSharedDoc(page: Page, doc: SharedDocument): Promise<void> {
	await page.goto(shareLinkFor(doc));
	await expect(page).toHaveURL(DASHBOARD_URL);
	await expect(widgetTitles(page)).toHaveCount(doc.body.widgets.length);
}

/** The `index`th widget titled `title`'s title bar (its drag handle; focusable). */
export function titleBar(page: Page, title: string, index = 0): Locator {
	return page.getByRole("group", { name: title, exact: true }).nth(index);
}

/**
 * Drags the `index`th widget titled `title` by its title bar with the mouse, `dx`, `dy` px, in
 * steps (pressed near the title, clear of the ⋯ button).
 */
export async function dragTitleBar(
	page: Page,
	title: string,
	dx: number,
	dy: number,
	index = 0
): Promise<void> {
	const box = await titleBar(page, title, index).boundingBox();
	if (!box) throw new Error(`No title bar for ${title}`);
	const x = box.x + 24;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + dx, y + dy, { steps: 20 });
	await page.mouse.up();
}

/** The page's polite live region (where arranging is announced). */
export function liveRegion(page: Page): Locator {
	// The app's own, not a widget's (a calendar has one for its selection).
	return page.locator("#SJVAirDataDashboard > [role=status][aria-live=polite][aria-atomic=true]");
}

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Fails on any WCAG 2.2 AA violation axe finds on the page. */
export async function expectNoViolations(page: Page): Promise<void> {
	const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
	expect(results.violations).toEqual([]);
}

/** Opens the type's options panel (the button beside Show as, e.g. "Chart options") when closed. */
export async function openTypeOptions(page: Page, name: string): Promise<void> {
	const trigger = page.getByRole("button", { name, exact: true });
	if ((await trigger.getAttribute("aria-expanded")) === "false") await trigger.click();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await expect(page.getByRole("dialog", { name })).toBeVisible();
}

/** The Air quality section's trigger name (not Air quality forecasts). */
export const AIR_QUALITY_SECTION = /^Air quality(?! forecasts)/i;

/**
 * Opens a Get data accordion section (What or Data resolution) by its name, when it's closed:
 * the trigger is a button inside a heading.
 */
export async function openSection(page: Page, name: string | RegExp): Promise<void> {
	const trigger = page.getByRole("heading").getByRole("button", { name });
	if ((await trigger.getAttribute("aria-expanded")) === "false") await trigger.click();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
}
