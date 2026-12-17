import "../../../app.css";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { toast } from "svelte-sonner";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { AdapterRequest } from "$lib/data/adapters/registry";
import type { MetadataSource } from "$lib/data/metadata";
import { createQueryClient, type QueryClient } from "$lib/data/query/client";
import { mapDatasetCatalog } from "$lib/data/metadata";
import { PESTICIDE_USE_DATASET, WEATHER_DATASET } from "$lib/data/testing/dataset-catalog";
import { FIXTURE_CATALOG, fixtureMetadata } from "$lib/data/testing/fixtures";
import type { Dashboard, Rect, WidgetInstance } from "$lib/documents/schema";
import { m } from "$lib/paraglide/messages.js";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import { DocumentSession } from "$lib/store/document-session.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import Harness from "$lib/components/dashboard/test-harness/Harness.svelte";
import { chartType } from "./index";
import {
	PM25_LEVELS,
	chartWidget,
	fakeAdapter,
	fakeNumberAdapter
} from "../shared/test-harness/fake-data";

const fake = vi.hoisted(() => ({
	client: undefined as QueryClient | undefined,
	metadata: undefined as MetadataSource | undefined
}));
vi.mock("$lib/data", () => ({
	getQueryClient: () => fake.client!,
	getMetadata: () => fake.metadata!
}));

beforeEach(async () => {
	await page.viewport(1280, 800);
	const requests: AdapterRequest[] = [];
	fake.metadata = fixtureMetadata({ levels: async () => PM25_LEVELS });
	fake.client = createQueryClient({
		adapters: [fakeAdapter(requests)],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
});

afterEach(() => toast.dismiss());

/** A dashboard holding `widget` alone, rendered in the grid. */
async function showInDashboard(widget: WidgetInstance) {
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
	app.current = { session, isStarter: false };
	return render(Harness, { context: new Map([[APP_CONTEXT_KEY, app]]) });
}

/** The plot's canvas height in CSS pixels, once the chart has drawn at its settled size. */
async function plotHeight(): Promise<number> {
	await expect.poll(() => document.querySelector("[role=group] canvas")).not.toBeNull();
	const canvas = document.querySelector<HTMLCanvasElement>("[role=group] canvas")!;
	// uPlot's canvas fills the plot area; wait until it matches the area's final size.
	const area = canvas.closest<HTMLElement>("[role=group] > .relative")!;
	await expect
		.poll(() => Math.round(canvas.getBoundingClientRect().height), { interval: 100 })
		.toBe(area.clientHeight);
	return canvas.getBoundingClientRect().height;
}

const rect = { x: 0, y: 0, ...chartType.defaultSize };

test("the default size leaves a usable plot under the six-level key", async () => {
	expect(chartType.defaultSize).toEqual({ w: 3, h: 6 });
	const screen = await showInDashboard(chartWidget(["m1"], {}, rect));
	const key = screen.getByRole("list", { name: m.chart_level_key() });
	await expect.element(key).toBeVisible();
	// Every level, with its full name.
	for (const level of PM25_LEVELS) {
		await expect.element(key.getByText(level.label, { exact: true })).toBeVisible();
	}
	const height = await plotHeight();
	console.log(`plot height, default size, no note: ${height}px`);
	expect(height).toBeGreaterThanOrEqual(120);
});

/** A Chart of PM2.5 in seven counties (a Where selection: five are drawn, two counted). */
function areas(at: Rect): WidgetInstance {
	const widget = chartWidget([], {}, at);
	widget.data.layers = [{ dataset: "air-quality", entryType: "pm25" }];
	widget.data.selection = {
		kind: "regions",
		ids: ["a1", "a2", "a3", "a4", "a5", "a6", "a7"].map((c) => `county:${c}`)
	};
	return widget;
}

test("with seven places in the key the plot stays usable", async () => {
	const screen = await showInDashboard(areas(rect));
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.poll(() => key.getByRole("listitem").elements().length).toBe(7);
	const height = await plotHeight();
	console.log(`plot height, default size, seven places: ${height}px`);
	expect(height).toBeGreaterThanOrEqual(80);
});

test("the minimum size still leaves a usable plot, even with seven places", async () => {
	const min = { x: 0, y: 0, ...chartType.minSize };
	const screen = await showInDashboard(areas(min));
	const key = screen.getByRole("list", { name: m.chart_series_key() });
	await expect.poll(() => key.getByRole("listitem").elements().length).toBe(7);
	const height = await plotHeight();
	console.log(
		`plot height, minimum size ${chartType.minSize.w}×${chartType.minSize.h}: ${height}px`
	);
	expect(height).toBeGreaterThanOrEqual(80);
});

test("with two strips the main plot keeps half the plot area", async () => {
	const requests: AdapterRequest[] = [];
	const numbers = mapDatasetCatalog({
		datasets: [WEATHER_DATASET, PESTICIDE_USE_DATASET]
	} as Parameters<typeof mapDatasetCatalog>[0]).map((d) => ({ ...d, geographies: ["monitor"] }));
	fake.metadata = fixtureMetadata({
		catalog: async () => [...FIXTURE_CATALOG, ...numbers],
		levels: async () => PM25_LEVELS
	});
	fake.client = createQueryClient({
		adapters: [
			fakeAdapter(requests),
			fakeNumberAdapter("weather", requests),
			fakeNumberAdapter("pesticide-use", requests, {
				offered: ["month", "year"],
				values: [1200, 340]
			})
		],
		metadata: fake.metadata,
		regions: { resolve: async () => "unsupported" }
	});
	const widget = chartWidget(["m1"], {}, rect);
	widget.data.layers.push(
		{ dataset: "weather", entryType: "precipitation" },
		{ dataset: "pesticide-use", entryType: "pounds-applied" }
	);
	await showInDashboard(widget);
	await expect.poll(() => document.querySelectorAll("[data-strip] canvas").length).toBe(2);
	const area = document.querySelector<HTMLElement>("[role=group] > .relative")!;
	/** One reading of the main plot, its drawing, and the strips. */
	const measure = () => {
		const canvas = document.querySelector<HTMLCanvasElement>("[role=group] canvas")!;
		const plot = canvas.closest(".uplot")!.parentElement!;
		const height = Math.round(canvas.getBoundingClientRect().height);
		const strips = [...document.querySelectorAll<HTMLElement>("[data-strip]")];
		const used = strips.reduce((sum, s) => sum + s.getBoundingClientRect().height, 0);
		return { height, drawn: height === plot.clientHeight, used, area: area.clientHeight };
	};
	// The strips take their share of the area at once; the main plot redraws to the rest only
	// once any resize animation is over. Wait for one reading where it has drawn at its plot's
	// final height and, with the strips and their gaps, fills the area.
	let settled = measure();
	await expect
		.poll(() => {
			settled = measure();
			return settled.drawn && Math.abs(settled.height + settled.used - settled.area) < 16;
		})
		.toBe(true);
	const { height } = settled;
	console.log(`main plot height with two strips, default size: ${height}px of ${settled.area}px`);
	expect(height).toBeGreaterThanOrEqual(settled.area / 2 - 1);
});
