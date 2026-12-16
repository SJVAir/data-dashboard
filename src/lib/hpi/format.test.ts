import { describe, expect, it } from "vitest";
import type { HPIMeta } from "@sjvair/sdk";
import { citationText, percentileText, valueText } from "./format";

const META = {
	texts: { percentile: "Healthier conditions than {percent} of California census tracts" },
	attribution: { citation: "Report. Accessed {date}. https://example.org" }
} as unknown as HPIMeta;

describe("percentileText", () => {
	it("puts the percent in the server's words", () => {
		expect(percentileText(META, 0.352)).toBe(
			"Healthier conditions than 35% of California census tracts"
		);
	});
});

describe("valueText", () => {
	it("shows a share as a percent, at the field's precision", () => {
		expect(valueText({ format: "percent", precision: 0 }, 0.42, "")).toBe("42%");
		expect(valueText({ format: "percent", precision: 1 }, 0.425, "")).toBe("42.5%");
	});
	it("shows a number with the catalog's units", () => {
		expect(valueText({ format: "number", precision: 0 }, 4254, "people")).toBe("4,254 people");
		expect(valueText({ format: "number", precision: 0 }, 4254, "")).toBe("4,254");
	});
	it("shows dollars", () => {
		expect(valueText({ format: "currency", precision: 0 }, 30500, "")).toBe("$30,500");
	});
});

describe("citationText", () => {
	it("fills every placeholder", () => {
		const twice = { attribution: { citation: "{date} and {date}" } } as unknown as HPIMeta;
		expect(citationText(twice, new Date("2026-12-15T20:00:00Z"))).toBe(
			"Dec 15, 2026 and Dec 15, 2026"
		);
	});
	it("fills the Pacific date", () => {
		// 01:00 UTC on the 16th is still the 15th in Pacific time.
		expect(citationText(META, new Date("2026-12-16T01:00:00Z"))).toBe(
			"Report. Accessed Dec 15, 2026. https://example.org"
		);
	});
});
