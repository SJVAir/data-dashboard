import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sjvair/sdk", () => ({ getHPIMeta: vi.fn(), getHPIValues: vi.fn() }));

import { getHPIMeta, getHPIValues, type HPIMeta, type HPIValues } from "@sjvair/sdk";
import { hpiMeta, hpiScale, hpiValues, resetHpiMeta } from "./hpi-meta";

const fake = {
	scales: { "hpi-pm25": { levels: [{ key: "a" }] } },
	outline: { levels: [{ key: "outline" }] }
} as unknown as HPIMeta;

beforeEach(() => {
	resetHpiMeta();
	vi.mocked(getHPIMeta).mockReset();
	vi.mocked(getHPIValues).mockReset();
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

describe("hpiValues", () => {
	const score = { field: "hpi-score", tracts: {} } as HPIValues;

	it("fetches each field once for the page", async () => {
		vi.mocked(getHPIValues).mockResolvedValue(score);
		await Promise.all([hpiValues("hpi-score"), hpiValues("hpi-score"), hpiValues("hpi-pm25")]);
		expect(getHPIValues).toHaveBeenCalledTimes(2);
		expect(getHPIValues).toHaveBeenCalledWith("hpi-score");
		expect(getHPIValues).toHaveBeenCalledWith("hpi-pm25");
	});

	it("retries a field after a failure", async () => {
		vi.mocked(getHPIValues).mockRejectedValueOnce(new Error("down")).mockResolvedValue(score);
		await expect(hpiValues("hpi-score")).rejects.toThrow("down");
		await expect(hpiValues("hpi-score")).resolves.toBe(score);
		expect(getHPIValues).toHaveBeenCalledTimes(2);
	});

	it("rejects only the caller whose signal aborts", async () => {
		vi.mocked(getHPIValues).mockResolvedValue(score);
		const controller = new AbortController();
		const aborted = hpiValues("hpi-score", controller.signal);
		const other = hpiValues("hpi-score");
		controller.abort();
		await expect(aborted).rejects.toThrow();
		await expect(other).resolves.toBe(score);
	});
});
