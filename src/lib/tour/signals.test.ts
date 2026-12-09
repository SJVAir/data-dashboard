import { describe, expect, it, vi } from "vitest";

const reported = vi.hoisted(() => [] as unknown[]);
vi.mock("$lib/safety/report", () => ({ report: (error: unknown) => reported.push(error) }));

import { emitTour, onTour } from "./signals";

describe("tour signals", () => {
	it("delivers to listeners and unsubscribes", () => {
		const seen = vi.fn();
		const stop = onTour(seen);
		emitTour({ kind: "copy-made" });
		expect(seen).toHaveBeenCalledWith({ kind: "copy-made" });
		stop();
		emitTour({ kind: "copy-made" });
		expect(seen).toHaveBeenCalledTimes(1);
	});

	it("is a no-op when nobody listens", () => {
		expect(() => emitTour({ kind: "add-menu-open" })).not.toThrow();
	});

	it("a throwing listener is reported and doesn't stop the others or reach the caller", () => {
		const boom = new Error("boom");
		const seen = vi.fn();
		const stopBad = onTour(() => {
			throw boom;
		});
		const stop = onTour(seen);
		expect(() => emitTour({ kind: "copy-made" })).not.toThrow();
		expect(seen).toHaveBeenCalledOnce();
		expect(reported).toEqual([boom]);
		stopBad();
		stop();
	});
});
