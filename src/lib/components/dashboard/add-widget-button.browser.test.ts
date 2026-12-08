import "../../../app.css";
import Plus from "@lucide/svelte/icons/plus";
import { afterEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import type { TourEvent } from "$lib/tour/events";
import { onTour } from "$lib/tour/signals";
import AddWidgetButton from "./AddWidgetButton.svelte";

// One data type, whose add (opening the Data Portal) throws straight away.
vi.mock("$lib/widgets/registry", () => ({
	addWidgetEntries: () => [
		{ type: { type: "fake", label: () => "Fake", icon: Plus }, direct: false }
	]
}));
vi.mock("$lib/actions/dashboard", () => ({
	addWidget: vi.fn(),
	startGetData: vi.fn(() => {
		throw new Error("add failed");
	})
}));
vi.mock("$lib/store/app.svelte", () => ({ useApp: () => ({}) }));

const offs: (() => void)[] = [];
afterEach(() => {
	for (const off of offs.splice(0)) off();
});

test("an add that throws still tells the tour it's done", async () => {
	const events: TourEvent["kind"][] = [];
	offs.push(onTour((event) => events.push(event.kind)));
	// The menu item's handler rethrows; that error is the add's, not the test's.
	const swallow = (event: ErrorEvent) => {
		if (event.error instanceof Error && event.error.message === "add failed")
			event.preventDefault();
	};
	window.addEventListener("error", swallow);
	offs.push(() => window.removeEventListener("error", swallow));
	await render(AddWidgetButton);
	await page.getByRole("button", { name: "Add widget" }).click();
	await page.getByRole("menuitem", { name: "Fake" }).click();
	await expect.poll(() => events).toEqual(["add-type-chosen", "add-type-done"]);
});
