import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import type { HPIMeta } from "@sjvair/sdk";
import "../../../app.css";
import type { HPITractInfo } from "./data/hpi-block.svelte";
import HPITractCard from "./HPITractCard.svelte";

const META = {
	fields: {
		"hpi-score": { column: "hpi", percentile: true, format: "number", precision: 1 },
		"hpi-pm25": { column: "pm25", percentile: true, format: "number", precision: 1 },
		"hpi-white": { column: "pop_white_pct", percentile: false, format: "percent", precision: 0 },
		"hpi-life-expectancy": { column: "leb", percentile: false, format: "number", precision: 1 }
	},
	texts: {
		percentile: "Healthier conditions than {percent} of California census tracts",
		field_percentile: "Better than {percent} of California census tracts",
		quartile: { "1": "Least healthy 25%", "2": "Second", "3": "Third", "4": "Healthiest 25%" },
		not_scored: "Not scored.",
		not_covered: "Not covered.",
		no_value: "No value."
	}
} as unknown as HPIMeta;

const LABELS: Record<string, { label: string; units?: string }> = {
	"hpi-score": { label: "Overall HPI" },
	"hpi-pm25": { label: "Fine particles", units: "µg/m³" },
	"hpi-white": { label: "White residents" },
	"hpi-life-expectancy": { label: "Life expectancy", units: "years" }
};
const label = (id: string) => LABELS[id];

const SCORED: HPITractInfo = {
	name: "Census Tract 1, Fresno County",
	field: { value: 12.3, percentile: 0.35 },
	score: { percentile: 0.2, quartile: 1, least_healthy: true },
	leb: { value: 78.5 },
	scored: true,
	covered: true
};

function show(info: HPITractInfo, field = "hpi-pm25", interactive = false) {
	return render(HPITractCard, { info, meta: META, field, label, interactive });
}

describe("HPITractCard", () => {
	it("shows a scored tract's name, field, rank, quartile and life expectancy", async () => {
		const screen = await show(SCORED);
		await expect.element(screen.getByRole("heading", { name: SCORED.name })).toBeVisible();
		await expect.element(screen.getByText("Fine particles")).toBeVisible();
		await expect.element(screen.getByText("12.3 µg/m³")).toBeVisible();
		// The field's rank is a single field's; the overall score's is healthier conditions.
		await expect
			.element(screen.getByText("Better than 35% of California census tracts"))
			.toBeVisible();
		await expect
			.element(screen.getByText("Healthier conditions than 20% of California census tracts"))
			.toBeVisible();
		await expect.element(screen.getByText("Least healthy 25%")).toBeVisible();
		await expect.element(screen.getByText("78.5 years")).toBeVisible();
	});

	it("shows life expectancy once when it is the shaded field", async () => {
		const screen = await show(
			{ ...SCORED, field: { value: 78.5, percentile: null } },
			"hpi-life-expectancy"
		);
		await expect.element(screen.getByText("78.5 years")).toBeVisible();
		expect(screen.container.querySelector("[data-hpi-card-field]")).toBeNull();
		expect(screen.container.querySelectorAll("[data-hpi-card-leb]")).toHaveLength(1);
	});

	it("shows an unscored tract's reason and no ranks", async () => {
		const screen = await show({
			...SCORED,
			field: { value: 10, percentile: null },
			score: { percentile: null, quartile: null, least_healthy: null },
			leb: { value: null },
			scored: false
		});
		await expect.element(screen.getByText("Not scored.")).toBeVisible();
		expect(screen.container.querySelector("[data-hpi-card-rank]")).toBeNull();
		expect(screen.container.querySelector("[data-hpi-card-leb]")).toBeNull();
		expect(screen.container.querySelector("[data-hpi-card-field]")).toBeNull();
	});

	it("keeps a context field's value on an unscored tract", async () => {
		const screen = await show(
			{
				...SCORED,
				field: { value: 0.42, percentile: null },
				score: { percentile: null, quartile: null, least_healthy: null },
				scored: false
			},
			"hpi-white"
		);
		await expect.element(screen.getByText("Not scored.")).toBeVisible();
		await expect.element(screen.getByText("42%")).toBeVisible();
	});

	it("says a tract with no row is not covered", async () => {
		const screen = await show({
			...SCORED,
			scored: false,
			covered: false,
			score: { percentile: null, quartile: null, least_healthy: null },
			leb: { value: null }
		});
		await expect.element(screen.getByText("Not covered.")).toBeVisible();
	});

	it("takes focus as the pinned form only", async () => {
		const hover = await show(SCORED);
		expect(hover.container.querySelector("[tabindex]")).toBeNull();
		const pinned = await show(SCORED, "hpi-pm25", true);
		expect(pinned.container.querySelector("[data-hpi-card=tract][tabindex='-1']")).not.toBeNull();
	});
});
