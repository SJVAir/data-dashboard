import { describe, expect, it, vi } from "vitest";
import type { lookupRegionPlace } from "@sjvair/sdk";
import { profileTract, tractAt, type TractDeps } from "./hpi-tract";

type TractRegion = Awaited<ReturnType<typeof lookupRegionPlace>>[number];
const tract = (id: string, version: string) =>
	({ type: "tract", external_id: id, boundary: { version } }) as unknown as TractRegion;
const both = [tract("06019000600", "2010"), tract("06019000602", "2020")];

function deps(regions: TractRegion[] = both): TractDeps {
	return {
		tractYear: vi.fn().mockResolvedValue(2020),
		locate: vi.fn().mockResolvedValue({ lat: 36.7371, lon: -119.7871 }),
		lookup: vi.fn().mockResolvedValue(regions)
	};
}

describe("tractAt", () => {
	it("keeps only the meta's tract year", async () => {
		await expect(tractAt(36.7371, -119.7871, undefined, deps())).resolves.toBe("06019000602");
	});

	it("is null when no tract has that year", async () => {
		await expect(tractAt(36.1, -119.1, undefined, deps([]))).resolves.toBeNull();
	});

	it("is null when only a 2010 tract is listed", async () => {
		const d = deps([tract("06019000600", "2010")]);
		await expect(tractAt(36.2, -119.2, undefined, d)).resolves.toBeNull();
	});

	it("rejects only the caller whose signal aborts", async () => {
		const d = deps();
		const controller = new AbortController();
		const aborted = tractAt(36.3, -119.3, controller.signal, d);
		const other = tractAt(36.3, -119.3, undefined, d);
		controller.abort();
		await expect(aborted).rejects.toThrow();
		await expect(other).resolves.toBe("06019000602");
		expect(d.lookup).toHaveBeenCalledTimes(1);
		expect(d.lookup).toHaveBeenCalledWith(36.3, -119.3);
	});

	it("looks up once per rounded point", async () => {
		const d = deps();
		await tractAt(36.7371, -119.7871, undefined, d);
		await tractAt(36.7372, -119.7872, undefined, d);
		expect(d.lookup).toHaveBeenCalledTimes(1);
		expect(d.lookup).toHaveBeenCalledWith(36.737, -119.787);
	});

	it("retries a failed lookup, and its error names no coordinates", async () => {
		const d = deps();
		vi.mocked(d.lookup).mockRejectedValueOnce(new Error("at 35.5,-118.5 failed"));
		const failure = await tractAt(35.5, -118.5, undefined, d).catch((e: Error) => e);
		expect(failure).toBeInstanceOf(Error);
		expect((failure as Error).message).not.toMatch(/35\.5|118\.5/);
		await expect(tractAt(35.5, -118.5, undefined, d)).resolves.toBe("06019000602");
		expect(d.lookup).toHaveBeenCalledTimes(2);
	});
});

describe("profileTract", () => {
	it("a tract place needs no lookup", async () => {
		const d = deps();
		await expect(
			profileTract({ kind: "region", type: "tract", code: "06019000602" }, undefined, d)
		).resolves.toEqual({ kind: "tract", code: "06019000602", via: null });
		expect(d.lookup).not.toHaveBeenCalled();
	});

	it("an area is not a tract", async () => {
		await expect(
			profileTract({ kind: "region", type: "county", code: "019" }, undefined, deps())
		).resolves.toEqual({ kind: "area" });
	});

	it("a school resolves through its point", async () => {
		const d = deps();
		const place = { kind: "location", source: "school", code: "10101" } as const;
		await expect(profileTract(place, undefined, d)).resolves.toEqual({
			kind: "tract",
			code: "06019000602",
			via: place
		});
		expect(d.locate).toHaveBeenCalledWith("school", "10101", undefined);
	});

	it("a location the server doesn't know is outside", async () => {
		const d = deps();
		vi.mocked(d.locate).mockResolvedValue(null);
		await expect(
			profileTract({ kind: "location", source: "school", code: "x" }, undefined, d)
		).resolves.toEqual({ kind: "outside" });
	});

	it("a point resolves to its tract, via the point", async () => {
		const place = { kind: "point", lat: 36.7371, lon: -119.7871 } as const;
		await expect(profileTract(place, undefined, deps())).resolves.toEqual({
			kind: "tract",
			code: "06019000602",
			via: place
		});
	});

	it("a point outside every tract is outside", async () => {
		await expect(
			profileTract({ kind: "point", lat: 30.1, lon: -110.1 }, undefined, deps([]))
		).resolves.toEqual({ kind: "outside" });
	});

	it("no place and the default place are no-place", async () => {
		await expect(profileTract(undefined, undefined, deps())).resolves.toEqual({ kind: "no-place" });
		await expect(profileTract({ kind: "default-place" }, undefined, deps())).resolves.toEqual({
			kind: "no-place"
		});
	});
});
