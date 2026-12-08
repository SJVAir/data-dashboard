import { describe, expect, it, vi } from "vitest";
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
});
