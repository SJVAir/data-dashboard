import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import type { FeatureListItem } from "@sjvair/map-sdk";
import type { HPIMeta } from "@sjvair/sdk";
import "../../../app.css";
import type { HPIProps, HPITractInfo } from "./data/hpi-block.svelte";
import { hpiTooltips } from "./hpi-tooltip";
import RenderSnippet from "./test-harness/RenderSnippet.svelte";

const META = {
	fields: { "hpi-score": { column: "hpi", percentile: true, format: "number", precision: 1 } },
	texts: {
		percentile: "Healthier than {percent}",
		field_percentile: "Better than {percent}",
		quartile: { "1": "Least", "2": "Second", "3": "Third", "4": "Best" },
		not_scored: "Not scored.",
		not_covered: "Not covered.",
		no_value: "No value."
	}
} as unknown as HPIMeta;

const INFO: HPITractInfo = {
	name: "Tract A",
	field: { value: null, percentile: null },
	score: { percentile: 0.2, quartile: 1, least_healthy: true },
	leb: { value: null },
	scored: true,
	covered: true
};
const item = { refKey: "region:tract:A" } as unknown as FeatureListItem;
const props = { refKey: "region:tract:A", name: "Tract A", code: "A", value: 1 } as HPIProps;

function context(loaded: { tract: boolean; meta: boolean }) {
	return {
		tract: () => (loaded.tract ? INFO : undefined),
		meta: () => (loaded.meta ? META : null),
		field: () => "hpi-score",
		label: () => undefined
	};
}

describe("hpiTooltips", () => {
	it("gives nothing until the tract and the meta are loaded", () => {
		const loaded = { tract: false, meta: false };
		const tooltip = hpiTooltips(context(loaded));
		expect(tooltip(item, props, false)).toBeUndefined();
		loaded.tract = true;
		expect(tooltip(item, props, false)).toBeUndefined();
		loaded.meta = true;
		expect(tooltip(item, props, false)).toBeDefined();
	});

	it("keeps one snippet for a tract's form while its card is mounted", async () => {
		const tooltip = hpiTooltips(context({ tract: true, meta: true }));
		const snippet = tooltip(item, props, true)!;
		const screen = await render(RenderSnippet, { snippet });
		await expect.element(screen.getByRole("heading", { name: "Tract A" })).toBeVisible();
		expect(tooltip(item, props, true)).toBe(snippet);
		await screen.unmount();
		expect(tooltip(item, props, true)).not.toBe(snippet);
	});

	it("gives the hover and interactive forms their own snippets", async () => {
		const tooltip = hpiTooltips(context({ tract: true, meta: true }));
		const hover = tooltip(item, props, false)!;
		const pinned = tooltip(item, props, true)!;
		expect(hover).not.toBe(pinned);
		const screen = await render(RenderSnippet, { snippet: pinned });
		await expect.element(screen.getByRole("heading", { name: "Tract A" })).toBeVisible();
		expect(tooltip(item, props, true)).toBe(pinned);
		expect(tooltip(item, props, false)).not.toBe(pinned);
	});
});
