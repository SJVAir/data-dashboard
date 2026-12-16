import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sjvair/sdk", () => ({ getHPIMeta: vi.fn() }));

import { getHPIMeta, type HPIMeta } from "@sjvair/sdk";
import { hpiMeta, hpiScale, resetHpiMeta } from "./hpi-meta";

const fake = {
	scales: { "hpi-pm25": { levels: [{ key: "a" }] } },
	outline: { levels: [{ key: "outline" }] }
} as unknown as HPIMeta;

beforeEach(() => {
	resetHpiMeta();
	vi.mocked(getHPIMeta).mockReset();
});

describe("hpiMeta", () => {
	it("fetches once for two calls", async () => {
		vi.mocked(getHPIMeta).mockResolvedValue(fake);
		await Promise.all([hpiMeta(), hpiMeta()]);
		expect(getHPIMeta).toHaveBeenCalledTimes(1);
	});

	it("retries after a failure", async () => {
		vi.mocked(getHPIMeta).mockRejectedValueOnce(new Error("down")).mockResolvedValue(fake);
		await expect(hpiMeta()).rejects.toThrow("down");
		await expect(hpiMeta()).resolves.toBe(fake);
		expect(getHPIMeta).toHaveBeenCalledTimes(2);
	});
});

describe("hpiScale", () => {
	it("returns a field's scale, the outline, or null", () => {
		expect(hpiScale(fake, "hpi-pm25")).toBe(fake.scales["hpi-pm25" as never]);
		expect(hpiScale(fake, "outline")).toBe(fake.outline);
		expect(hpiScale(fake, "hpi-nope")).toBeNull();
	});
});
