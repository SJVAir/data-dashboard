import "../../../app.css";
import type { HPIMeta, HPITract } from "@sjvair/sdk";
import { beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import catalogFixture from "../../../../e2e/fixtures/hpi-catalog.json";
import metaFixture from "../../../../e2e/fixtures/hpi-meta.json";
import tractFixture from "../../../../e2e/fixtures/hpi-tract.json";
import { placePicker } from "$lib/components/dialogs/lazy.svelte";
import type { ProfileTract } from "$lib/data/hpi-tract";
import { mapDatasetCatalog, type CatalogEntry } from "$lib/data/metadata";
import type { PlaceRef } from "$lib/data/schema";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { formatDate } from "$lib/format";
import { citationText, percentileText } from "$lib/hpi/format";
import { HPI_LIFE_EXPECTANCY, HPI_SCORE } from "$lib/widgets/hpi-types";
import { m } from "$lib/paraglide/messages.js";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import { DocumentSession } from "$lib/store/document-session.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import {
	TILE_OPTIONS_KEY,
	ViewerChanges,
	type TileOptionsContext
} from "../shared/tile-options.svelte";
import { generatedTitle } from "../titles.svelte";
import ProfileWidget from "./ProfileWidget.svelte";

const META = metaFixture.data as unknown as HPIMeta;
const TRACT = tractFixture.data as unknown as HPITract;
const CATALOG = mapDatasetCatalog({ datasets: [catalogFixture] } as never);
const SCHOOL = { kind: "location", source: "schools", code: "roosevelt" } as const;

type Fakes = {
	profileTract:
		((place: PlaceRef | undefined, signal?: AbortSignal) => Promise<ProfileTract>) | undefined;
	hpiMeta: () => Promise<HPIMeta>;
	hpiTract: (code: string) => Promise<HPITract | null>;
	catalog: () => Promise<CatalogEntry[] | "unavailable">;
	locate: (source: string, code: string) => Promise<unknown>;
	region: (type: string, code: string) => Promise<unknown>;
	lookup: (...args: unknown[]) => Promise<unknown[]>;
	lookups: number;
	locates: number;
	hpiTractCalls: number;
	ranked: { widgetId: string; place: unknown }[];
};
const fake = vi.hoisted(() => ({}) as Fakes);

// The real `profileTract` runs unless a test stubs it, with stubbed dependencies (the school's
// point, the point lookup, the tract year).
// (Its real module is loaded at the call: a factory awaiting modules that are mocked too hangs
// browser mode.)
vi.mock("$lib/data/hpi-tract", () => {
	const deps = {
		tractYear: async () => 2020,
		locate: async (source: string, code: string) => {
			fake.locates++;
			const found = (await fake.locate(source, code)) as { point?: unknown } | null;
			return (found?.point ?? null) as { lat: number; lon: number } | null;
		},
		lookup: async (...args: unknown[]) => {
			fake.lookups++;
			return (await fake.lookup(...args)) as never;
		}
	};
	return {
		profileTract: async (place: PlaceRef | undefined, signal?: AbortSignal) => {
			if (fake.profileTract) return fake.profileTract(place, signal);
			const actual =
				await vi.importActual<typeof import("$lib/data/hpi-tract")>("$lib/data/hpi-tract");
			return actual.profileTract(place, signal, deps);
		}
	};
});
vi.mock("$lib/data/hpi-meta", () => ({
	HPI_OUTLINE: "outline",
	hpiMeta: () => fake.hpiMeta(),
	hpiTract: (code: string) => fake.hpiTract(code),
	// As the real one: a field's scale from the meta, the outline's for "outline".
	hpiScale: (meta: HPIMeta, field: string) =>
		field === "outline"
			? (meta.outline ?? null)
			: ((meta.scales as Record<string, unknown>)[field] ?? null)
}));
vi.mock("$lib/data", () => {
	return {
		getMetadata: () => ({ catalog: () => fake.catalog() }),
		getResolvers: () => ({
			locations: { resolve: (source: string, code: string) => fake.locate(source, code) },
			regions: { resolve: (type: string, code: string) => fake.region(type, code) }
		})
	};
});
vi.mock("../shared/hpi-hand-off", () => ({
	openRanked: async (_app: unknown, widgetId: string, place: unknown) => {
		fake.ranked.push({ widgetId, place });
	}
}));
beforeEach(() => {
	fake.ranked = [];
	fake.profileTract = undefined;
	fake.hpiMeta = async () => META;
	fake.hpiTract = async () => TRACT;
	fake.catalog = async () => CATALOG;
	fake.locate = async () => ({
		name: "Roosevelt High School",
		keys: [],
		point: { lat: 36.731, lon: -119.771 }
	});
	fake.region = async () => ({ id: "r1", name: "Census Tract 6.02" });
	fake.lookup = async () => [
		{ type: "tract", boundary: { version: "2020" }, external_id: "06019000602" }
	];
	fake.lookups = 0;
	fake.locates = 0;
	fake.hpiTractCalls = 0;
});

function profile(place?: PlaceRef): WidgetInstance {
	return {
		id: "p1",
		type: "hpi-profile",
		title: null,
		rect: { x: 0, y: 0, w: 4, h: 10 },
		data: { ...(place ? { place } : {}), layers: [{ dataset: "hpi" }] }
	};
}

async function show(
	widget: WidgetInstance,
	mode?: "edit" | "draft" | "view",
	showAs?: (widgetId: string, type: string) => void
) {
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
	const context = new Map<unknown, unknown>([[APP_CONTEXT_KEY, app]]);
	if (mode === "edit") {
		const ctx: TileOptionsContext = { mode: "edit", session: () => app.current.session };
		context.set(TILE_OPTIONS_KEY, ctx);
	} else if (mode === "view") {
		Object.defineProperty(session, "readOnly", { get: () => true });
		const ctx: TileOptionsContext = { mode: "view", changes: new ViewerChanges() };
		context.set(TILE_OPTIONS_KEY, ctx);
	} else if (mode === "draft") {
		const ctx: TileOptionsContext = {
			mode: "draft",
			write: () => {},
			...(showAs ? { showAs } : {})
		};
		context.set(TILE_OPTIONS_KEY, ctx);
	}
	return render(ProfileWidget, { props: { widget }, context });
}

test("no place shows the choose-a-place prompt", async () => {
	fake.profileTract = async () => ({ kind: "no-place" });
	const screen = await show(profile());
	const choose = screen.getByRole("button", { name: m.widget_state_choose_place() });
	await expect.element(choose).toBeVisible();
	placePicker.widgetId = null;
	await choose.click();
	expect(placePicker.widgetId).toBe("p1");
});

test("an area shows the area note with Change place", async () => {
	fake.profileTract = async () => ({ kind: "area" });
	const screen = await show(profile({ kind: "region", type: "county", code: "fresno" }));
	await expect.element(screen.getByText(m.hpi_profile_area_note())).toBeVisible();
	expect(screen.getByText(m.hpi_profile_outside_note()).query()).toBeNull();
	placePicker.widgetId = null;
	await screen.getByRole("button", { name: m.hpi_profile_change_place() }).click();
	expect(placePicker.widgetId).toBe("p1");
});

test("the area note offers Show as Ranked tracts", async () => {
	fake.profileTract = async () => ({ kind: "area" });
	const place = { kind: "region", type: "county", code: "06019" } as const;
	const screen = await show(profile(place), "edit");
	await screen.getByRole("button", { name: m.hpi_profile_show_ranked() }).click();
	await expect.poll(() => fake.ranked).toEqual([{ widgetId: "p1", place }]);
});

test("a read-only view keeps Show as Ranked tracts", async () => {
	fake.profileTract = async () => ({ kind: "area" });
	const place = { kind: "region", type: "county", code: "06019" } as const;
	const screen = await show(profile(place), "view");
	await screen.getByRole("button", { name: m.hpi_profile_show_ranked() }).click();
	await expect.poll(() => fake.ranked).toEqual([{ widgetId: "p1", place }]);
	// Read-only: no Change place.
	expect(screen.getByRole("button", { name: m.hpi_profile_change_place() }).query()).toBeNull();
});

test("not in the preview", async () => {
	fake.profileTract = async () => ({ kind: "area" });
	const place = { kind: "region", type: "county", code: "06019" } as const;
	const screen = await show(profile(place), "draft");
	await expect.element(screen.getByText(m.hpi_profile_area_note())).toBeVisible();
	expect(screen.getByRole("button", { name: m.hpi_profile_show_ranked() }).query()).toBeNull();
	screen.unmount();
	// Nor with no tile-options context at all (outside any dashboard).
	const bare = await show(profile(place));
	await expect.element(bare.getByText(m.hpi_profile_area_note())).toBeVisible();
	expect(bare.getByRole("button", { name: m.hpi_profile_show_ranked() }).query()).toBeNull();
});

test("in a preview that offers Show as, it converts the draft instead of opening the Portal", async () => {
	fake.profileTract = async () => ({ kind: "area" });
	const place = { kind: "region", type: "county", code: "06019" } as const;
	const asked: [string, string][] = [];
	const screen = await show(profile(place), "draft", (id, type) => asked.push([id, type]));
	await screen.getByRole("button", { name: m.hpi_profile_show_ranked() }).click();
	expect(asked).toEqual([["p1", "hpi-ranked"]]);
	expect(fake.ranked).toEqual([]);
});

test("a point outside every tract shows the no-tract note", async () => {
	fake.profileTract = async () => ({ kind: "outside" });
	const screen = await show(profile({ kind: "point", lat: 40, lon: -100 }));
	await expect.element(screen.getByText(m.hpi_profile_outside_note())).toBeVisible();
	expect(screen.getByText(m.hpi_profile_area_note()).query()).toBeNull();
	placePicker.widgetId = null;
	await screen.getByRole("button", { name: m.hpi_profile_change_place() }).click();
	expect(placePicker.widgetId).toBe("p1");
});

test("a failed lookup shows Retry and retrying looks up again", async () => {
	let calls = 0;
	fake.profileTract = async () => {
		calls++;
		if (calls === 1) throw new Error("lookup failed");
		return { kind: "tract", code: "06019000602", via: null };
	};
	const screen = await show(profile({ kind: "point", lat: 36.7, lon: -119.8 }));
	const retry = screen.getByRole("button", { name: m.widget_state_retry() });
	await expect.element(retry).toBeVisible();
	await retry.click();
	await expect.poll(() => calls).toBe(2);
	await expect
		.poll(() =>
			screen.container.querySelector("[data-profile-tract]")?.getAttribute("data-profile-tract")
		)
		.toBe("06019000602");
});

test("a lookup rejected with no reason still shows Retry", async () => {
	fake.profileTract = () => Promise.reject(undefined);
	const screen = await show(profile({ kind: "point", lat: 36.7, lon: -119.8 }));
	await expect.element(screen.getByRole("button", { name: m.widget_state_retry() })).toBeVisible();
});

const TRACT_PLACE = { kind: "region", type: "tract", code: "06019000602" } as const;
const SCORE_LEVEL = "Healthier than 0–20% of California tracts";

/** The element's text, once it is rendered. */
async function textOf(screen: Awaited<ReturnType<typeof show>>, selector: string) {
	await expect.poll(() => screen.container.querySelector(selector)).not.toBeNull();
	return screen.container.querySelector(selector)!.textContent ?? "";
}

test("shows the tract name and the school that led there", async () => {
	const screen = await show(profile(SCHOOL));
	await expect
		.element(screen.getByRole("heading", { name: "Census Tract 6.02, Fresno County" }))
		.toBeVisible();
	await expect
		.element(screen.getByText(m.hpi_profile_via({ place: "Roosevelt High School" })))
		.toBeVisible();
	await expect.poll(() => generatedTitle("p1")).toBe("Census Tract 6.02, Fresno County");
});

test("overall rank in meta's words with the quartile", async () => {
	const screen = await show(profile(TRACT_PLACE));
	const text = await textOf(screen, "[data-profile-overall]");
	expect(text).toContain("Healthy Places Index score");
	expect(text).toContain(percentileText(META, HPI_SCORE, TRACT.hpi_p!));
	expect(text).toMatch(/Healthier conditions than \d+% of California census tracts/);
	expect(text).toContain(META.texts.quartile["1"]);
});

test("life expectancy with its units", async () => {
	const screen = await show(profile(TRACT_PLACE));
	const text = await textOf(screen, "[data-profile-life-expectancy]");
	expect(text).toContain("Life expectancy at birth");
	expect(text).toContain("70.4 years");
	expect(text).toContain(percentileText(META, HPI_LIFE_EXPECTANCY, TRACT.leb_p!));
	// A single field's rank isn't worded as healthier conditions.
	expect(text).toMatch(/Better than \d+% of California census tracts/);
	expect(text).not.toContain("Healthier conditions");
});

test("areas in meta order, closed; opening one shows its indicators and sets aria-expanded", async () => {
	const screen = await show(profile(TRACT_PLACE));
	const order = META.groups.filter((g) => g.entry_type).map((g) => g.key);
	await expect
		.poll(() =>
			[...screen.container.querySelectorAll("[data-profile-area]")].map((e) =>
				e.getAttribute("data-profile-area")
			)
		)
		.toEqual(order);
	for (const button of screen.container.querySelectorAll(
		"[data-profile-area] button[aria-expanded]"
	))
		expect(button.getAttribute("aria-expanded")).toBe("false");
	expect(screen.getByText("Preschool enrollment").query()).toBeNull();

	const education = screen.getByRole("button", { name: "Education", exact: true });
	await education.click();
	await expect.element(education).toHaveAttribute("aria-expanded", "true");
	const text = await textOf(screen, "[data-profile-indicator='hpi-preschool-enrollment']");
	expect(text).toContain("Preschool enrollment");
	expect(text).toContain("41%");
	expect(text).toContain(percentileText(META, "hpi-preschool-enrollment", TRACT.inpreschool_p!));
	expect(text).toMatch(/Better than \d+% of California census tracts/);
	// The others stay closed.
	await expect
		.element(screen.getByRole("button", { name: "Economic", exact: true }))
		.toHaveAttribute("aria-expanded", "false");
});

test("keyboard opens and closes an area", async () => {
	const screen = await show(profile(TRACT_PLACE));
	const economic = screen.getByRole("button", { name: "Economic", exact: true });
	await expect.element(economic).toBeVisible();
	(economic.element() as HTMLElement).focus();
	await userEvent.keyboard("{Enter}");
	await expect.element(economic).toHaveAttribute("aria-expanded", "true");
	await expect.element(screen.getByText("Employed", { exact: true })).toBeVisible();
	await userEvent.keyboard(" ");
	await expect.element(economic).toHaveAttribute("aria-expanded", "false");
	expect(screen.getByText("Employed", { exact: true }).query()).toBeNull();
});

test("unscored tract shows the reason and its context", async () => {
	fake.hpiTract = async () =>
		({
			...TRACT,
			hpi: null,
			hpi_p: null,
			hpi_quartile: null,
			least_healthy_25pct: false
		}) as unknown as HPITract;
	const screen = await show(profile(TRACT_PLACE));
	await expect.element(screen.getByText(META.texts.not_scored)).toBeVisible();
	await expect.element(screen.getByText("1,612 people")).toBeVisible();
	// Life expectancy isn't part of the HPI score: it still shows, with its rank in words.
	const leb = await textOf(screen, "[data-profile-life-expectancy]");
	expect(leb).toContain("70.4 years");
	expect(leb).toContain(percentileText(META, HPI_LIFE_EXPECTANCY, TRACT.leb_p!));
	await expect
		.element(screen.getByRole("heading", { name: META.groups.at(-1)!.label }))
		.toBeVisible();
	expect(screen.getByRole("img").query()).toBeNull();
	expect(screen.getByText(META.texts.no_value).query()).toBeNull();
	expect(screen.container.querySelector("[data-profile-area]")).toBeNull();
});

test("not covered shows the server's text", async () => {
	fake.hpiTract = async () => null;
	const screen = await show(profile(TRACT_PLACE));
	await expect.element(screen.getByText(META.texts.not_covered)).toBeVisible();
	await expect.element(screen.getByText("Census Tract 6.02", { exact: true })).toBeVisible();
	expect(screen.getByRole("img").query()).toBeNull();
	expect(screen.getByText(META.attribution.credit, { exact: false }).query()).toBeNull();
});

test("a blank indicator shows no_value", async () => {
	fake.hpiTract = async () =>
		({ ...TRACT, inpreschool: null, inpreschool_p: null }) as unknown as HPITract;
	const screen = await show(profile(TRACT_PLACE));
	await screen.getByRole("button", { name: "Education", exact: true }).click();
	const text = await textOf(screen, "[data-profile-indicator='hpi-preschool-enrollment']");
	expect(text).toContain(META.texts.no_value);
	expect(text).not.toContain("41%");
});

test("a tract place needs no lookup", async () => {
	const screen = await show(profile(TRACT_PLACE));
	await expect
		.element(screen.getByRole("heading", { name: "Census Tract 6.02, Fresno County" }))
		.toBeVisible();
	expect(fake.lookups).toBe(0);
	expect(fake.locates).toBe(0);
	expect(
		screen.getByText(m.hpi_profile_via({ place: "Roosevelt High School" })).query()
	).toBeNull();
});

test("a stale answer never replaces the new place's", async () => {
	let first!: (tract: HPITract) => void;
	fake.hpiTract = (code) =>
		++fake.hpiTractCalls && code === "06019000602"
			? new Promise((resolve) => (first = resolve))
			: Promise.resolve({ ...TRACT, tract: code, name: "Census Tract 9, Fresno County" });
	const screen = await show(profile(TRACT_PLACE));
	await expect.poll(() => first).toBeDefined();
	await screen.rerender({
		widget: profile({ kind: "region", type: "tract", code: "06019000900" })
	});
	await expect
		.element(screen.getByRole("heading", { name: "Census Tract 9, Fresno County" }))
		.toBeVisible();
	first(TRACT);
	// Let the old answer settle: several macrotasks, so every await after it has run.
	for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve));
	await expect.poll(() => fake.hpiTractCalls).toBe(2);
	expect(
		screen.getByRole("heading", { name: "Census Tract 6.02, Fresno County" }).query()
	).toBeNull();
	await expect
		.element(screen.getByRole("heading", { name: "Census Tract 9, Fresno County" }))
		.toBeVisible();
});

test("the credit's toggletip holds the citation with today's Pacific date, the copyright and licence", async () => {
	const screen = await show(profile(TRACT_PLACE));
	await expect
		.element(screen.getByText(m.hpi_profile_credit({ credit: META.attribution.credit })))
		.toBeVisible();
	await screen.getByRole("button", { name: m.hpi_profile_credit_label() }).click();
	const status = () =>
		[...screen.container.querySelectorAll("[role=status]")].map((e) => e.textContent).join("");
	const citation = citationText(META, new Date());
	expect(citation).toContain(`Accessed ${formatDate(new Date())}.`);
	await expect.poll(status).toContain(citation);
	expect(status()).toContain(META.attribution.copyright.slice(0, 60));
	expect(status()).toContain(META.attribution.license);
	expect(status()).toContain(META.attribution.url);
});

test("the bar shows only the percentile words; its accessible name carries the level label too", async () => {
	const screen = await show(profile(TRACT_PLACE));
	await expect
		.element(
			screen.getByRole("img", {
				name: m.hpi_profile_bar_label({
					label: "Healthy Places Index score",
					level: SCORE_LEVEL,
					text: percentileText(META, HPI_SCORE, TRACT.hpi_p!)
				})
			})
		)
		.toBeVisible();
	const bar = screen.container.querySelector("[data-profile-overall] [data-profile-bar]")!;
	expect(bar.textContent?.trim()).toBe(percentileText(META, HPI_SCORE, TRACT.hpi_p!));
	expect(screen.getByText(SCORE_LEVEL, { exact: true }).query()).toBeNull();
});

test("a tract whose record fails to load puts the type's own title back", async () => {
	const screen = await show(profile(TRACT_PLACE));
	await expect.poll(() => generatedTitle("p1")).toBe("Census Tract 6.02, Fresno County");
	fake.hpiTract = async () => {
		throw new Error("record failed");
	};
	await screen.rerender({ widget: profile({ ...TRACT_PLACE, code: "06019000700" }) });
	await expect.element(screen.getByRole("button", { name: m.widget_state_retry() })).toBeVisible();
	await expect.poll(() => generatedTitle("p1")).toBe(m.widget_hpi_profile_title());
});

test("a not-covered tract with no resolvable name puts the type's own title back", async () => {
	const screen = await show(profile(TRACT_PLACE));
	await expect.poll(() => generatedTitle("p1")).toBe("Census Tract 6.02, Fresno County");
	fake.hpiTract = async () => null;
	fake.region = async () => null;
	await screen.rerender({ widget: profile({ ...TRACT_PLACE, code: "06019000700" }) });
	await expect
		.poll(() =>
			screen.container.querySelector("[data-profile-tract]")?.getAttribute("data-profile-tract")
		)
		.toBe("06019000700");
	await expect.poll(() => generatedTitle("p1")).toBe(m.widget_hpi_profile_title());
});

test("a labelled point names itself in the via line", async () => {
	const screen = await show(profile({ kind: "point", lat: 36.731, lon: -119.771, label: "Home" }));
	await expect.element(screen.getByText(m.hpi_profile_via({ place: "Home" }))).toBeVisible();
	expect(screen.getByText(m.hpi_profile_via_point_mine()).query()).toBeNull();
});

test("leaving a tract puts the type's own title back", async () => {
	const screen = await show(profile(TRACT_PLACE));
	await expect.poll(() => generatedTitle("p1")).toBe("Census Tract 6.02, Fresno County");
	await screen.rerender({ widget: profile({ kind: "region", type: "county", code: "fresno" }) });
	await expect.element(screen.getByText(m.hpi_profile_area_note())).toBeVisible();
	await expect.poll(() => generatedTitle("p1")).toBe(m.widget_hpi_profile_title());
});
