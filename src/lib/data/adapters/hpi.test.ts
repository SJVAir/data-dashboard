import { describe, expect, it } from "vitest";
import type { AdapterContext, AdapterRequest } from "./registry";
import { hpiAdapter } from "./hpi";

describe("hpiAdapter", () => {
	it("offers no level", () => {
		expect(hpiAdapter.id).toBe("hpi");
		expect(hpiAdapter.offered(["day"], {} as never)).toEqual([]);
	});
	it("rejects target and fetch: the Map's own block draws it", async () => {
		const ctx = {} as AdapterContext;
		await expect(hpiAdapter.target({} as never, ctx)).rejects.toThrow(/Map's own block/);
		await expect(
			hpiAdapter.fetch({} as AdapterRequest, ctx, new AbortController().signal)
		).rejects.toThrow(/Map's own block/);
	});
});
