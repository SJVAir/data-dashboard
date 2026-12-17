import { describe, expect, it } from "vitest";
import type { HPIMeta } from "@sjvair/sdk";
import { HPI_LIFE_EXPECTANCY, HPI_SCORE } from "$lib/widgets/hpi-types";
import { citationText, percentileText, valueText } from "./format";

const META = {
	texts: {
		percentile: "Healthier conditions than {percent} of California census tracts",
		field_percentile: "Better than {percent} of California census tracts"
	},
	attribution: { citation: "Report. Accessed {date}. https://example.org" }
} as unknown as HPIMeta;

describe("percentileText", () => {
	it("words the overall score's percentile as healthier conditions", () => {
		expect(percentileText(META, HPI_SCORE, 0.352)).toBe(
			"Healthier conditions than 35% of California census tracts"
		);
	});
	// A single field's percentile still points toward healthier (a high PM2.5 has a low one), but
	// "healthier conditions" under, say, Education reads as if education were a health condition.
	it("words any other field's percentile as better than", () => {
		expect(percentileText(META, "hpi-education", 0.64)).toBe(
			"Better than 64% of California census tracts"
		);
		expect(percentileText(META, HPI_LIFE_EXPECTANCY, 0.94)).toBe(
			"Better than 94% of California census tracts"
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
