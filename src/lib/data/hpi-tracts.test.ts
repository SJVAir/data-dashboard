import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HPITract } from "@sjvair/sdk";
import {
	appTractsDeps,
	hpiTractsIn,
	resetHpiTracts,
	withinMode,
	type TractsDeps
} from "./hpi-tracts";

const resolve = vi.hoisted(() => vi.fn());
vi.mock("./index", () => ({ getResolvers: () => ({ regions: { resolve } }) }));

const t = (tract: string) => ({ tract }) as unknown as HPITract;

function deps(over: Partial<TractsDeps> = {}): TractsDeps {
	return {
		regionId: vi.fn(async (type: string, code: string) => `id-${type}-${code}`),
		list: vi.fn(async () => [t("a"), t("b")]),
		...over
	};
}

beforeEach(() => resetHpiTracts());

describe("withinMode", () => {
	it("a county and a tract are contained, a city overlaps", () => {
		expect(withinMode("county")).toBe("contained");
		expect(withinMode("tract")).toBe("contained");
		expect(withinMode("city")).toBe("overlaps");
	});
});

describe("hpiTractsIn", () => {
	it("no areas lists every tract once", async () => {
		const d = deps();
		const result = await hpiTractsIn([], false, undefined, d);
		expect(result.tracts.map((x) => x.tract)).toEqual(["a", "b"]);
		expect(d.list).toHaveBeenCalledTimes(1);
		expect(d.list).toHaveBeenCalledWith({});
		expect(d.regionId).not.toHaveBeenCalled();
	});

	it("no areas merges repeated codes in the list by code", async () => {
		const d = deps({ list: vi.fn(async () => [t("a"), t("b"), t("a")]) });
		const result = await hpiTractsIn([], false, undefined, d);
		expect(result.tracts.map((x) => x.tract)).toEqual(["a", "b"]);
	});

	it("the switch adds least_healthy_25pct=true", async () => {
		const d = deps();
		await hpiTractsIn([], true, undefined, d);
		expect(d.list).toHaveBeenCalledWith({ least_healthy_25pct: true });
	});

	it("a county and a tract are contained, a city overlaps (query per area)", async () => {
		const d = deps();
		await hpiTractsIn(
			[
				{ type: "county", code: "06019" },
				{ type: "city", code: "fresno" }
			],
			true,
			undefined,
			d
		);
		expect(d.list).toHaveBeenCalledWith({
			region_id: "id-county-06019",
			within_mode: "contained",
			least_healthy_25pct: true
		});
		expect(d.list).toHaveBeenCalledWith({
			region_id: "id-city-fresno",
			within_mode: "overlaps",
			least_healthy_25pct: true
		});
	});

	it("merges areas without repeats", async () => {
		const lists = [
			[t("a"), t("b")],
			[t("b"), t("c")]
		];
		const d = deps({ list: vi.fn(async () => lists.shift()!) });
		const result = await hpiTractsIn(
			[
				{ type: "county", code: "1" },
				{ type: "city", code: "2" }
			],
			false,
			undefined,
			d
		);
		expect(result.tracts.map((x) => x.tract)).toEqual(["a", "b", "c"]);
		expect(result.missing).toEqual([]);
	});

	it("an unknown area is missing, the rest still list", async () => {
		const d = deps({
			regionId: vi.fn(async (_type: string, code: string) => (code === "x" ? null : `id-${code}`))
		});
		const result = await hpiTractsIn(
			[
				{ type: "county", code: "x" },
				{ type: "county", code: "y" }
			],
			false,
			undefined,
			d
		);
		expect(result.missing).toEqual([{ type: "county", code: "x" }]);
		expect(result.tracts).toHaveLength(2);
		expect(d.list).toHaveBeenCalledTimes(1);
	});

	it("every area missing rejects", async () => {
		const d = deps({ regionId: vi.fn(async () => null) });
		await expect(hpiTractsIn([{ type: "county", code: "x" }], false, undefined, d)).rejects.toThrow(
			"None of the chosen areas could be found"
		);
	});

	it("a failed list rejects and is forgotten", async () => {
		const list = vi
			.fn()
			.mockRejectedValueOnce(new Error("boom"))
			.mockResolvedValue([t("a")]);
		const d = deps({ list });
		await expect(hpiTractsIn([], false, undefined, d)).rejects.toThrow("boom");
		await expect(hpiTractsIn([], false, undefined, d)).resolves.toBeDefined();
		expect(list).toHaveBeenCalledTimes(2);
	});

	it("memoised per area set and switch", async () => {
		const d = deps();
		const a = { type: "county", code: "1" };
		const b = { type: "city", code: "2" };
		await hpiTractsIn([a, b], false, undefined, d);
		await hpiTractsIn([b, a], false, undefined, d);
		expect(d.list).toHaveBeenCalledTimes(2);
		await hpiTractsIn([a, b], true, undefined, d);
		expect(d.list).toHaveBeenCalledTimes(4);
	});

	it("one caller's abort rejects only that caller", async () => {
		const d = deps({
			list: vi.fn(async (_query, signal?: AbortSignal) => {
				await Promise.resolve();
				if (signal?.aborted) throw new Error("the shared request was aborted");
				return [t("a")];
			})
		});
		const controller = new AbortController();
		const aborted = hpiTractsIn([], false, controller.signal, d);
		const other = hpiTractsIn([], false, undefined, d);
		controller.abort();
		await expect(aborted).rejects.toThrow();
		await expect(other).resolves.toBeDefined();
		expect(d.list).toHaveBeenCalledTimes(1);
		expect(vi.mocked(d.list).mock.calls[0][1]).toBeUndefined();
	});
});

describe("appTractsDeps.regionId", () => {
	it("maps a found region to its id, and not found or unsupported to null", async () => {
		resolve.mockResolvedValueOnce({ id: "sq1" });
		expect(await appTractsDeps.regionId("county", "06019")).toBe("sq1");
		resolve.mockResolvedValueOnce(null);
		expect(await appTractsDeps.regionId("county", "x")).toBeNull();
		resolve.mockResolvedValueOnce("unsupported");
		expect(await appTractsDeps.regionId("zip", "x")).toBeNull();
	});
});
