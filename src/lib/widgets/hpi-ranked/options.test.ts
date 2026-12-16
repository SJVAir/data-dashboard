import { describe, expect, it } from "vitest";
import { RankedOptionsSchema, rankedOptions } from "./options";

describe("Ranked tracts options", () => {
	it("is strict: only leastHealthyOnly true", () => {
		expect(RankedOptionsSchema.safeParse({ leastHealthyOnly: true }).success).toBe(true);
		expect(RankedOptionsSchema.safeParse({}).success).toBe(true);
		expect(RankedOptionsSchema.safeParse({ leastHealthyOnly: false }).success).toBe(false);
		expect(RankedOptionsSchema.safeParse({ other: 1 }).success).toBe(false);
	});

	it("reads the switch, off for anything invalid or missing", () => {
		expect(rankedOptions({ leastHealthyOnly: true })).toEqual({ leastHealthyOnly: true });
		expect(rankedOptions(undefined)).toEqual({ leastHealthyOnly: false });
		expect(rankedOptions({ leastHealthyOnly: "yes" })).toEqual({ leastHealthyOnly: false });
		expect(rankedOptions({ leastHealthyOnly: true, x: 1 })).toEqual({ leastHealthyOnly: false });
	});
});
