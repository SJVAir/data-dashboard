import { describe, expect, it, vi } from "vitest";
import type { HPITract } from "@sjvair/sdk";
import type { WidgetDataConfig } from "$lib/data/schema";
import { hpiWhereCodes, type WhereCodesDeps } from "./hpi-where";

const t = (tract: string) => ({ tract }) as unknown as HPITract;

const DATA = { layers: [{ dataset: "hpi" }] } as WidgetDataConfig;

function deps(over: Partial<WhereCodesDeps> = {}): WhereCodesDeps {
	return {
		refs: vi.fn(async () => [
			{ type: "county", code: "019" },
			{ type: "city", code: "fresno" }
		]),
		regionId: vi.fn(async (type: string, code: string) => `id-${type}-${code}`),
		tracts: vi.fn(async () => ({ tracts: [t("A"), t("C")], missing: [] })),
		...over
	};
}

describe("hpiWhereCodes", () => {
	it("the Where's areas give the codes of the tracts in them", async () => {
		const d = deps();
		const signal = new AbortController().signal;
		expect(await hpiWhereCodes(DATA, signal, d)).toEqual(new Set(["A", "C"]));
		expect(d.refs).toHaveBeenCalledWith(DATA, signal);
		expect(d.tracts).toHaveBeenCalledWith(
			[
				{ type: "county", code: "019" },
				{ type: "city", code: "fresno" }
			],
			signal
		);
	});

	it("no Where is no tracts, never every Valley tract", async () => {
		const d = deps({ refs: vi.fn(async () => []) });
		expect(await hpiWhereCodes(DATA, undefined, d)).toEqual(new Set());
		expect(d.tracts).not.toHaveBeenCalled();
	});

	it("an unavailable Where passes through, with no tracts asked", async () => {
		const d = deps({ refs: vi.fn(async () => ({ unavailable: "point-outside" as const })) });
		expect(await hpiWhereCodes(DATA, undefined, d)).toEqual({ unavailable: "point-outside" });
		expect(d.tracts).not.toHaveBeenCalled();
	});

	it("areas the server doesn't know are an unresolved region, with no tracts asked", async () => {
		const d = deps({ regionId: vi.fn(async () => null) });
		expect(await hpiWhereCodes(DATA, undefined, d)).toEqual({ unavailable: "region-unresolved" });
		expect(d.regionId).toHaveBeenCalledWith("county", "019");
		expect(d.regionId).toHaveBeenCalledWith("city", "fresno");
		expect(d.tracts).not.toHaveBeenCalled();
	});

	it("one area the server knows is enough: the tracts are asked", async () => {
		const d = deps({
			regionId: vi.fn(async (type: string) => (type === "city" ? "id-city" : null))
		});
		expect(await hpiWhereCodes(DATA, undefined, d)).toEqual(new Set(["A", "C"]));
	});

	it("rejects when the regions or the tract list can't be loaded", async () => {
		const error = new Error("down");
		const d = deps({ tracts: vi.fn(async () => Promise.reject(error)) });
		await expect(hpiWhereCodes(DATA, undefined, d)).rejects.toBe(error);
		const lookup = deps({ regionId: vi.fn(async () => Promise.reject(error)) });
		await expect(hpiWhereCodes(DATA, undefined, lookup)).rejects.toBe(error);
	});
});
