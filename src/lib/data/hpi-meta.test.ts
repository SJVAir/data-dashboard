import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sjvair/sdk", () => ({
	getHPIMeta: vi.fn(),
	getHPITract: vi.fn(),
	getHPIValues: vi.fn()
}));

import {
	getHPIMeta,
	getHPITract,
	getHPIValues,
	type HPIMeta,
	type HPITract,
	type HPIValues
} from "@sjvair/sdk";
import { hpiMeta, hpiScale, hpiTract, hpiValues, resetHpiMeta } from "./hpi-meta";

const fake = {
	scales: { "hpi-pm25": { levels: [{ key: "a" }] } },
	outline: { levels: [{ key: "outline" }] }
} as unknown as HPIMeta;

beforeEach(() => {
	resetHpiMeta();
	vi.mocked(getHPIMeta).mockReset();
	vi.mocked(getHPIValues).mockReset();
	vi.mocked(getHPITract).mockReset();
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

describe("hpiTract", () => {
	const record = { code: "06019000602" } as unknown as HPITract;

	it("memoises per code", async () => {
		vi.mocked(getHPITract).mockResolvedValue(record);
		await Promise.all([hpiTract("06019000602"), hpiTract("06019000602"), hpiTract("06019000100")]);
		expect(getHPITract).toHaveBeenCalledTimes(2);
	});

	it("reads a real 404 from the SDK as null, and remembers it", async () => {
		const actual = await vi.importActual<typeof import("@sjvair/sdk")>("@sjvair/sdk");
		vi.mocked(getHPITract).mockImplementation(actual.getHPITract);
		const fetcher = vi.fn(
			async () =>
				new Response("{}", {
					status: 404,
					headers: { "content-type": "application/json" }
				})
		);
		vi.stubGlobal("fetch", fetcher);
		try {
			await expect(hpiTract("06019000600")).resolves.toBeNull();
			await expect(hpiTract("06019000600")).resolves.toBeNull();
			expect(fetcher).toHaveBeenCalledTimes(1);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("rejects only the caller whose signal aborts", async () => {
		vi.mocked(getHPITract).mockResolvedValue(record);
		const controller = new AbortController();
		const aborted = hpiTract("06019000602", controller.signal);
		const other = hpiTract("06019000602");
		controller.abort();
		await expect(aborted).rejects.toThrow();
		await expect(other).resolves.toBe(record);
		expect(getHPITract).toHaveBeenCalledWith("06019000602");
	});

	it("retries after a failure", async () => {
		const down = new Error("down", { cause: { result: { status: 500 } } });
		vi.mocked(getHPITract).mockRejectedValueOnce(down).mockResolvedValue(record);
		await expect(hpiTract("06019000602")).rejects.toThrow("down");
		await expect(hpiTract("06019000602")).resolves.toBe(record);
		expect(getHPITract).toHaveBeenCalledTimes(2);
	});

	it("resetHpiMeta forgets it", async () => {
		vi.mocked(getHPITract).mockResolvedValue(record);
		await hpiTract("06019000602");
		resetHpiMeta();
		await hpiTract("06019000602");
		expect(getHPITract).toHaveBeenCalledTimes(2);
	});
});
