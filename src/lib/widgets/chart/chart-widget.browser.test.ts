import "../../../app.css";
import axe from "axe-core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { RegionResolver } from "$lib/data/adapters/registry";
import { mapDatasetCatalog, type MetadataSource } from "$lib/data/metadata";
import { PESTICIDE_USE_DATASET, WEATHER_DATASET } from "$lib/data/testing/dataset-catalog";
import { createQueryClient, type QueryClient } from "$lib/data/query/client";
import { FIXTURE_CATALOG, fixtureMetadata } from "$lib/data/testing/fixtures";
import { formatPeriod } from "$lib/format";
import { periodStart, resolveRange } from "$lib/format/range";
import type { AdapterRequest } from "$lib/data/adapters/registry";
import type { WidgetInstance } from "$lib/documents/schema";
import { m } from "$lib/paraglide/messages.js";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import { DocumentSession } from "$lib/store/document-session.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { PLACE_VIEWER_KEY, type PlaceViewer } from "../shared/viewer";
import { TILE_OPTIONS_KEY } from "../shared/tile-options.svelte";
import { generatedTitle } from "../titles.svelte";
import ChartWidget from "./ChartWidget.svelte";
import {
	FAKE_SET_SIZE,
	FORECASTS_ENTRY,
	chartWidget,
	fakeAdapter,
	fakeForecastsAdapter,
	fakeNumberAdapter,
	setLayers
} from "../shared/test-harness/fake-data";
import { animationsSettled } from "../../../test/animations";

const fake = vi.hoisted(() => ({
	client: undefined as QueryClient | undefined,
	metadata: undefined as MetadataSource | undefined
}));
vi.mock("$lib/data", () => ({
	getQueryClient: () => fake.client!,
	getMetadata: () => fake.metadata!
}));

let requests: AdapterRequest[];
let frame: HTMLDivElement;

beforeEach(async () => {
	await page.viewport(1280, 800);
	requests = [];
	fake.metadata = fixtureMetadata();
	const regions: RegionResolver = { resolve: async () => "unsupported" };
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests)],
		metadata: fake.metadata,
		regions
	});
	frame = document.createElement("div");
	frame.style.width = "640px";
	frame.style.height = "480px";
	document.body.appendChild(frame);
});

afterEach(() => {
	vi.useRealTimers();
	frame.remove();
});

async function show(widget: WidgetInstance, viewer?: PlaceViewer, preview = false) {
	const app = await initApp(createMemoryPlatform(), {
		channel: createMemoryTabHub().channel(),
		tabId: "t1"
	});
	return render(ChartWidget, {
		target: frame,
		props: { widget },
		context: new Map<unknown, unknown>([
			[APP_CONTEXT_KEY, app],
			...(viewer ? [[PLACE_VIEWER_KEY, viewer] as const] : []),
			// The Data Portal's preview: a draft.
			...(preview ? [[TILE_OPTIONS_KEY, { mode: "draft", write() {} }] as const] : [])
		])
	});
}

test("Automatic is chosen again as a to-date range grows: raw to hourly on its fourth day", async () => {
	// Tuesday noon Pacific (weeks start Sunday): three days, so every measurement.
	vi.useFakeTimers({
		toFake: ["setInterval", "clearInterval", "Date"],
		now: new Date("2026-10-27T19:00:00Z")
	});
	const widget = chartWidget(["m1"]);
	widget.data.dateRange = { kind: "to-date", unit: "week" };
	await show(widget);
	await expect.poll(() => requests.map((r) => r.resolution)).toEqual(["raw"]);
	// Wednesday noon: four days, so hourly, once the widget's clock ticks.
	vi.setSystemTime(new Date("2026-10-28T19:00:00Z"));
	await vi.advanceTimersByTimeAsync(60_000);
	await expect.poll(() => requests.map((r) => r.resolution)).toEqual(["raw", "hour"]);
});

test("renders the time chart and sets the generated title", async () => {
	const widget = chartWidget(["m1"]);
	const screen = await show(widget);
	await expect.element(screen.getByRole("group", { name: "Chart of Monitor m1" })).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	await expect.poll(() => generatedTitle(widget.id)).toBe("PM2.5 · Monitor m1 · Last 30 days");
	// A single place on a daily view asks for the worst hour.
	expect(requests[0].worstHour).toBe(true);
});

/** A Chart of PM2.5 in the counties `codes` (a Where selection). */
function areasChart(codes: string[]): WidgetInstance {
	const widget = chartWidget([]);
	widget.data.layers = [{ dataset: "air-quality", entryType: "pm25" }];
	widget.data.selection = { kind: "regions", ids: codes.map((c) => `county:${c}`) };
	return widget;
}

test("seven areas draw seven series, each named in the key, with no cut", async () => {
	const codes = ["a1", "a2", "a3", "a4", "a5", "a6", "a7"];
	const widget = areasChart(codes);
	const screen = await show(widget);
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.element(key).toBeVisible();
	await expect.poll(() => key.getByRole("listitem").elements().length).toBe(7);
	expect(screen.getByText(/more places? (aren't|isn't) shown/).query()).toBeNull();
	expect(requests.at(-1)!.target).toEqual({
		kind: "regions",
		keys: codes.map((c) => `county:${c}`)
	});
	// The sixth line repeats the first color, so it differs by its dash.
	const samples = key
		.getByRole("listitem")
		.elements()
		.map((li) => li.querySelector("svg")!);
	expect(samples[5].style.color).toBe(samples[0].style.color);
	expect(samples[5].dataset.dash).not.toBe(samples[0].dataset.dash);
	await expect.poll(() => generatedTitle(widget.id)).toBe("PM2.5 · 7 places · Last 30 days");
});

/** A Chart of PM2.5 in Fresno County with `types` ticked (none: the county's own line). */
function fresnoChart(types: string[]): WidgetInstance {
	const widget = chartWidget([]);
	widget.data.place = { kind: "region", type: "county", code: "06019" };
	widget.data.layers = [
		{ dataset: "air-quality", entryType: "pm25", ...(types.length && { monitorTypes: types }) }
	];
	return widget;
}

test("chart: Fresno County with PurpleAir ticked draws one line per PurpleAir in it", async () => {
	const screen = await show(fresnoChart(["purpleair"]));
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.poll(() => key.getByRole("listitem").elements().length).toBe(FAKE_SET_SIZE);
	for (let i = 1; i <= FAKE_SET_SIZE; i++) {
		await expect.element(key.getByText(`Monitor purpleair-${i}`)).toBeVisible();
	}
	expect(requests.at(-1)!.target).toEqual({
		kind: "monitor-set",
		ids: [],
		types: ["purpleair"],
		regionKeys: ["county:06019"]
	});
});

test("chart: Fresno County with nothing ticked draws the county's line", async () => {
	const screen = await show(fresnoChart([]));
	await expect
		.element(screen.getByRole("group", { name: "Chart of Region county:06019" }))
		.toBeVisible();
	expect(requests.at(-1)!.target).toEqual({ kind: "regions", keys: ["county:06019"] });
});

test("searched monitors are never cut: all seven are asked for", async () => {
	const ids = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];
	await show(chartWidget(ids));
	await expect.poll(() => requests.at(-1)?.target).toEqual({ kind: "monitors", ids });
});

test("a minimized widget's query stops polling", async () => {
	const widget = chartWidget(["m1"]);
	const screen = await show(widget);
	await expect.poll(() => fake.client!.entries()[0]?.polling).toBe(true);
	await screen.rerender({ widget: { ...widget, minimized: { order: 0 } } });
	await expect.poll(() => fake.client!.entries()[0]?.polling).toBe(false);
	await screen.rerender({ widget });
	await expect.poll(() => fake.client!.entries()[0]?.polling).toBe(true);
});

test("chart widget: the empty prompt names what to add", async () => {
	const widget = chartWidget([]);
	const screen = await show(widget);
	await expect.element(screen.getByText(m.widget_empty_add_where_or_monitors())).toBeVisible();
	expect(requests).toEqual([]);
});

test("ticked types with no Where draw nothing beside a searched monitor, and say so", async () => {
	const widget = chartWidget(["m1"]);
	widget.data.layers[0].monitorTypes = ["airnow"];
	const screen = await show(widget);
	await expect.element(screen.getByRole("group", { name: "Chart of Monitor m1" })).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	// A viewer (no dashboard session): the note says what's missing, not how to edit it.
	await expect.element(screen.getByText(/Ticked monitor types aren.t shown/)).toBeInTheDocument();
	expect(frame.textContent).toContain(m.widget_types_need_place_view());
	expect(requests.every((r) => r.target.kind === "monitors")).toBe(true);
});

test("a widget with no layers (None and nothing else) shows its empty state", async () => {
	const widget = chartWidget(["m1"]);
	widget.data.layers = [];
	const screen = await show(widget);
	await expect.element(screen.getByText("Choose what to show in the Data Portal.")).toBeVisible();
	expect(requests).toEqual([]);
	screen.unmount();
	// In the Data Portal's preview it names the page's What section.
	const preview = await show(widget, undefined, true);
	await expect.element(preview.getByText("Choose what to show under What.")).toBeVisible();
});

test("an editor's no-layers state offers no Choose a place (a place can't fix it)", async () => {
	const platform = createMemoryPlatform();
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	const id = await app.index.createBlank();
	app.current = {
		session: (await DocumentSession.open(platform, app.space, id, "t2"))!,
		isStarter: false
	};
	const render_ = (widget: WidgetInstance) =>
		render(ChartWidget, {
			target: frame,
			props: { widget },
			context: new Map<unknown, unknown>([[APP_CONTEXT_KEY, app]])
		});
	const none = chartWidget(["m1"]);
	none.data.layers = [];
	const screen = await render_(none);
	await expect.element(screen.getByText(m.widget_empty_add_layers())).toBeVisible();
	expect(screen.getByRole("button", { name: m.widget_state_choose_place() }).query()).toBeNull();
	screen.unmount();
	// With layers but no place, it still offers one.
	const placeless = await render_(chartWidget([]));
	await expect
		.element(placeless.getByRole("button", { name: m.widget_state_choose_place() }))
		.toBeVisible();
});

test("no data shows the empty state, never an unnamed chart", async () => {
	fake.client = createQueryClient({
		adapters: [
			{
				...fakeAdapter(requests),
				fetch: async (req) => ({
					...(await fakeAdapter(requests).fetch(req, null!, null!)),
					series: []
				})
			}
		],
		metadata: fake.metadata!,
		regions: { resolve: async () => "unsupported" }
	});
	const screen = await show(chartWidget(["m1"]));
	await expect.element(screen.getByText(m.widget_state_empty())).toBeVisible();
	expect(frame.querySelector("[role=group]")).toBeNull();
});

test("the title waits for ready data, so a new range never pairs with the old places", async () => {
	let release!: () => void;
	const gate = new Promise<void>((resolve) => (release = resolve));
	const base = fakeAdapter(requests);
	fake.client = createQueryClient({
		adapters: [
			{
				...base,
				// The first request answers at once; later ones wait for the gate.
				fetch: async (req, ctx, signal) => {
					if (requests.length > 0) await gate;
					return base.fetch(req, ctx, signal);
				}
			}
		],
		metadata: fake.metadata!,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1"]);
	const screen = await show(widget);
	await expect.poll(() => generatedTitle(widget.id)).toBe("PM2.5 · Monitor m1 · Last 30 days");

	const next = chartWidget(["m1", "m2"], { id: widget.id });
	next.data.dateRange = { kind: "trailing", amount: 90, unit: "day" };
	await screen.rerender({ widget: next });
	await expect.poll(() => fake.client!.entries().some((e) => e.inFlight)).toBe(true);
	// Loading the new input: the title is still the old one, not "Monitor m1 · Last 90 days".
	expect(generatedTitle(widget.id)).toBe("PM2.5 · Monitor m1 · Last 30 days");
	release();
	await expect.poll(() => generatedTitle(widget.id)).toBe("PM2.5 · 2 places · Last 90 days");
});

test("the time axis spans the whole date range, not just the days with data", async () => {
	const base = fakeAdapter(requests);
	fake.client = createQueryClient({
		adapters: [
			{
				...base,
				// Data only for the last four days of the range.
				fetch: async (req, ctx, signal) => {
					const data = await base.fetch(req, ctx, signal);
					const end = req.range.end.getTime();
					const days = [4, 3, 2, 1].map((k) =>
						periodStart(new Date(end - k * 86_400_000 + 3_600_000), "day").getTime()
					);
					data.series = data.series.map((s) => ({
						...s,
						points: days.map((t, i) => ({ ...s.points[0], t, mean: 5 + i }))
					}));
					return data;
				}
			}
		],
		metadata: fake.metadata!,
		regions: { resolve: async () => "unsupported" }
	});
	await show(chartWidget(["m1"]));
	await expect.poll(() => frame.querySelector(".u-over")).not.toBeNull();
	const over = frame.querySelector(".u-over") as HTMLElement;
	await userEvent.hover(page.elementLocator(over), {
		position: { x: 1, y: over.getBoundingClientRect().height / 2 }
	});
	const first = resolveRange({ kind: "trailing", amount: 30, unit: "day" }, new Date()).start;
	const readout = () => frame.querySelector("[aria-live='polite']")?.textContent ?? "";
	await expect.poll(readout).toContain(formatPeriod(first, "day"));
	expect(readout()).toContain(m.chart_no_data());
});

test("values show with the catalog's precision", async () => {
	fake.metadata = fixtureMetadata({
		catalog: async () =>
			FIXTURE_CATALOG.map((d) => ({
				...d,
				entryTypes: d.entryTypes.map((e) => ({ ...e, precision: 1 }))
			}))
	});
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests)],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const screen = await show(chartWidget(["m1"]));
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	(chart.element() as HTMLElement).focus();
	await userEvent.keyboard("{Home}");
	// The fake's first value is 5: one decimal reads "5.0".
	await expect
		.poll(() => frame.querySelector("[aria-live='polite']")?.textContent ?? "")
		.toContain("5.0 µg/m³");
});

test("the key names a point place by its source, as the title does", async () => {
	const base = fakeAdapter(requests);
	fake.client = createQueryClient({
		adapters: [
			{
				...base,
				async fetch(req, ctx, signal) {
					const data = await base.fetch(req, ctx, signal);
					return {
						...data,
						places: data.places.map((p) => ({ ...p, name: "ZIP 93721", via: { kind: "point" } }))
					};
				}
			}
		],
		metadata: fake.metadata!,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1"]);
	const screen = await show(widget, "shared");
	await expect
		.poll(() => generatedTitle(widget.id))
		.toBe("PM2.5 · ZIP 93721 (shared location) · Last 30 days");
	await expect
		.element(screen.getByRole("group", { name: "Chart of ZIP 93721 (shared location)" }))
		.toBeVisible();
});

/** A Chart of PM2.5 at `ids` with a burn-status overlay; forecasts for `missing` 404. */
async function showWithBurnStatus(ids: string[], missing: string[] = []) {
	fake.metadata = fixtureMetadata({ catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY] });
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), fakeForecastsAdapter(requests, missing)],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(ids);
	widget.data.layers.push({ dataset: "forecasts", entryType: "burn-status" });
	const screen = await show(widget);
	return { widget, screen };
}

test("burn-status bands render with a legend naming the place", async () => {
	const { widget, screen } = await showWithBurnStatus(["m1"]);
	const key = screen.getByRole("list", { name: "Burn status in Monitor m1" });
	await expect.element(key).toBeVisible();
	// The overlay borrows the main layer's place and asks for days.
	const asked = requests.find((r) => r.target.kind === "monitors" && r.resolution === "day");
	expect(requests.map((r) => r.target)).toContainEqual({ kind: "monitors", ids: ["m1"] });
	expect(asked).toBeDefined();
	// One labeled, outlined swatch per level of the burn-status scale.
	const items = key.getByRole("listitem");
	await expect.element(items.nth(0)).toHaveTextContent("Burning Discouraged");
	await expect.element(items.nth(1)).toHaveTextContent("No Burning Unless Registered");
	for (const chip of frame.querySelectorAll("[data-overlay-swatch]")) {
		expect(chip.getAttribute("data-pattern")).toBeTruthy();
	}
	const patterns = [...frame.querySelectorAll("[data-overlay-swatch]")].map((c) =>
		c.getAttribute("data-pattern")
	);
	expect(new Set(patterns).size).toBe(2);
	// Three days, two runs: two "discouraged" days and one "registered".
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toHaveAttribute("data-day-bands", "3");
	// The band's label on keyboard focus of its legend item, and in the readout.
	(items.nth(0).element() as HTMLElement).focus();
	await expect.element(chart).toHaveAttribute("data-highlight", "discouraged");
	(chart.element() as HTMLElement).focus();
	await userEvent.keyboard("{Home}");
	await expect
		.poll(() => frame.querySelector("[aria-live='polite']")?.textContent ?? "")
		.toContain("Burn status: Burning Discouraged");
	// The title stays about the main layer.
	await expect.poll(() => generatedTitle(widget.id)).toBe("PM2.5 · Monitor m1 · Last 30 days");
	await animationsSettled(frame);
	const results = await axe.run(frame);
	expect(results.violations).toEqual([]);
});

test("an overlay 404 shows its note and the line still draws", async () => {
	const { screen } = await showWithBurnStatus(["m1"], ["m1"]);
	await expect
		.element(screen.getByText("Burn status isn't available for Monitor m1."))
		.toBeVisible();
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	await expect.element(chart).toHaveAttribute("data-day-bands", "0");
	expect(screen.getByRole("list", { name: "Burn status in Monitor m1" }).query()).toBeNull();
});

test("places with different overlays follow the saved place", async () => {
	fake.metadata = fixtureMetadata({ catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY] });
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), fakeForecastsAdapter(requests, ["m1"])],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1", "m2"], {
		options: { overlayFor: { kind: "monitor", id: "m2" } }
	});
	widget.data.layers.push({ dataset: "forecasts", entryType: "burn-status" });
	const screen = await show(widget);
	await expect
		.element(screen.getByRole("list", { name: "Burn status in Monitor m2" }))
		.toBeVisible();
});

test("a monitor set's overlay is fetched for its Overlay for monitor alone", async () => {
	fake.metadata = fixtureMetadata({ catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY] });
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), fakeForecastsAdapter(requests)],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = fresnoChart(["purpleair"]);
	widget.options = { overlayFor: { kind: "monitor", id: "purpleair-2" } };
	widget.data.layers.push({ dataset: "forecasts", entryType: "burn-status" });
	const screen = await show(widget);
	await expect
		.element(screen.getByRole("list", { name: "Burn status in Monitor purpleair-2" }))
		.toBeVisible();
	// One monitor's overlay, asked for once the set's monitors are known; never one per monitor.
	const overlays = requests.filter((r) => r.entryType === "burn-status");
	expect(overlays.map((r) => r.target)).toEqual([{ kind: "monitors", ids: ["purpleair-2"] }]);
});

test("a monitor set's overlay with no Overlay for is the first monitor's", async () => {
	fake.metadata = fixtureMetadata({ catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY] });
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), fakeForecastsAdapter(requests)],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = fresnoChart(["purpleair"]);
	widget.data.layers.push({ dataset: "forecasts", entryType: "burn-status" });
	const screen = await show(widget);
	await expect
		.element(screen.getByRole("list", { name: "Burn status in Monitor purpleair-1" }))
		.toBeVisible();
});

/** Weather and pesticide use as the dashboard maps them, both answering for monitors here. */
const NUMBER_DATASETS = mapDatasetCatalog({
	datasets: [WEATHER_DATASET, PESTICIDE_USE_DATASET]
} as Parameters<typeof mapDatasetCatalog>[0]).map((d) => ({ ...d, geographies: ["monitor"] }));

/** A Chart whose layers are `layers` (the first with the place `m1`), with number adapters. */
async function showLayers(
	layers: { dataset: string; entryType: string }[],
	adapters: Parameters<typeof createQueryClient>[0]["adapters"]
) {
	fake.metadata = fixtureMetadata({
		catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY, ...NUMBER_DATASETS]
	});
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), fakeForecastsAdapter(requests), ...adapters],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1"]);
	const [first, ...rest] = layers;
	setLayers(widget, [first, ...rest]);
	const screen = await show(widget);
	return { widget, screen };
}

const PM25 = { dataset: "air-quality", entryType: "pm25" };
const POUNDS = { dataset: "pesticide-use", entryType: "pounds-applied" };
const RAIN = { dataset: "weather", entryType: "precipitation" };
const pesticides = (opts: Parameters<typeof fakeNumberAdapter>[2] = {}) =>
	fakeNumberAdapter("pesticide-use", requests, { offered: ["month", "year"], ...opts });

test("an empty pesticide strip says no use reported", async () => {
	const { screen } = await showLayers([PM25, POUNDS], [pesticides({ values: [] })]);
	await expect.element(screen.getByText(m.data_none_pesticides(), { exact: true })).toBeVisible();
	// The main chart is unaffected: no error, and its line draws.
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	expect(screen.getByText(m.widget_state_error()).query()).toBeNull();
	// Pesticide use offers month and year only, so Automatic makes the whole dataset monthly.
	expect(requests.find((r) => r.entryType === "pounds-applied")?.resolution).toBe("month");
	expect(requests.find((r) => r.entryType === "pm25")?.resolution).toBe("month");
});

test("a pesticide-only widget with no use says so, not an error", async () => {
	const { screen } = await showLayers([POUNDS], [pesticides({ values: [] })]);
	await expect.element(screen.getByText(m.data_none_pesticides(), { exact: true })).toBeVisible();
	expect(screen.getByText(m.widget_state_error()).query()).toBeNull();
	expect(screen.getByText(m.widget_state_empty()).query()).toBeNull();
});

test("a pesticide-only widget draws its months as bars", async () => {
	const { screen } = await showLayers([POUNDS], [pesticides({ values: [1200, 340] })]);
	const chart = screen.getByRole("group", { name: "Chart of Region county:m1" });
	await expect.element(chart).toHaveAttribute("data-bars", "2");
});

test("the legend names the station and its distance", async () => {
	const source = { id: "80", name: "CIMIS #80 Fresno State", distance: 4.2, inside: false };
	const { screen } = await showLayers(
		[PM25, RAIN],
		[fakeNumberAdapter("weather", requests, { source })]
	);
	await expect
		.element(screen.getByText("Precipitation · CIMIS #80 Fresno State (4.2 mi away)"))
		.toBeVisible();
	await expect.element(screen.getByText("Precipitation (in)", { exact: true })).toBeVisible();
	await expect.poll(() => frame.querySelectorAll("[data-strip] canvas").length).toBe(1);
	await animationsSettled(frame);
	expect((await axe.run(frame)).violations).toEqual([]);
});

test("the legend names the active filters", async () => {
	const { screen } = await showLayers(
		[PM25, POUNDS],
		[pesticides({ values: [1200, 340], filters: ["Chlorpyrifos", "Grapes"] })]
	);
	await expect
		.element(screen.getByText("Pounds Applied · Chlorpyrifos · Grapes · Monitor m1"))
		.toBeVisible();
	// The dataset is monthly (Automatic): the main is its monthly figure, the strip lines up with it.
	await expect
		.element(screen.getByText("Average of 24-hour averages", { exact: true }))
		.toBeVisible();
	expect(requests.filter((r) => r.resolution !== "month")).toEqual([]);
});

test("a gone filter shows in its strip and the chart still draws", async () => {
	const { screen } = await showLayers([PM25, POUNDS], [pesticides({ unavailable: "filter-gone" })]);
	await expect.element(screen.getByText(m.data_unavailable_filter_gone())).toBeVisible();
	await expect.element(screen.getByText("Pounds Applied (lbs)", { exact: true })).toBeVisible();
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
});

test("a pre-spec widget renders as before", async () => {
	const { screen } = await showWithBurnStatus(["m1"]);
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toHaveAttribute("data-day-bands", "3");
	expect(frame.querySelectorAll("[data-strip]")).toHaveLength(0);
	expect(frame.querySelectorAll("canvas")).toHaveLength(1);
	await expect.element(chart).toHaveAttribute("data-bars", "0");
	// The burn-status request isn't pinned: it asks for days as spec 3 did.
	expect(requests.find((r) => r.entryType === "burn-status")?.resolution).toBe("day");
});

test("a weather-only chart names the station, and a summed main is a total", async () => {
	const source = { id: "80", name: "CIMIS #80 Fresno State", distance: 4.2, inside: false };
	const { screen } = await showLayers([RAIN], [fakeNumberAdapter("weather", requests, { source })]);
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect
		.element(key.getByText("Daily total · CIMIS #80 Fresno State (4.2 mi away)", { exact: true }))
		.toBeVisible();
	expect(key.getByText(m.chart_series_day()).query()).toBeNull();
});

test("an averaged main is named by its figure, with no source to name", async () => {
	const screen = await show(chartWidget(["m1"]));
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.element(key.getByText("24-hour average", { exact: true })).toBeVisible();
	expect(key.getByText(m.chart_series_day()).query()).toBeNull();
});

/** `fakeAdapter`, each point also carrying the figure asked for: 41, null, 43 (+ the place). */
function figureAdapter(): ReturnType<typeof fakeAdapter> {
	const base = fakeAdapter(requests);
	return {
		...base,
		async fetch(req, ctx, signal) {
			const data = await base.fetch(req, ctx, signal);
			if (!req.figure) return data;
			return {
				...data,
				series: data.series.map((s, n) => ({
					...s,
					points: s.points.map((p, i) => ({
						...p,
						figure: i === 1 ? null : 41 + i + n,
						final: true
					}))
				}))
			};
		}
	};
}

async function showFigures(widget: WidgetInstance) {
	fake.client = createQueryClient({
		adapters: [figureAdapter()],
		metadata: fake.metadata!,
		regions: { resolve: async () => "unsupported" }
	});
	const screen = await show(widget);
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	return { screen, chart };
}

const readout = () => frame.querySelector("[aria-live='polite']")?.textContent ?? "";

test("a daily ozone chart shows max_1h, named by daily_statistic_label", async () => {
	const widget = chartWidget(["m1"]);
	widget.data.layers[0] = { ...widget.data.layers[0], entryType: "o3" };
	widget.data.resolution = "day";
	const { screen, chart } = await showFigures(widget);
	expect(requests.at(-1)!.figure).toBe("max_1h");
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.element(key.getByText("Highest 1-hour average", { exact: true })).toBeVisible();
	(chart.element() as HTMLElement).focus();
	await userEvent.keyboard("{Home}");
	// The figure (41), never the plain mean (5).
	await expect.poll(readout).toContain("41 µg/m³");
});

test("a monthly pm25 chart shows daily_statistic_mean; a null month is not enough data", async () => {
	const widget = chartWidget(["m1"]);
	widget.data.dateRange = { kind: "custom", start: "2026-01-01", end: "2026-06-30" };
	widget.data.resolution = "month";
	const { screen, chart } = await showFigures(widget);
	expect(requests.at(-1)!.resolution).toBe("month");
	expect(requests.at(-1)!.figure).toBe("daily_statistic_mean");
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.element(key.getByText("Average of 24-hour averages", { exact: true })).toBeVisible();
	(chart.element() as HTMLElement).focus();
	await userEvent.keyboard("{Home}");
	await expect.poll(readout).toContain("41 µg/m³");
	await userEvent.keyboard("{ArrowRight}");
	await expect.poll(readout).toContain(m.data_not_enough());
});

test("a weather main shows its plain mean, with no figure asked for", async () => {
	const { screen } = await showLayers(
		[{ dataset: "weather", entryType: "temperature" }],
		[fakeNumberAdapter("weather", requests)]
	);
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.element(key.getByText(m.chart_series_day(), { exact: true })).toBeVisible();
	expect(requests.length).toBeGreaterThan(0);
	for (const r of requests) expect(r.figure).toBeUndefined();
});

test("a stored level outside the levels (a quarter, from a link) says it can't be drawn", async () => {
	const widget = chartWidget(["m1"]);
	(widget.data as { resolution?: string }).resolution = "quarter";
	const screen = await show(widget);
	await expect
		.element(screen.getByText(m.widget_state_unavailable_no_resolution_view()))
		.toBeVisible();
	expect(requests).toEqual([]);
});

test("a stored level the main layer doesn't offer says it can't be drawn", async () => {
	fake.metadata = fixtureMetadata({
		catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY, ...NUMBER_DATASETS]
	});
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), pesticides({ values: [1200] })],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1"]);
	widget.data.resolution = "day";
	setLayers(widget, [{ ...POUNDS }]);
	const screen = await show(widget);
	await expect
		.element(screen.getByText(m.widget_state_unavailable_no_resolution_view()))
		.toBeVisible();
});

test("a daily chart from an untrusted document draws without pesticide use and says why", async () => {
	fake.metadata = fixtureMetadata({
		catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY, ...NUMBER_DATASETS]
	});
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests), pesticides({ values: [1200] })],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1"]);
	widget.data.resolution = "day";
	setLayers(widget, [{ ...PM25 }, { ...POUNDS }]);
	const screen = await show(widget);
	await expect
		.element(
			screen.getByText(
				m.widget_layer_not_lined_up_view({ dataset: "Pesticide Use", level: "daily" }),
				{
					exact: true
				}
			)
		)
		.toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	expect(frame.querySelector("[data-strip]")).toBeNull();
	expect(requests.some((r) => r.entryType === "pounds-applied")).toBe(false);
});

test("an overlay is fetched alongside the main, at the dataset's resolution", async () => {
	fake.metadata = fixtureMetadata({
		catalog: async () => [...FIXTURE_CATALOG, FORECASTS_ENTRY, ...NUMBER_DATASETS]
	});
	fake.client = createQueryClient({
		adapters: [
			// The air-quality fake refuses the county here.
			{ ...fakeAdapter(requests), target: async () => ({ unavailable: "place-unsupported" }) },
			// Weather would answer for the county (as a monitor's series, to keep the fake small).
			{
				...fakeNumberAdapter("weather", requests),
				target: async () => ({ kind: "monitors", ids: ["m1"] })
			}
		],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget([]);
	widget.data.place = { kind: "region", type: "county", code: "06019" };
	widget.data.layers = [{ ...PM25 }, { ...RAIN }];
	const screen = await show(widget);
	await expect
		.element(screen.getByText(m.widget_state_unavailable_place_unsupported()))
		.toBeVisible();
	// It doesn't wait for the main: both are asked for at the dataset's (daily) resolution.
	await expect
		.poll(() => requests.filter((r) => r.entryType === "precipitation").map((r) => r.resolution))
		.toEqual(["day"]);
});

test("a saved threshold draws a labeled line and names its level in the key", async () => {
	const screen = await show(
		chartWidget(["m1"], { thresholds: [{ level: "unhealthy-sensitive" }] })
	);
	const chart = screen.getByRole("group", { name: "Chart of Monitor m1" });
	await expect.element(chart).toHaveAttribute("data-threshold", "35.4");
	await expect.element(chart.getByText("Unhealthy for Sensitive Groups").last()).toBeVisible();
	expect(frame.querySelector("[data-threshold-key]")?.textContent).toContain(
		"Unhealthy for Sensitive Groups"
	);
});

test("Off draws no line", async () => {
	const screen = await show(chartWidget(["m1"]));
	await expect.element(screen.getByRole("group", { name: "Chart of Monitor m1" })).toBeVisible();
	await expect.poll(() => frame.querySelector("canvas")).not.toBeNull();
	expect(frame.querySelector("[data-threshold]")).toBeNull();
	expect(frame.querySelector("[data-threshold-key]")).toBeNull();
});

test("a level missing from the scale draws no line and says so, never the default", async () => {
	const screen = await show(chartWidget(["m1"], { thresholds: [{ level: "gone" }] }));
	await expect.element(screen.getByText(m.chart_level_line_missing())).toBeVisible();
	expect(frame.querySelector("[data-threshold]")).toBeNull();
});
