import { afterEach, describe, expect, test, vi } from "vitest";
import type { Component } from "svelte";
import {
	addWidgetEntries,
	dataTypes,
	getWidgetType,
	loadWidget,
	placeLimit,
	registerWidgetType,
	type WidgetModule,
	type WidgetType
} from "./registry";
import { noteType } from "./notes";
// The types under test load with the file, not inside a test: the Map type's first load pulls in
// the data layer and date-fns's full index (about 250 files, ~0.5 s cold in Node, several seconds
// on a loaded machine), which isn't what these tests check and shouldn't count toward a test's
// time limit.
import { contributionCalendarType } from "./calendars/contribution";
import { monthCalendarType } from "./calendars/month";
import { chartType } from "./chart";
import { currentType } from "./current";
import { forecastType } from "./forecast";
import { hpiProfileType } from "./hpi-profile";
import { hpiRankedType } from "./hpi-ranked";
import { mapType } from "./map";
import { outsideType } from "./outside";
import { placeholderType } from "./placeholder";
import { dataTableType } from "./table";
import { updateNotice } from "$lib/safety/update-notice.svelte";

// A failed load sets the app-wide reload notice.
afterEach(() => {
	updateNotice.reason = null;
});

const component = (() => {}) as unknown as WidgetModule["component"];

function type(name: string, extra: Partial<WidgetType> = {}): WidgetType {
	return {
		type: name,
		label: () => name,
		icon: (() => {}) as unknown as Component,
		minSize: { w: 3, h: 2 },
		defaultSize: { w: 3, h: 4 },
		time: "none",
		thresholds: false,
		analyzable: false,
		downloadable: false,
		menu: () => [],
		load: async () => ({ component }),
		...extra
	};
}

describe("widget registry", () => {
	test("a registered type is found by its name; others aren't", () => {
		const t = type("registry-lookup");
		registerWidgetType(t);
		expect(getWidgetType("registry-lookup")).toBe(t);
		expect(getWidgetType("registry-missing")).toBeUndefined();
	});

	test("registering a name again replaces the type", () => {
		registerWidgetType(type("registry-replace"));
		const again = type("registry-replace", { minSize: { w: 5, h: 5 } });
		registerWidgetType(again);
		expect(getWidgetType("registry-replace")).toBe(again);
	});

	test("data types are those that accept datasets", () => {
		registerWidgetType(type("registry-data", { accepts: { datasets: ["air-quality"] } }));
		registerWidgetType(type("registry-no-data", { accepts: { maxPlaces: 3 } }));
		const names = dataTypes().map((t) => t.type);
		expect(names).toContain("registry-data");
		expect(names).not.toContain("registry-no-data");
	});

	test("placeLimit: a type's cap, any number for a data type without one, none for a Note", () => {
		const data = (maxPlaces?: number) =>
			type("registry-limit", {
				accepts: { datasets: ["air-quality"], ...(maxPlaces ? { maxPlaces } : {}) }
			});
		expect(placeLimit(data(1))).toBe(1);
		expect(placeLimit(data())).toBe(Infinity);
		expect(placeLimit(noteType)).toBe(0);
		expect(placeLimit(undefined)).toBe(0);
	});

	test("the Notes type is added directly but not a data type", () => {
		registerWidgetType(noteType);
		expect(addWidgetEntries().find((e) => e.type.type === "note")?.direct).toBe(true);
		expect(dataTypes().map((t) => t.type)).not.toContain("note");
	});

	test("only types with `addable` are added directly, in registration order", () => {
		const data = { layers: [] };
		registerWidgetType(type("registry-addable-a", { addable: () => ({ data }) }));
		registerWidgetType(type("registry-not-addable"));
		registerWidgetType(type("registry-addable-b", { addable: () => ({ data }) }));
		const names = addWidgetEntries().map((e) => e.type.type);
		expect(names).toContain("registry-addable-a");
		expect(names).toContain("registry-addable-b");
		expect(names).not.toContain("registry-not-addable");
		expect(names.indexOf("registry-addable-a")).toBeLessThan(names.indexOf("registry-addable-b"));
	});

	test("a type's module loads once for two calls", async () => {
		const load = vi.fn(async () => ({ component }));
		const t = type("registry-load-once", { load });
		const [a, b] = await Promise.all([loadWidget(t), loadWidget(t)]);
		expect(await loadWidget(t)).toBe(a);
		expect(b).toBe(a);
		expect(a.component).toBe(component);
		expect(load).toHaveBeenCalledTimes(1);
	});

	test("a failed load isn't kept: the next call tries again", async () => {
		const load = vi
			.fn<() => Promise<WidgetModule>>()
			.mockRejectedValueOnce(new Error("chunk gone"))
			.mockResolvedValueOnce({ component });
		const t = type("registry-retry", { load });
		await expect(loadWidget(t)).rejects.toThrow("chunk gone");
		await expect(loadWidget(t)).resolves.toEqual({ component });
		expect(load).toHaveBeenCalledTimes(2);
	});

	test("each type loads its own module", async () => {
		const other = (() => {}) as unknown as WidgetModule["component"];
		const a = type("registry-own-a");
		const b = type("registry-own-b", { load: async () => ({ component: other }) });
		expect((await loadWidget(a)).component).toBe(component);
		expect((await loadWidget(b)).component).toBe(other);
	});
});

describe("calendar types", () => {
	test("both register as data types with their spans and default ranges", () => {
		registerWidgetType(monthCalendarType);
		registerWidgetType(contributionCalendarType);
		const names = dataTypes().map((t) => t.type);
		expect(names).toContain("calendar-month");
		expect(names).toContain("calendar-contribution");
		expect(monthCalendarType.span).toEqual({ minDays: 1, maxDays: 366 });
		expect(monthCalendarType.defaultRange).toEqual({ kind: "to-date", unit: "month" });
		expect(contributionCalendarType.span).toEqual({ minDays: 7, maxDays: 731 });
		expect(contributionCalendarType.defaultRange).toEqual({
			kind: "trailing",
			amount: 12,
			unit: "month"
		});
		expect(contributionCalendarType.accepts?.onlyPollutant).toBe(true);
	});
});

describe("the Map type", () => {
	test("goes through the Data Portal: no direct add, listed once as a data type", () => {
		registerWidgetType(mapType);
		expect(mapType.addable).toBeUndefined();
		const entries = addWidgetEntries().filter((e) => e.type.type === mapType.type);
		expect(entries).toHaveLength(1);
		expect(entries[0].direct).toBe(false);
	});

	test("is a range type that offers Now, with no pinned resolution, up to 366 stops", () => {
		expect(mapType.time).toBe("range");
		expect(mapType.now).toBe(true);
		expect(mapType.resolution).toBeUndefined();
		expect(mapType.span).toEqual({ minDays: 1, maxStops: 366 });
		expect(mapType.dateMethods).toBeUndefined();
		expect(mapType.defaultRange).toBeUndefined();
	});
});

describe("every widget type", () => {
	test("its default size is at least its minimum size", () => {
		const all = [
			placeholderType,
			chartType,
			monthCalendarType,
			contributionCalendarType,
			currentType,
			forecastType,
			outsideType,
			dataTableType,
			mapType
		];
		for (const t of all) {
			expect(t.defaultSize.w, t.type).toBeGreaterThanOrEqual(t.minSize.w);
			expect(t.defaultSize.h, t.type).toBeGreaterThanOrEqual(t.minSize.h);
		}
	});

	test("addWidgetEntries lists a data type that is also addable once, as direct", () => {
		registerWidgetType(
			type("registry-entry-both", {
				accepts: { datasets: ["monitors"] },
				addable: () => ({ data: { layers: [] } })
			})
		);
		const entries = addWidgetEntries().filter((e) => e.type.type === "registry-entry-both");
		expect(entries).toHaveLength(1);
		expect(entries[0].direct).toBe(true);
	});

	test("addWidgetEntries keeps data types without addable as Get data", () => {
		registerWidgetType(type("registry-entry-data", { accepts: { datasets: ["monitors"] } }));
		const entries = addWidgetEntries().filter((e) => e.type.type === "registry-entry-data");
		expect(entries).toHaveLength(1);
		expect(entries[0].direct).toBe(false);
	});
});

describe("the Neighborhood profile type", () => {
	test("the profile is a timeless one-place HPI data type", () => {
		registerWidgetType(hpiProfileType);
		const t = getWidgetType("hpi-profile");
		expect(t?.time).toBe("none");
		expect(t?.accepts?.datasets).toEqual(["hpi"]);
		expect(placeLimit(t)).toBe(1);
		expect(t?.downloadable).toBe(true);
		expect(t?.analyzable).toBe(false);
		expect(t?.placePicker).toBe(true);
		expect(t?.thresholds).toBe(false);
		expect(t!.defaultSize.w).toBeGreaterThanOrEqual(t!.minSize.w);
		expect(t!.defaultSize.h).toBeGreaterThanOrEqual(t!.minSize.h);
		expect(dataTypes().map((d) => d.type)).toContain("hpi-profile");
	});
});

describe("the Ranked tracts type", () => {
	test("ranked tracts is a timeless HPI data type taking any number of areas", () => {
		registerWidgetType(hpiRankedType);
		const t = getWidgetType("hpi-ranked");
		expect(t?.time).toBe("none");
		expect(t?.accepts?.datasets).toEqual(["hpi"]);
		expect(placeLimit(t)).toBe(Infinity);
		expect(t?.optionsLabel?.()).toBe("Ranked tracts options");
		expect(t?.label()).toBe("Ranked tracts");
		expect(t?.downloadable).toBe(true);
		expect(t?.analyzable).toBe(false);
		expect(t?.placePicker).toBe(true);
		expect(t?.thresholds).toBe(false);
		expect(t!.defaultSize.w).toBeGreaterThanOrEqual(t!.minSize.w);
		expect(t!.defaultSize.h).toBeGreaterThanOrEqual(t!.minSize.h);
		expect(dataTypes().map((d) => d.type)).toContain("hpi-ranked");
	});
});
