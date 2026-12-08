import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "svelte-sonner";
import { askWhichPlace, openPlacePicker } from "$lib/components/dialogs/lazy.svelte";
import { openRename } from "$lib/components/dialogs/RenameDialog.svelte";
import { takeAfterMenuClose } from "$lib/components/menu/menu-state.svelte";
import type { ChosenPlace, Layer } from "$lib/data/schema";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { toWhere } from "$lib/places/selection";
import type { AppContext } from "$lib/store/app.svelte";
import { STARTER_ID } from "$lib/starter/starter";
import type { TourEvent } from "$lib/tour/events";
import { onTour } from "$lib/tour/signals";
import { chartType } from "$lib/widgets/chart";
import { registerWidgetType, type Addable, type WidgetType } from "$lib/widgets/registry";
import { navigate } from "../../router";
import { addWidget, startGetData, dashboardActions } from "./dashboard";
import { isDisabled } from "./types";

vi.mock("../../router", () => ({ navigate: vi.fn(async () => {}) }));
vi.mock("$lib/safety/report", () => ({ report: vi.fn() }));
vi.mock("$lib/components/dialogs/RenameDialog.svelte", () => ({ openRename: vi.fn() }));
vi.mock("svelte-sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn() }) }));
vi.mock("$lib/components/dialogs/lazy.svelte", async (original) => ({
	...(await original<object>()),
	openPlacePicker: vi.fn(),
	askWhichPlace: vi.fn()
}));

const CTX = { target: {} as Element, payload: {} };

function app(isStarter = false, readOnly: false | "newer" = false): AppContext {
	return {
		current: { session: { doc: { id: "d1", body: { widgets: [] } }, readOnly }, isStarter },
		index: { names: new Map() }
	} as unknown as AppContext;
}

beforeEach(() => {
	vi.clearAllMocks();
	registerWidgetType(chartType);
});

describe("Add widget", () => {
	it("Add widget's Chart item opens Get data for this dashboard", async () => {
		const items = dashboardActions(app())(CTX);
		const add = items.find((i) => i.id === "add-widget");
		const chart = add?.children?.find((i) => i.id === "add-widget-chart");
		expect(chart).toBeDefined();
		await chart?.run?.(CTX);
		expect(navigate).toHaveBeenCalledWith("/dashboards/:id/widgets/new", {
			params: { id: "d1" },
			search: { type: "chart" }
		});
	});

	it("on the starter it opens Get data for the starter", () => {
		startGetData(app(true), "chart");
		expect(navigate).toHaveBeenCalledWith("/dashboards/:id/widgets/new", {
			params: { id: STARTER_ID },
			search: { type: "chart" }
		});
	});

	it("on a read-only dashboard it opens nothing", () => {
		startGetData(app(false, "newer"), "chart");
		expect(navigate).not.toHaveBeenCalled();
	});

	describe("a type whose data needs a lookup first (the Map's monitor types)", () => {
		let release: (a: Addable) => void = () => {};
		const slow = {
			...chartType,
			type: "slow",
			addable: () => new Promise<Addable>((resolve) => (release = resolve))
		} as WidgetType;
		const DATA: Addable = { data: { layers: [{ dataset: "air-quality", entryType: "pm25" }] } };
		const appOn = (id: string) => {
			const apply = vi.fn();
			const a = {
				current: { session: { doc: { id, body: { widgets: [] } }, readOnly: false, apply } }
			} as unknown as AppContext;
			return { a, apply };
		};
		beforeEach(() => registerWidgetType(slow));

		it("adds once the lookup is done, on the same dashboard", async () => {
			const { a, apply } = appOn("d1");
			const done = addWidget(a, "slow");
			expect(apply).not.toHaveBeenCalled();
			release(DATA);
			await done;
			expect(apply).toHaveBeenCalledOnce();
			expect(apply.mock.calls[0][0]).toMatchObject({
				op: "addWidget",
				widget: { data: DATA.data }
			});
		});

		it("adds nothing when another dashboard is current by then", async () => {
			const { a, apply } = appOn("d1");
			const done = addWidget(a, "slow");
			const other = appOn("d2");
			a.current = other.a.current;
			release(DATA);
			await done;
			expect(apply).not.toHaveBeenCalled();
			expect(other.apply).not.toHaveBeenCalled();
		});

		it("ignores a second Add while one waits", async () => {
			const { a, apply } = appOn("d1");
			const first = addWidget(a, "slow");
			expect(addWidget(a, "slow")).toBeUndefined();
			release(DATA);
			await first;
			expect(apply).toHaveBeenCalledOnce();
			// Once it's done, Add works again.
			const again = addWidget(a, "slow");
			release(DATA);
			await again;
			expect(apply).toHaveBeenCalledTimes(2);
		});

		it("direct add emits widget-added direct, with the new widget's id", async () => {
			const { a, apply } = appOn("d1");
			const seen: TourEvent[] = [];
			const stop = onTour((event) => seen.push(event));
			const done = addWidget(a, "slow");
			expect(seen).toEqual([]);
			release(DATA);
			await done;
			stop();
			const widgetId = apply.mock.calls[0][0].widget.id;
			expect(seen).toEqual([{ kind: "widget-added", via: "direct", widgetId }]);
		});

		it("another type's Add proceeds while one waits", async () => {
			const { a, apply } = appOn("d1");
			const first = addWidget(a, "slow");
			expect(addWidget(a, chartType.type)).toBeUndefined();
			expect(apply).toHaveBeenCalledOnce();
			expect(apply.mock.calls[0][0]).toMatchObject({ widget: { type: chartType.type } });
			release(DATA);
			await first;
			expect(apply).toHaveBeenCalledTimes(2);
		});
	});

	it("a locked dashboard disables Add widget", () => {
		const add = dashboardActions(app(false, "newer"))(CTX).find((i) => i.id === "add-widget");
		expect(add && isDisabled(add)).toBe(true);
	});
});

describe("Duplicate for another place", () => {
	const A: ChosenPlace = { kind: "region", type: "county", code: "06019" };
	const B: ChosenPlace = { kind: "location", source: "schools", code: "123" };
	const C: ChosenPlace = { kind: "region", type: "county", code: "06039" };
	const TO: ChosenPlace = { kind: "region", type: "county", code: "06029" };

	function widget(id: string, places: ChosenPlace[], y: number): WidgetInstance {
		const layers: Layer[] = places.length ? [{ dataset: "air-quality" }] : [];
		const data = { ...toWhere(places), layers };
		return { id, type: "chart", title: null, rect: { x: 0, y, w: 6, h: 4 }, data };
	}
	const note = (y: number): WidgetInstance => ({
		id: `note-${y}`,
		type: "notes",
		title: null,
		rect: { x: 0, y, w: 6, h: 2 },
		data: { layers: [] }
	});

	function doc(widgets: WidgetInstance[], bar?: ChosenPlace): Dashboard {
		return {
			id: "d1",
			body: { widgets, ...(bar ? { placeBar: { place: bar } } : {}) }
		} as unknown as Dashboard;
	}

	function setup(d: Dashboard, isStarter = false, readOnly: false | "newer" = false) {
		const flush = vi.fn(async () => {});
		const copy = { doc: { id: "copy", name: null } };
		const duplicate = vi.fn(async () => "copy");
		const app = {
			current: { session: { doc: d, readOnly, flush }, isStarter },
			index: { names: new Map(), items: [], duplicate },
			sessions: { get: vi.fn(async () => copy) },
			starterPlace: B,
			starterArea: null,
			starterTypesReady: vi.fn(async () => ["a", "b"])
		} as unknown as AppContext;
		return { app, flush, duplicate };
	}

	function item(app: AppContext, id?: string) {
		return dashboardActions(app, id)(CTX).find((i) => i.id === "duplicate-for-another-place");
	}

	/** Runs the item as the menu does (after it closes); resolves once the picker is open. */
	async function run(app: AppContext, id?: string) {
		item(app, id)!.run(CTX);
		takeAfterMenuClose()?.();
		await vi.waitFor(() => expect(openPlacePicker).toHaveBeenCalled());
		const opts = vi.mocked(openPlacePicker).mock.calls[0][0] as {
			pick: (p: ChosenPlace) => void;
		};
		return opts.pick;
	}

	it("sits next to Duplicate", () => {
		const ids = dashboardActions(setup(doc([widget("a", [A], 0)])).app)(CTX).map((i) => i.id);
		expect(ids.indexOf("duplicate-for-another-place")).toBe(ids.indexOf("duplicate-dashboard") + 1);
	});

	it("is hidden when nothing shows a place to replace (only Notes, only comparisons)", () => {
		expect(item(setup(doc([note(0)])).app)).toBeUndefined();
		expect(item(setup(doc([widget("a", [A, C], 0)])).app)).toBeUndefined();
		expect(item(setup(doc([])).app)).toBeUndefined();
	});

	it("is disabled on a read-only dashboard", () => {
		const found = item(setup(doc([widget("a", [A], 0)]), false, "newer").app);
		expect(found && isDisabled(found)).toBe(true);
	});

	it("with a visible bar, the bar's place is replaced (no tie asked)", async () => {
		const d = doc([widget("a", [A], 0), widget("b", [B], 4), widget("c", [B], 8)], A);
		const { app, flush, duplicate } = setup(d);
		const pick = await run(app);
		pick(TO);
		await vi.waitFor(() => expect(openRename).toHaveBeenCalled());
		expect(askWhichPlace).not.toHaveBeenCalled();
		expect(flush).toHaveBeenCalled();
		expect(duplicate).toHaveBeenCalledWith("d1", { from: A, to: TO });
		expect(navigate).toHaveBeenCalledWith("/dashboards/:id", {
			params: { id: "copy" },
			replace: false
		});
	});

	it("otherwise the main place is replaced", async () => {
		// The bar's place shows on no widget: it isn't visible.
		const d = doc([widget("a", [B], 0), widget("b", [B], 4), widget("c", [A, C], 8)], C);
		const { app, duplicate } = setup(d);
		(await run(app))(TO);
		await vi.waitFor(() => expect(duplicate).toHaveBeenCalledWith("d1", { from: B, to: TO }));
		expect(askWhichPlace).not.toHaveBeenCalled();
	});

	it("on a tie, asks which place first (in reading order), then the new place", async () => {
		vi.mocked(askWhichPlace).mockResolvedValue(A);
		const d = doc([widget("b", [B], 0), widget("a", [A], 4)]);
		const { app, duplicate } = setup(d);
		const pick = await run(app);
		expect(askWhichPlace).toHaveBeenCalledWith([B, A]);
		pick(TO);
		await vi.waitFor(() => expect(duplicate).toHaveBeenCalledWith("d1", { from: A, to: TO }));
	});

	it("a dismissed tie question makes no copy", async () => {
		vi.mocked(askWhichPlace).mockResolvedValue(null);
		const { app, duplicate } = setup(doc([widget("b", [B], 0), widget("a", [A], 4)]));
		item(app)!.run(CTX);
		takeAfterMenuClose()?.();
		await vi.waitFor(() => expect(askWhichPlace).toHaveBeenCalled());
		await Promise.resolve();
		expect(openPlacePicker).not.toHaveBeenCalled();
		expect(duplicate).not.toHaveBeenCalled();
	});

	it("the starter duplicates with its chosen place replaced", async () => {
		const d = doc([widget("a", [B], 0), widget("b", [B], 4)], B);
		const { app, flush, duplicate } = setup(d, true);
		(await run(app))(TO);
		await vi.waitFor(() =>
			expect(duplicate).toHaveBeenCalledWith(STARTER_ID, {
				from: B,
				to: TO,
				area: null,
				types: ["a", "b"]
			})
		);
		expect(flush).not.toHaveBeenCalled();
		await vi.waitFor(() => expect(openRename).toHaveBeenCalled());
	});

	it("a row with nothing to replace says so", async () => {
		const { app, duplicate } = setup(doc([]));
		const row = doc([note(0)]);
		(app.sessions.get as ReturnType<typeof vi.fn>).mockResolvedValue({
			doc: row,
			readOnly: false,
			flush: vi.fn()
		});
		item(app, "row")!.run(CTX);
		takeAfterMenuClose()?.();
		await vi.waitFor(() => expect(toast.info).toHaveBeenCalled());
		expect(duplicate).not.toHaveBeenCalled();
	});
});

describe("Change place", () => {
	const A: ChosenPlace = { kind: "region", type: "county", code: "06019" };

	const atA: WidgetInstance = {
		id: "w",
		type: "chart",
		title: null,
		rect: { x: 0, y: 0, w: 6, h: 4 },
		data: { place: A, layers: [{ dataset: "air-quality" }] }
	};

	function setup(
		placeBar?: Dashboard["body"]["placeBar"],
		readOnly: false | "newer" = false,
		widgets: WidgetInstance[] = [atA]
	) {
		const doc = { id: "d1", body: { widgets, ...(placeBar ? { placeBar } : {}) } };
		return {
			current: { session: { doc, readOnly }, isStarter: false },
			index: { names: new Map() }
		} as unknown as AppContext;
	}
	const item = (app: AppContext, id?: string) =>
		dashboardActions(app, id)(CTX).find((i) => i.id === "change-place");

	it("is first among the manage items on a dashboard with a bar, open or closed", () => {
		for (const bar of [{ place: A }, { place: A, closed: true as const }]) {
			const items = dashboardActions(setup(bar))(CTX);
			const found = items.find((i) => i.id === "change-place")!;
			expect(found.label).toBe("Change place…");
			expect(items.find((i) => i.group === "manage")).toBe(found);
		}
	});

	it("is left out with no bar, when read-only, on a list row, and with no widget at the bar's place", () => {
		expect(item(setup({ place: A, closed: true }, false, []))).toBeUndefined();
		expect(item(setup())).toBeUndefined();
		expect(item(setup({ place: A }, "newer"))).toBeUndefined();
		expect(item(setup({ place: A }), "row-id")).toBeUndefined();
	});

	it("opens the dashboard's place picker once the menu has closed, focus back on its opener", () => {
		const focus = vi.fn();
		item(setup({ place: A }))!.run({ ...CTX, target: { focus } as unknown as Element });
		expect(openPlacePicker).not.toHaveBeenCalled();
		takeAfterMenuClose()?.();
		expect(focus).toHaveBeenCalled();
		expect(openPlacePicker).toHaveBeenCalledWith({ dashboardPlace: true });
	});
});
