import "../../../app.css";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import { beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import catalogFixture from "../../../../e2e/fixtures/hpi-catalog.json";
import metaFixture from "../../../../e2e/fixtures/hpi-meta.json";
import tractFixture from "../../../../e2e/fixtures/hpi-tract.json";
import { mapDatasetCatalog, type CatalogEntry } from "$lib/data/metadata";
import type { PlaceRef } from "$lib/data/schema";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { formatDate } from "$lib/format";
import { citationText, percentileText } from "$lib/hpi/format";
import { HPI_LIFE_EXPECTANCY, HPI_SCORE } from "$lib/widgets/hpi-types";
import { m } from "$lib/paraglide/messages.js";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp, type AppContext } from "$lib/store/app.svelte";
import { DocumentSession } from "$lib/store/document-session.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import {
	TILE_OPTIONS_KEY,
	ViewerChanges,
	type TileOptionsContext
} from "../shared/tile-options.svelte";
import { generatedTitle } from "../titles.svelte";
import RankedWidget from "./RankedWidget.svelte";

const META = metaFixture.data as unknown as HPIMeta;
const TRACT = tractFixture.data as unknown as HPITract;
const CATALOG = mapDatasetCatalog({ datasets: [catalogFixture] } as never);

type Area = { type: string; code: string };
type TractsIn = { tracts: HPITract[]; missing: Area[] };
type Fakes = {
	hpiMeta: () => Promise<HPIMeta>;
	catalog: () => Promise<CatalogEntry[] | "unavailable">;
	region: (type: string, code: string) => Promise<unknown>;
	locate: (source: string, code: string) => Promise<unknown>;
	tracts: (areas: Area[], leastHealthyOnly: boolean, signal?: AbortSignal) => Promise<TractsIn>;
	calls: { areas: Area[]; leastHealthyOnly: boolean }[];
	opened: { widgetId: string; code: string }[];
};
const fake = vi.hoisted(() => ({}) as Fakes);

vi.mock("$lib/data/hpi-meta", () => ({
	HPI_OUTLINE: "outline",
	hpiMeta: () => fake.hpiMeta(),
	hpiScale: () => null
}));
vi.mock("$lib/data/hpi-tracts", () => ({
	hpiTractsIn: (areas: Area[], leastHealthyOnly: boolean, signal?: AbortSignal) => {
		fake.calls.push({ areas, leastHealthyOnly });
		return fake.tracts(areas, leastHealthyOnly, signal);
	},
	withinMode: (type: string) => (type === "county" || type === "tract" ? "contained" : "overlaps")
}));
vi.mock("$lib/data", () => ({
	getMetadata: () => ({ catalog: () => fake.catalog() }),
	getResolvers: () => ({
		regions: { resolve: (type: string, code: string) => fake.region(type, code) },
		locations: { resolve: (source: string, code: string) => fake.locate(source, code) }
	})
}));
vi.mock("../shared/hpi-hand-off", () => ({
	openProfile: async (_app: unknown, widgetId: string, code: string) => {
		fake.opened.push({ widgetId, code });
	}
}));

/** A tract like the fixture's, with `over` changed. */
function tract(over: Partial<Record<string, unknown>>): HPITract {
	return { ...TRACT, ...over } as unknown as HPITract;
}
const LOW = tract({});
const MID = tract({
	tract: "06019000700",
	name: "Census Tract 7, Fresno County",
	hpi: 0.1,
	hpi_p: 0.5,
	hpi_quartile: 2,
	least_healthy_25pct: false,
	leb: 80.1,
	leb_p: 0.6
});
const UNSCORED = tract({
	tract: "06019000800",
	name: "Census Tract 8, Fresno County",
	hpi: null,
	hpi_p: null,
	hpi_quartile: null,
	least_healthy_25pct: null,
	leb: 75.2,
	leb_p: 0.3
});
const NAMES: Record<string, string> = { "county:06019": "Fresno", "city:clovis": "Clovis" };

beforeEach(() => {
	fake.hpiMeta = async () => META;
	fake.catalog = async () => CATALOG;
	fake.region = async (type, code) => {
		const name = NAMES[`${type}:${code}`];
		return name ? { id: `r-${code}`, name } : null;
	};
	fake.tracts = async (_areas, leastHealthyOnly) => ({
		tracts: leastHealthyOnly ? [LOW] : [MID, UNSCORED, LOW],
		missing: []
	});
	fake.locate = async () => ({ name: "Roosevelt High School", keys: [] });
	fake.calls = [];
	fake.opened = [];
});

const COUNTY = { kind: "region", type: "county", code: "06019" } as const;
const CITY = { kind: "region", type: "city", code: "clovis" } as const;

function ranked(
	place?: PlaceRef,
	options?: WidgetInstance["options"],
	fields = ["hpi-score", "hpi-life-expectancy"]
): WidgetInstance {
	return {
		id: "r1",
		type: "hpi-ranked",
		title: null,
		rect: { x: 0, y: 0, w: 8, h: 8 },
		data: {
			...(place ? { place } : {}),
			layers: fields.map((entryType) => ({ dataset: "hpi", entryType }))
		},
		...(options ? { options } : {})
	};
}

type Mode = "edit" | "view" | "draft" | "none";
type Screen = Awaited<ReturnType<typeof render>>;

async function show(
	widget: WidgetInstance,
	mode: Mode = "edit",
	opts: { readOnly?: boolean } = {}
): Promise<{
	screen: Screen;
	app: AppContext;
	session: DocumentSession;
	changes: ViewerChanges;
	drafts: (WidgetInstance["options"] | undefined)[];
}> {
	const platform = createMemoryPlatform();
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	const id = await app.index.createBlank();
	const stored = (await platform.documents.get(app.space, id)) as Dashboard;
	await platform.documents.commit(app.space, {
		docId: id,
		baseVersion: stored.version,
		doc: { ...stored, body: { widgets: [widget] } },
		entries: []
	});
	const session = (await DocumentSession.open(platform, app.space, id, "t2"))!;
	if (opts.readOnly) Object.defineProperty(session, "readOnly", { get: () => true });
	app.current = { session, isStarter: false };
	const changes = new ViewerChanges();
	const drafts: (WidgetInstance["options"] | undefined)[] = [];
	const ctx: TileOptionsContext | undefined =
		mode === "edit"
			? { mode: "edit", session: () => app.current.session }
			: mode === "view"
				? { mode: "view", changes }
				: mode === "draft"
					? { mode: "draft", write: (_id, next) => drafts.push(next) }
					: undefined;
	const context = new Map<unknown, unknown>([[APP_CONTEXT_KEY, app]]);
	if (ctx) context.set(TILE_OPTIONS_KEY, ctx);
	const screen = await render(RankedWidget, { props: { widget }, context });
	return { screen, app, session, changes, drafts };
}

/** The table's tract codes, in row order. */
function rowCodes(screen: Screen): string[] {
	return [...screen.container.querySelectorAll("tbody tr")].map(
		(row) => row.getAttribute("data-ranked-tract") ?? ""
	);
}

test("a repeated field makes one column, not a crash", async () => {
	const { screen } = await show(ranked(COUNTY, undefined, ["hpi-score", "hpi-score"]));
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	expect(screen.container.querySelectorAll("thead th")).toHaveLength(2);
});

test("header counts tracts and least healthy", async () => {
	const { screen } = await show(ranked(COUNTY));
	await expect
		.element(
			screen.getByText(m.hpi_ranked_counts({ tracts: "3", tractsValue: 3, leastHealthy: "1" }))
		)
		.toBeVisible();
	await expect.element(screen.getByRole("heading", { name: "Fresno" })).toBeVisible();
	await expect.poll(() => generatedTitle("r1")).toBe("Fresno");
	expect(fake.calls[0]).toEqual({
		areas: [{ type: "county", code: "06019" }],
		leastHealthyOnly: false
	});
});

test("no area is every Valley tract, in the Valley wording", async () => {
	const { screen } = await show(ranked());
	await expect.element(screen.getByRole("heading", { name: m.hpi_ranked_valley() })).toBeVisible();
	await expect.poll(() => generatedTitle("r1")).toBe(m.hpi_ranked_valley());
	expect(fake.calls[0].areas).toEqual([]);
	expect(screen.container.querySelector("caption")?.textContent).toContain(
		m.hpi_ranked_caption_valley()
	);
});

test("rows in default order with percentile words and values", async () => {
	const { screen } = await show(ranked(COUNTY));
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602", "06019000700", "06019000800"]);
	const first = screen.container.querySelector("tbody tr")!.textContent ?? "";
	expect(first).toContain("Census Tract 6.02, Fresno County");
	expect(first).toContain(percentileText(META, HPI_SCORE, TRACT.hpi_p!));
	expect(first).toMatch(/Healthier conditions than \d+% of California census tracts/);
	expect(first).toContain("-1.30");
	expect(first).toContain("70.4 years");
	expect(first).toContain(percentileText(META, HPI_LIFE_EXPECTANCY, TRACT.leb_p!));
	// Life expectancy's rank is a single field's: better than, not healthier conditions.
	expect(first).toMatch(/Better than \d+% of California census tracts/);
	// Column headers from the catalog.
	await expect
		.element(screen.getByRole("columnheader", { name: "Healthy Places Index score" }))
		.toHaveAttribute("aria-sort", "ascending");
	expect(
		screen.getByRole("columnheader", { name: "Life expectancy at birth" }).element()
	).not.toHaveAttribute("aria-sort");
	expect(screen.container.querySelector("caption")?.textContent).toContain(
		m.hpi_ranked_caption({ areas: "Fresno" })
	);
});

test("clicking a header sorts and sets aria-sort; again reverses", async () => {
	const { screen } = await show(ranked(COUNTY));
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	const leb = screen.getByRole("button", { name: "Life expectancy at birth" });
	await leb.click();
	await expect
		.element(screen.getByRole("columnheader", { name: "Life expectancy at birth" }))
		.toHaveAttribute("aria-sort", "ascending");
	expect(
		screen.getByRole("columnheader", { name: "Healthy Places Index score" }).element()
	).not.toHaveAttribute("aria-sort");
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602", "06019000800", "06019000700"]);
	await leb.click();
	await expect
		.element(screen.getByRole("columnheader", { name: "Life expectancy at birth" }))
		.toHaveAttribute("aria-sort", "descending");
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000700", "06019000800", "06019000602"]);
	// The tract column sorts by name.
	await screen.getByRole("button", { name: m.hpi_ranked_tract() }).click();
	await expect
		.element(screen.getByRole("columnheader", { name: m.hpi_ranked_tract() }))
		.toHaveAttribute("aria-sort", "ascending");
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602", "06019000700", "06019000800"]);
});

test("unscored tract shows no_score_label but its life expectancy", async () => {
	const { screen } = await show(ranked(COUNTY));
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	const row = screen.container.querySelector("tr[data-ranked-tract='06019000800']")!;
	const cells = [...row.querySelectorAll("td")].map((c) => c.textContent ?? "");
	expect(cells[0]).toContain(META.texts.no_score_label);
	expect(cells[1]).toContain("75.2 years");
	expect(cells[1]).toContain(percentileText(META, HPI_LIFE_EXPECTANCY, 0.3));
	expect(cells[1]).not.toContain(META.texts.no_score_label);
	// A scored tract with no value says no_value instead.
	fake.tracts = async () => ({ tracts: [tract({ leb: null, leb_p: null })], missing: [] });
	await screen.rerender({ widget: ranked(CITY) });
	await expect
		.poll(() => screen.container.querySelector("tbody tr")?.textContent ?? "")
		.toContain(META.texts.no_value);
	expect(screen.container.querySelector("tbody tr")?.textContent).not.toContain(
		META.texts.no_score_label
	);
});

test("a least-healthy tract has the flag, hidden, with words in its name", async () => {
	const { screen } = await show(ranked(COUNTY));
	const button = screen.getByRole("button", {
		name: `Census Tract 6.02, Fresno County ${META.texts.quartile["1"]}`
	});
	await expect.element(button).toBeVisible();
	const flag = screen.container.querySelector("tr[data-ranked-tract='06019000602'] [aria-hidden]");
	expect(flag?.textContent).toContain("⚑");
	expect(
		screen.container.querySelector("tr[data-ranked-tract='06019000700'] [aria-hidden='true']")
	).toBeNull();
});

test("the switch turns on and refetches with leastHealthyOnly", async () => {
	const { screen, session } = await show(ranked(COUNTY));
	const toggle = screen.getByRole("switch", {
		name: "Only the least healthy 25% of California tracts"
	});
	await expect.element(toggle).not.toBeChecked();
	await toggle.click();
	const saved = () => session.doc.body.widgets[0];
	await expect.poll(() => saved().options).toEqual({ leastHealthyOnly: true });
	// The grid hands the saved widget back.
	await screen.rerender({ widget: saved() });
	await expect.poll(() => fake.calls.at(-1)?.leastHealthyOnly).toBe(true);
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602"]);
	await expect.element(screen.getByRole("switch")).toBeChecked();
	// Off removes the key: no options at all, never `false`.
	await screen.getByRole("switch").click();
	await expect.poll(() => saved().options).toBeUndefined();
});

test("switch on with no matches says so", async () => {
	fake.tracts = async () => ({ tracts: [], missing: [] });
	const { screen } = await show(ranked(COUNTY, { leastHealthyOnly: true }));
	await expect.element(screen.getByText(m.hpi_ranked_none_least_healthy())).toBeVisible();
	await screen.rerender({ widget: ranked(COUNTY) });
	await expect.element(screen.getByText(m.hpi_ranked_none())).toBeVisible();
});

test("view mode holds the switch for the visit", async () => {
	const { screen, session, changes } = await show(ranked(COUNTY), "view", { readOnly: true });
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	await screen.getByRole("switch", { name: m.hpi_ranked_least_healthy_only() }).click();
	await expect.poll(() => fake.calls.at(-1)?.leastHealthyOnly).toBe(true);
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602"]);
	expect(changes.get("r1")).toEqual({ leastHealthyOnly: true });
	expect(session.doc.body.widgets[0].options).toBeUndefined();
	// A read-only view keeps the hand-off: tract names still open profiles (D23).
	await screen
		.getByRole("button", { name: `Census Tract 6.02, Fresno County ${META.texts.quartile["1"]}` })
		.click();
	await expect.poll(() => fake.opened).toEqual([{ widgetId: "r1", code: "06019000602" }]);
});

test("the sort holds when the switch reloads the list", async () => {
	const { screen, session } = await show(ranked(COUNTY));
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	await screen.getByRole("button", { name: "Life expectancy at birth" }).click();
	await screen.getByRole("button", { name: "Life expectancy at birth" }).click();
	await expect
		.element(screen.getByRole("columnheader", { name: "Life expectancy at birth" }))
		.toHaveAttribute("aria-sort", "descending");
	await screen.getByRole("switch").click();
	await expect.poll(() => session.doc.body.widgets[0].options).toEqual({ leastHealthyOnly: true });
	await screen.rerender({ widget: session.doc.body.widgets[0] });
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602"]);
	await expect
		.element(screen.getByRole("columnheader", { name: "Life expectancy at birth" }))
		.toHaveAttribute("aria-sort", "descending");
	// New columns start over at their default sort.
	await screen.rerender({
		widget: { ...ranked(COUNTY, { leastHealthyOnly: true }, ["hpi-pm25"]) }
	});
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602"]);
	await expect
		.element(screen.getByRole("columnheader", { name: "Fine particles (PM2.5)" }))
		.toHaveAttribute("aria-sort", "ascending");
});

test("no heading or table until the area's name is known", async () => {
	let named!: (value: unknown) => void;
	fake.region = () => new Promise((resolve) => (named = resolve));
	const { screen } = await show(ranked(COUNTY));
	await expect.poll(() => fake.calls.length).toBe(1);
	await expect.poll(() => named).toBeDefined();
	for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve));
	expect(screen.container.querySelector("h3")).toBeNull();
	expect(screen.container.querySelector("table")).toBeNull();
	named({ id: "r", name: "Fresno" });
	await expect.element(screen.getByRole("heading", { name: "Fresno" })).toBeVisible();
	await expect
		.poll(() => screen.container.querySelector("caption")?.textContent)
		.toBe(m.hpi_ranked_caption({ areas: "Fresno" }));
});

test("a school or point isn't an area: named, and never every Valley tract", async () => {
	const school = { kind: "location", source: "schools", code: "roosevelt" } as const;
	const { screen } = await show(ranked(school));
	await expect
		.element(screen.getByText(m.hpi_ranked_not_area({ place: "Roosevelt High School" })))
		.toBeVisible();
	await expect
		.element(screen.getByRole("button", { name: m.hpi_ranked_change_place() }))
		.toBeVisible();
	expect(screen.container.querySelector("table")).toBeNull();
	await expect.poll(() => generatedTitle("r1")).toBe(m.widget_hpi_ranked_title());
	await screen.rerender({ widget: ranked({ kind: "point", lat: 36.7, lon: -119.8 }) });
	await expect
		.element(screen.getByText(m.hpi_ranked_not_area({ place: m.hpi_ranked_point_mine() })))
		.toBeVisible();
	for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve));
	expect(fake.calls).toEqual([]);
});

test("draft mode writes the draft", async () => {
	const { screen, session, drafts } = await show(ranked(COUNTY), "draft");
	await screen.getByRole("switch", { name: m.hpi_ranked_least_healthy_only() }).click();
	await expect.poll(() => drafts).toEqual([{ leastHealthyOnly: true }]);
	expect(session.doc.body.widgets[0].options).toBeUndefined();
});

test("a tract name opens its profile", async () => {
	const { screen } = await show(ranked(COUNTY));
	await screen.getByRole("button", { name: "Census Tract 7, Fresno County" }).click();
	await expect.poll(() => fake.opened).toEqual([{ widgetId: "r1", code: "06019000700" }]);
});

test("tract names are plain text in the preview", async () => {
	const { screen } = await show(ranked(COUNTY), "draft");
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	expect(screen.getByRole("button", { name: "Census Tract 7, Fresno County" }).query()).toBeNull();
	await expect.element(screen.getByText("Census Tract 7, Fresno County")).toBeVisible();
});

test("edge note for a city, none for a county", async () => {
	const { screen } = await show(ranked(CITY));
	await expect.element(screen.getByText(m.hpi_ranked_edge_note())).toBeVisible();
	await screen.rerender({ widget: ranked(COUNTY) });
	await expect.poll(() => fake.calls.length).toBe(2);
	await expect.poll(() => rowCodes(screen).length).toBe(3);
	expect(screen.getByText(m.hpi_ranked_edge_note()).query()).toBeNull();
});

test("a missing area is named", async () => {
	fake.tracts = async () => ({ tracts: [LOW], missing: [{ type: "city", code: "nowhere" }] });
	const widget = ranked();
	widget.data.selection = { kind: "regions", ids: ["county:06019", "city:nowhere"] };
	const { screen } = await show(widget);
	await expect
		.element(screen.getByText(m.hpi_ranked_missing({ areas: "nowhere", count: 1 })))
		.toBeVisible();
	await expect.element(screen.getByRole("heading", { name: "Fresno and nowhere" })).toBeVisible();
	expect(fake.calls[0].areas).toEqual([
		{ type: "county", code: "06019" },
		{ type: "city", code: "nowhere" }
	]);
});

test("a stale answer never shows", async () => {
	let first!: (value: TractsIn) => void;
	let aborted: AbortSignal | undefined;
	fake.tracts = (areas, _only, signal) => {
		if (areas[0]?.type === "county") {
			aborted = signal;
			return new Promise((resolve) => (first = resolve));
		}
		return Promise.resolve({ tracts: [MID], missing: [] });
	};
	const { screen } = await show(ranked(COUNTY));
	await expect.poll(() => first).toBeDefined();
	await screen.rerender({ widget: ranked(CITY) });
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000700"]);
	expect(aborted?.aborted).toBe(true);
	first({ tracts: [LOW], missing: [] });
	for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve));
	expect(rowCodes(screen)).toEqual(["06019000700"]);
	await expect.poll(() => generatedTitle("r1")).toBe("Clovis");
});

test("a failed request shows Retry and retrying loads", async () => {
	let calls = 0;
	fake.tracts = async () => {
		calls++;
		if (calls === 1) throw new Error("list failed");
		return { tracts: [LOW], missing: [] };
	};
	const { screen } = await show(ranked(COUNTY));
	const retry = screen.getByRole("button", { name: m.widget_state_retry() });
	await expect.element(retry).toBeVisible();
	await retry.click();
	await expect.poll(() => rowCodes(screen)).toEqual(["06019000602"]);
});

test("fields all unknown show the add data state", async () => {
	const { screen } = await show(ranked(COUNTY, undefined, ["hpi-made-up"]));
	await expect.element(screen.getByText("Choose what to show in the Data Portal.")).toBeVisible();
	expect(screen.container.querySelector("table")).toBeNull();
	expect(screen.getByRole("button", { name: m.widget_state_choose_place() }).query()).toBeNull();
});

test("in the Data Portal's preview, fields all unknown point at What", async () => {
	const { screen } = await show(ranked(COUNTY, undefined, ["hpi-made-up"]), "draft");
	await expect.element(screen.getByText("Choose what to show under What.")).toBeVisible();
});

test("credit toggletip", async () => {
	const { screen } = await show(ranked(COUNTY));
	await expect.element(screen.getByText(META.texts.estimates)).toBeVisible();
	await expect
		.element(screen.getByText(m.hpi_profile_credit({ credit: META.attribution.credit })))
		.toBeVisible();
	await screen.getByRole("button", { name: m.hpi_profile_credit_label() }).click();
	const status = () =>
		[...document.querySelectorAll("[role=status]")].map((e) => e.textContent).join("");
	const citation = citationText(META, new Date());
	expect(citation).toContain(`Accessed ${formatDate(new Date())}.`);
	await expect.poll(status).toContain(citation);
	expect(status()).toContain(META.attribution.license);
});
