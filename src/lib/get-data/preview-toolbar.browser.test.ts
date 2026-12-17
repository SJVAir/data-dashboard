import "../../app.css";
import type { Feature } from "geojson";
import { getHPIMeta, getHPIValues, getMonitors } from "@sjvair/sdk";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { createNowClient } from "$lib/data/now/client";
import { resetHpiMeta } from "$lib/data/hpi-meta";
import type { CatalogEntry } from "$lib/data/metadata";
import type { QueryClient } from "$lib/data/query/client";
import { FIXTURE_CATALOG } from "$lib/data/testing/fixtures";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { m } from "$lib/paraglide/messages.js";
import { setPlatform } from "$lib/platform";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import type { DocumentSession } from "$lib/store/document-session.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import { makeDoc } from "$lib/sync/test-support";
import { mapConfig } from "$lib/widgets/map/host/config";
import { regionShapes, regionTypeShapes } from "$lib/widgets/map/regions";
import {
	fakeMaps,
	fakeToolbars,
	type FakeMap
} from "$lib/widgets/map/test-harness/fake-map.svelte";
import { openSection } from "../../test/sections";
import { draftChanged, editDraft, saveEdit } from "./edit";
import type { Draft } from "./draft.svelte";
import GetDataView from "./GetDataView.svelte";

// The Data Portal's preview of a Map, over the Map tests' stand-in for map-sdk (no WebGL, no
// MapTiler): its toolbar is a plain control per row.
vi.mock("@sjvair/map-sdk", async (original) => {
	const sdk = await original<typeof import("@sjvair/map-sdk")>();
	const { createFakeLens, createFakeMap } =
		await import("$lib/widgets/map/test-harness/fake-map.svelte");
	const { default: MapView } = await import("$lib/widgets/map/test-harness/FakeMapView.svelte");
	const { default: Legend } = await import("$lib/widgets/map/test-harness/FakeLegend.svelte");
	const { default: OptionsToolbar } =
		await import("$lib/widgets/map/test-harness/FakeOptionsToolbar.svelte");
	const plugin = (kind: string) => (options: { id?: string }) => ({
		id: options.id ?? kind,
		kind,
		options
	});
	return {
		createMap: createFakeMap,
		MapView,
		Legend,
		OptionsToolbar,
		monitorsOptions: sdk.monitorsOptions,
		settingsGroup: sdk.settingsGroup,
		hmsOptions: sdk.hmsOptions,
		focusAreaPlugin: (options: { id?: string }) => ({
			id: options.id ?? "focus-area",
			kind: "focus",
			options,
			focus: { geometry: null },
			set() {}
		}),
		monitorsPlugin: plugin("monitors"),
		regionsPlugin: plugin("regions"),
		hmsSmokePlugin: plugin("hms-smoke"),
		hmsFirePlugin: plugin("hms-fire"),
		pointsPlugin: plugin("points"),
		schoolsPlugin: plugin("schools"),
		shapesPlugin: plugin("shapes"),
		shapesLens: createFakeLens,
		cleanFires: (d: unknown[]) => d,
		groupFires: () => [],
		maptilerMap: (map: { gl: unknown }) => map.gl,
		geometryBbox: () => [0, 0, 1, 1]
	};
});
vi.mock("@sjvair/sdk", async (original) => ({
	...(await original<typeof import("@sjvair/sdk")>()),
	getMonitors: vi.fn(),
	getHMSSmoke: vi.fn(async () => []),
	getHMSFire: vi.fn(async () => []),
	getHPIMeta: vi.fn(),
	getHPIValues: vi.fn(),
	// The Where's tracts (the Map's HPI draws only those): none, so no request leaves the test.
	getHPITracts: vi.fn(async () => []),
	getRegionsMeta: vi.fn(async () => ({}))
}));
vi.mock("$lib/widgets/map/host/metadata", () => ({ mapMetadata: () => ({}) }));
vi.mock("$lib/widgets/map/host/config", () => ({ mapConfig: vi.fn() }));
vi.mock("$lib/widgets/map/regions", async (original) => ({
	...(await original<typeof import("$lib/widgets/map/regions")>()),
	regionShapes: vi.fn(),
	regionTypeShapes: vi.fn()
}));
const fake = vi.hoisted(() => ({
	client: undefined as unknown as QueryClient,
	catalog: [] as CatalogEntry[]
}));
vi.mock("$lib/data", async () => {
	const { fixtureMetadata } = await import("$lib/data/testing/fixtures");
	return {
		adapterOffers: () => [{ id: "air-quality" }],
		getQueryClient: () => fake.client,
		getMetadata: () =>
			fixtureMetadata({
				catalog: async () => fake.catalog,
				guidelinePollutants: async () => ["pm25"]
			}),
		getResolvers: () => ({
			regions: { resolve: async () => ({ id: "r019", name: "Fresno County" }) },
			locations: { resolve: async () => null },
			points: { keys: async () => [] }
		}),
		placeRegion: async () => null
	};
});
const nowClient = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock("$lib/data/now", () => ({ getNowClient: () => nowClient.current }));
vi.mock("$lib/places/host", async (original) => {
	const actual = await original<typeof import("$lib/places/host")>();
	return {
		...actual,
		directoryFor: (...args: Parameters<typeof actual.directoryFor>) => ({
			...actual.directoryFor(...args),
			regionTypes: async () => []
		})
	};
});
vi.mock("./sources", () => ({
	stationsForLayer: async () => [],
	searchPesticides: async () => ({ results: [], more: false }),
	pesticideMeta: async () => ({ years: [] }),
	filterLabels: async () => ({}),
	filterSummary: async () => [],
	FilterGone: class extends Error {}
}));

/** Names every layer's place "Fresno County" (the preview's title). */
function namingClient(): QueryClient {
	return {
		subscribe(_input, listener) {
			const emit = () =>
				queueMicrotask(() =>
					listener({
						status: "ready",
						data: {
							series: [],
							places: [{ place: "region:county:019", name: "Fresno County" }],
							resolution: "hour",
							fromRaw: false,
							processor: null,
							fetchedAt: 0
						}
					})
				);
			emit();
			return { update: emit, setPolling() {}, retry() {}, unsubscribe() {}, key: null };
		},
		refetch() {},
		entries: () => [],
		onChange: () => () => {}
	};
}

const SQUARE: Feature = {
	type: "Feature",
	properties: { name: "Fresno County" },
	geometry: {
		type: "Polygon",
		coordinates: [
			[
				[0, 0],
				[1, 0],
				[1, 1],
				[0, 0]
			]
		]
	}
};

/** A monitor's latest reading. */
function reading(id: string, type: string) {
	return {
		id,
		name: `Monitor ${id}`,
		type,
		is_active: true,
		is_sjvair: true,
		location: "outside",
		position: { type: "Point", coordinates: [-119.7, 36.7] },
		latest: { value: "12.5", timestamp: "2026-11-12T10:00:00-08:00" }
	};
}

const HPI_ENTRY = {
	id: "hpi",
	label: "Healthy Places Index",
	description: "Community conditions linked to life expectancy.",
	entryTypes: [
		{ id: "hpi-score", label: "HPI score", units: "", resolutions: [] },
		{ id: "hpi-pm25", label: "Fine particles", units: "µg/m³", resolutions: [] }
	],
	geographies: ["tract"]
} as unknown as CatalogEntry;

/** The HPI meta both the Data Portal's picker and the Map's toolbar read. */
const HPI_META = {
	fields: {
		"hpi-score": { column: "hpi", percentile: true, summary: "The overall score." },
		"hpi-pm25": { column: "pm25", percentile: true, summary: "Fine particle pollution." }
	},
	texts: {
		percentile: "Healthier than {percent}",
		field_percentile: "Better than {percent}",
		quartile: { "1": "Least healthy 25%", "2": "2", "3": "3", "4": "4" },
		not_scored: "Not scored.",
		not_covered: "Not covered.",
		no_value: "No value.",
		estimates: "Estimates.",
		no_score_label: "No HPI score"
	},
	vintage: { data_years: "2015–2019", published: 2022, tract_year: 2020 },
	attribution: {
		credit: "HPI credit",
		citation: "A citation.",
		copyright: "(c) The Alliance.",
		license: "Noncommercial use only.",
		url: "https://example.org/",
		logo: null
	},
	scales: {},
	outline: { levels: [] },
	groups: [
		{ key: "overall", label: "Overall", entry_types: ["hpi-score"] },
		{ key: "environment", label: "Environment", entry_types: ["hpi-pm25"] }
	]
};

const fakeMap = (): FakeMap | undefined => fakeMaps.made.at(-1);

/** The monitor ids the map's monitors plugin draws now. */
function drawn(): string[] | undefined {
	const plugin = fakeMap()?.plugins.find((p) => p.id === "monitors");
	const source = plugin?.options.source as
		{ features: { features: { properties: { refKey: string } }[] } | null } | undefined;
	return source?.features?.features.map((f) => f.properties.refKey.replace(/^monitor:/, ""));
}

/** The preview's toolbar (the stand-in's), to tell its rows from the left column's. */
const toolbar = () => page.elementLocator(document.querySelector("[data-fake-toolbar]")!);

beforeEach(async () => {
	await page.viewport(1280, 800);
	fakeMaps.reset();
	fakeToolbars.reset();
	resetHpiMeta();
	fake.catalog = [FIXTURE_CATALOG[0]];
	fake.client = namingClient();
	nowClient.current = createNowClient({ activity: createMemoryPlatform().activity });
	vi.mocked(mapConfig).mockReturnValue({ maptilerKey: "test", projection: "mercator" });
	vi.mocked(regionShapes).mockResolvedValue(new Map([["county:019", SQUARE]]));
	vi.mocked(regionTypeShapes).mockResolvedValue([] as never);
	vi.mocked(getMonitors).mockResolvedValue([
		reading("a", "purpleair"),
		reading("b", "bam1022")
	] as never);
	vi.mocked(getHPIMeta).mockResolvedValue(HPI_META as never);
	vi.mocked(getHPIValues).mockImplementation((async (field: string) => ({
		field,
		tracts: {}
	})) as never);
});

afterEach(() => {
	document.body.querySelectorAll("[data-get-data-host]").forEach((el) => el.remove());
});

/** A Map of PM2.5 in Fresno County, PurpleAirs and BAM 1022s ticked, plus `more` layers. */
function mapWidget(more: { dataset: string }[] = []): WidgetInstance {
	return {
		id: "w1",
		type: "map",
		title: null,
		rect: { x: 0, y: 0, w: 6, h: 6 },
		data: {
			place: { kind: "region", type: "county", code: "019" },
			layers: [
				{ dataset: "air-quality", entryType: "pm25", monitorTypes: ["purpleair", "bam1022"] },
				...more
			]
		}
	};
}

/**
 * The Data Portal editing `widget` on a dashboard (Save changes saves the draft into it, Cancel
 * leaves it as it is), with the preview's map made and ready.
 */
async function editMap(widget: WidgetInstance) {
	const platform = createMemoryPlatform();
	setPlatform(platform);
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	const doc: Dashboard = { ...makeDoc("d1"), body: { widgets: [widget] } };
	await platform.documents.commit("anonymous", {
		docId: doc.id,
		baseVersion: null,
		doc,
		entries: []
	});
	const session = (await app.sessions.get("d1")) as DocumentSession;
	const host = document.createElement("div");
	host.dataset.getDataHost = "";
	document.body.appendChild(host);
	const initial = editDraft(widget);
	const changes: Draft[] = [];
	let cancelled = 0;
	render(GetDataView, {
		target: host,
		props: {
			mode: { kind: "edit", dashboardId: "d1", widgetId: "w1" },
			initial,
			onSave: (draft: Draft) => saveEdit(session, "w1", draft),
			onCancel: () => cancelled++,
			onchange: (draft: Draft) => changes.push(draft)
		},
		context: new Map([[APP_CONTEXT_KEY, app]])
	});
	await expect.poll(fakeMap, { timeout: 5000 }).toBeDefined();
	fakeMap()!.ready = true;
	await expect.poll(() => document.querySelector("[data-fake-toolbar]")).not.toBeNull();
	return {
		session,
		/** The draft as it stands. */
		latest: () => changes.at(-1)!,
		/** Whether the route would ask "Discard changes?" (the draft differs from the start). */
		dirty: () => draftChanged(initial, changes.at(-1)!),
		cancelled: () => cancelled
	};
}

test("a monitor type off in the preview's toolbar hides its monitors, leaves Air quality's ticks, and is saved with the draft", async () => {
	const { session, latest, dirty } = await editMap(mapWidget());
	await expect.poll(drawn).toEqual(["a", "b"]);
	await openSection(/^Air quality(?! forecasts)/i);
	const purpleAir = page.getByRole("checkbox", { name: "PurpleAir", exact: true });
	await expect.element(purpleAir).toBeChecked();

	await toolbar().getByRole("checkbox", { name: "purpleair", exact: true }).click();
	await expect.poll(drawn).toEqual(["b"]);
	// A view filter: Air quality's ticks (the layer's monitor types) are unchanged.
	await expect.element(purpleAir).toBeChecked();
	expect(latest().data.layers[0].monitorTypes).toEqual(["purpleair", "bam1022"]);
	expect(latest().options).toEqual({ hiddenTypes: ["purpleair"] });
	expect(dirty()).toBe(true);
	// Nothing is saved until the Data Portal is applied.
	expect(session.doc.body.widgets[0].options).toBeUndefined();

	await page.getByRole("button", { name: m.get_data_save() }).click();
	expect(session.doc.body.widgets[0].options).toEqual({ hiddenTypes: ["purpleair"] });
	expect(session.doc.body.widgets[0].data.layers[0].monitorTypes).toEqual(["purpleair", "bam1022"]);
});

test("a toolbar change in the preview is dropped when the Data Portal is discarded", async () => {
	const { session, latest, cancelled } = await editMap(mapWidget());
	await expect.poll(drawn).toEqual(["a", "b"]);
	await toolbar().getByRole("checkbox", { name: "purpleair", exact: true }).click();
	await expect.poll(() => latest().options).toEqual({ hiddenTypes: ["purpleair"] });
	await page.getByRole("button", { name: m.get_data_cancel() }).click();
	expect(cancelled()).toBe(1);
	expect(session.doc.body.widgets[0].options).toBeUndefined();
	expect(session.canUndo).toBe(false);
});

test("the HPI field picked in the preview's toolbar shows in Shade tracts by, and the other way round", async () => {
	fake.catalog = [FIXTURE_CATALOG[0], HPI_ENTRY];
	const { latest } = await editMap(mapWidget([{ dataset: "hpi" }]));
	await openSection(/^Healthy Places Index/);
	const picker = page.getByRole("button", { name: new RegExp(`^${m.getdata_hpi_shade_by()}`) });
	await expect.element(picker).toHaveAccessibleName(`${m.getdata_hpi_shade_by()} HPI score`);
	const select = toolbar().getByRole("combobox", { name: m.getdata_hpi_shade_by() });
	await expect.poll(() => (select.element() as HTMLSelectElement).value).toBe("hpi-score");

	// The toolbar's select: the left panel follows.
	await select.selectOptions("hpi-pm25");
	await expect.element(picker).toHaveAccessibleName(`${m.getdata_hpi_shade_by()} Fine particles`);
	expect(latest().options).toEqual({ hpiField: "hpi-pm25" });

	// The left panel's picker: the toolbar follows.
	await picker.click();
	await page.getByRole("listbox").getByRole("option", { name: "HPI score", exact: true }).click();
	await expect.poll(() => (select.element() as HTMLSelectElement).value).toBe("hpi-score");
	// The score is the default, stored as missing.
	expect(latest().options ?? {}).toEqual({});
});

test("in the preview, the toolbar's field None with the outline off hides the HPI in the draft, as on a dashboard", async () => {
	fake.catalog = [FIXTURE_CATALOG[0], HPI_ENTRY];
	const { latest } = await editMap(mapWidget([{ dataset: "hpi" }]));
	await expect.poll(() => fakeMap()!.plugins.map((p) => p.id)).toContain("hpi");
	const select = toolbar().getByRole("combobox", { name: m.getdata_hpi_shade_by() });
	await select.selectOptions("none");
	await expect.poll(() => latest().options).toEqual({ hpiField: "none", hpiShown: false });
	await expect.poll(() => fakeMap()!.plugins.map((p) => p.id)).not.toContain("hpi");
	// Picking a field leaves something to draw: shown again.
	await select.selectOptions("hpi-pm25");
	await expect.poll(() => latest().options).toEqual({ hpiField: "hpi-pm25" });
	await expect.poll(() => fakeMap()!.plugins.map((p) => p.id)).toContain("hpi");
});
