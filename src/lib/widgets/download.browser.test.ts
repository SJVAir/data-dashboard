import "../../app.css";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { toast } from "svelte-sonner";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import metaFixture from "../../../e2e/fixtures/hpi-meta.json";
import tractFixture from "../../../e2e/fixtures/hpi-tract.json";
import Harness from "$lib/components/dashboard/test-harness/Harness.svelte";
import type { AdapterRequest, RegionResolver } from "$lib/data/adapters/registry";
import type { MetadataSource } from "$lib/data/metadata";
import { createQueryClient, type QueryClient } from "$lib/data/query/client";
import { FIXTURE_CATALOG, fixtureMetadata } from "$lib/data/testing/fixtures";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { m } from "$lib/paraglide/messages.js";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { chartWidget, fakeAdapter } from "./shared/test-harness/fake-data";

const fake = vi.hoisted(() => ({
	client: undefined as QueryClient | undefined,
	metadata: undefined as MetadataSource | undefined
}));
vi.mock("$lib/data", () => ({
	getQueryClient: () => fake.client!,
	getMetadata: () => fake.metadata!,
	// A tract place needs no resolving; the import only has to find the export.
	getResolvers: () => ({})
}));

// The profile's data: the meta and one tract record (the real tract resolution runs).
vi.mock("$lib/data/hpi-meta", () => ({
	HPI_OUTLINE: "outline",
	hpiScale: (meta: HPIMeta, field: string) =>
		field === "outline"
			? (meta.outline ?? null)
			: ((meta.scales as Record<string, unknown>)[field] ?? null),
	hpiMeta: async () => metaFixture.data,
	hpiTract: async () => tractFixture.data
}));

// Ranked tracts' list: the tract fixture, listed for any area.
vi.mock("$lib/data/hpi-tracts", async (orig) => ({
	...(await orig<object>()),
	hpiTractsIn: async (_areas: unknown, leastHealthyOnly: boolean) => ({
		tracts: leastHealthyOnly
			? [tractFixture.data]
			: [tractFixture.data, { ...tractFixture.data, tract: "06019009999" }],
		missing: []
	})
}));

let requests: AdapterRequest[];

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
});
afterEach(() => toast.dismiss());

function dashboard(widgets: WidgetInstance[]): Dashboard {
	return {
		kind: "dashboard",
		schemaVersion: 1,
		id: "d1",
		name: "Test",
		version: 0,
		createdAt: "2026-11-01T00:00:00.000Z",
		updatedAt: "2026-11-01T00:00:00.000Z",
		body: { widgets }
	};
}

async function show(widgets: WidgetInstance[]) {
	const platform = createMemoryPlatform();
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	await render(Harness, {
		props: { view: dashboard(widgets) },
		context: new Map([[APP_CONTEXT_KEY, app]])
	});
	return platform;
}

const items = () =>
	[...document.querySelectorAll('[role="menuitem"]')].map((el) => el.textContent?.trim());

test.each([
	["chart", "chart"],
	["data-table", "data-table"]
])("the %s menu has Download data (CSV), which saves text/csv", async (_name, type) => {
	const platform = await show([
		{ ...chartWidget(["m1"], { title: "Readings" }), type, rect: { x: 0, y: 0, w: 6, h: 8 } }
	]);
	await page.getByRole("button", { name: "Actions for Readings" }).click();
	await expect.element(page.getByRole("menuitem", { name: m.widget_download_csv() })).toBeVisible();
	await page.getByRole("menuitem", { name: m.widget_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	const saved = platform.files.saved[0];
	expect(saved.type).toBe("text/csv");
	expect(saved.name).toMatch(/^pm25-monitor-m1-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
	const lines = saved.contents.split("\r\n");
	expect(lines[0]).toContain("period_start");
	expect(lines).toHaveLength(5);
	// One place, daily view, so the worst hour is carried.
	expect(lines[1].split(",")[11]).toBe("12");
});

test("a placeholder widget's menu has no download", async () => {
	await show([
		{
			id: "p",
			type: "placeholder",
			title: "Plain",
			rect: { x: 0, y: 0, w: 6, h: 4 },
			data: { layers: [] }
		}
	]);
	await page.getByRole("button", { name: "Actions for Plain" }).click();
	await expect.element(page.getByRole("menuitem", { name: "Fullscreen" })).toBeVisible();
	expect(items()).not.toContain(m.widget_download_csv());
});

test("the Data table has its own Download CSV button", async () => {
	const platform = await show([
		{ ...chartWidget(["m1", "m2"]), type: "data-table", rect: { x: 0, y: 0, w: 6, h: 8 } }
	]);
	await page.getByRole("button", { name: m.table_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	const lines = platform.files.saved[0].contents.split("\r\n");
	// Two places: three days each, and no worst hour.
	expect(lines).toHaveLength(8);
	expect(lines[1].split(",")[11]).toBe("");
	expect(platform.files.saved[0].name).toContain("pm25-2-places-");
});

test("a minimized data widget's taskbar menu has Download data (CSV)", async () => {
	const platform = await show([
		{
			...chartWidget(["m1"], { title: "Readings" }),
			rect: { x: 0, y: 0, w: 6, h: 8 },
			minimized: { order: 0 }
		}
	]);
	await page
		.getByTestId(
			`taskbar-${document.querySelector("[data-testid^=taskbar-]")!.getAttribute("data-testid")!.slice(8)}`
		)
		.click({ button: "right" });
	await page.getByRole("menuitem", { name: m.widget_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	expect(platform.files.saved[0].type).toBe("text/csv");
});

test("the CSV has every place, past the widget's on-screen cap", async () => {
	const ids = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];
	const platform = await show([
		{ ...chartWidget(ids, { title: "Readings" }), rect: { x: 0, y: 0, w: 6, h: 8 } }
	]);
	await page.getByRole("button", { name: "Actions for Readings" }).click();
	await page.getByRole("menuitem", { name: m.widget_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	const rows = platform.files.saved[0].contents.trim().split("\r\n").slice(1);
	expect(new Set(rows.map((r) => r.split(",")[3]))).toEqual(new Set(ids));
	expect(platform.files.saved[0].name).toContain("pm25-7-places-");
});

test("the file name's dates come from when the data was fetched", async () => {
	const base = fakeAdapter(requests);
	fake.client = createQueryClient({
		adapters: [
			{
				...base,
				fetch: async (req, ctx, signal) => ({
					...(await base.fetch(req, ctx, signal)),
					// Noon Pacific, January 15, 2026.
					fetchedAt: Date.UTC(2026, 0, 15, 20)
				})
			}
		],
		metadata: fake.metadata!,
		regions: { resolve: async () => "unsupported" }
	});
	const platform = await show([
		{ ...chartWidget(["m1"]), type: "data-table", rect: { x: 0, y: 0, w: 6, h: 8 } }
	]);
	await page.getByRole("button", { name: m.table_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	expect(platform.files.saved[0].name).toBe("pm25-monitor-m1-2025-12-17-to-2026-01-15.csv");
});

test("while the CSV is prepared the button is disabled, a toast says so, and it saves once", async () => {
	const platform = await show([
		{ ...chartWidget(["m1"]), type: "data-table", rect: { x: 0, y: 0, w: 6, h: 8 } }
	]);
	const button = page.getByRole("button", { name: m.table_download_csv() });
	await expect.element(button).toBeEnabled();
	// The download reads the catalog again: hold it until the checks below are done.
	let release!: () => void;
	const gate = new Promise<void>((resolve) => (release = resolve));
	fake.metadata = fixtureMetadata({ catalog: () => gate.then(() => FIXTURE_CATALOG) });
	const el = button.element() as HTMLButtonElement;
	// A double click: both land before the page can update.
	el.click();
	el.click();
	await expect.element(button).toBeDisabled();
	await expect.element(page.getByText(m.widget_download_csv_pending())).toBeVisible();
	release();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	await expect.element(button).toBeEnabled();
	await new Promise((r) => setTimeout(r, 100));
	expect(platform.files.saved).toHaveLength(1);
});

test("a profile's menu downloads its CSV through the platform", async () => {
	const meta = metaFixture.data as unknown as HPIMeta;
	const tract = tractFixture.data as unknown as HPITract;
	const platform = await show([
		{
			id: "p1",
			type: "hpi-profile",
			title: "Profile",
			rect: { x: 0, y: 0, w: 6, h: 10 },
			data: {
				place: { kind: "region", type: "tract", code: tract.tract },
				layers: [{ dataset: "hpi" }]
			}
		}
	]);
	await page.getByRole("button", { name: "Actions for Profile" }).click();
	await page.getByRole("menuitem", { name: m.widget_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	const saved = platform.files.saved[0];
	expect(saved.type).toBe("text/csv");
	expect(saved.name).toMatch(/^neighborhood-profile-.*\.csv$/);
	const lines = saved.contents.split("\r\n");
	const credit = m.hpi_profile_credit({ credit: meta.attribution.credit });
	expect(credit.startsWith("Data: ")).toBe(true);
	expect(lines[0]).toBe(`"${credit.replaceAll('"', '""')}"`);
	expect(lines).toContain("tract,tract_name,group,entry_type,field,value,unit,percentile");
	expect(saved.contents).toContain(tract.tract);
});

function withHpiCatalog() {
	const catalog = [
		...FIXTURE_CATALOG,
		{
			id: "hpi",
			label: "Healthy Places Index",
			geographies: [],
			entryTypes: [{ id: "hpi-score", label: "Healthy Places Index score", units: "score" }]
		}
	] as unknown as typeof FIXTURE_CATALOG;
	fake.metadata = fixtureMetadata({ catalog: async () => catalog });
}

const RANKED: WidgetInstance = {
	id: "r1",
	type: "hpi-ranked",
	title: "Ranked",
	rect: { x: 0, y: 0, w: 6, h: 10 },
	data: { layers: [{ dataset: "hpi", entryType: "hpi-score" }] }
};

test("Ranked tracts' menu downloads its CSV through the platform", async () => {
	const meta = metaFixture.data as unknown as HPIMeta;
	const tract = tractFixture.data as unknown as HPITract;
	withHpiCatalog();
	const platform = await show([RANKED]);
	await page.getByRole("button", { name: "Actions for Ranked" }).click();
	await page.getByRole("menuitem", { name: m.widget_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	const saved = platform.files.saved[0];
	expect(saved.type).toBe("text/csv");
	expect(saved.name).toBe("ranked-tracts-san-joaquin-valley.csv");
	const lines = saved.contents.split("\r\n");
	const credit = m.hpi_profile_credit({ credit: meta.attribution.credit });
	expect(lines[0]).toBe(`"${credit.replaceAll('"', '""')}"`);
	expect(lines).toContain(
		"tract,tract_name,least_healthy_25pct,hpi-score_value,hpi-score_unit,hpi-score_percentile"
	);
	expect(saved.contents).toContain(tract.tract);
});

test("a read-only view's held switch is what the menu downloads", async () => {
	withHpiCatalog();
	const platform = await show([RANKED]);
	await page.getByRole("switch", { name: m.hpi_ranked_least_healthy_only() }).click();
	await page.getByRole("button", { name: "Actions for Ranked" }).click();
	await page.getByRole("menuitem", { name: m.widget_download_csv() }).click();
	await expect.poll(() => platform.files.saved.length).toBe(1);
	const saved = platform.files.saved[0];
	expect(saved.contents).toContain(m.hpi_ranked_csv_least_healthy_only());
	expect(saved.contents).toContain((tractFixture.data as HPITract).tract);
	expect(saved.contents).not.toContain("06019009999");
});
