import "../../app.css";
import axe from "axe-core";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { m } from "$lib/paraglide/messages.js";
import type { HPIChoice } from "$lib/widgets/map/hpi-choices";
import HPIFieldListHarness from "./test-harness/HPIFieldListHarness.svelte";

const CHOICES: HPIChoice[] = [
	{ id: "hpi-score", label: "HPI score", group: "Overall" },
	{ id: "hpi-economic", label: "Economic", group: "Economic" },
	{ id: "hpi-employed", label: "Employed", group: "Economic", indent: true },
	{ id: "hpi-population", label: "Population", group: "About the people" }
];
const MANY: HPIChoice[] = Array.from({ length: 9 }, (_, i) => ({
	id: `f${i}`,
	label: `Field ${i}`,
	group: "G"
}));

const up = (name: string) =>
	page.getByRole("button", { name: m.get_data_hpi_move_up({ field: name }) });
const down = (name: string) =>
	page.getByRole("button", { name: m.get_data_hpi_move_down({ field: name }) });
const remove = (name: string) =>
	page.getByRole("button", { name: m.get_data_hpi_remove_field({ field: name }) });
const items = () =>
	page
		.getByRole("listitem")
		.all()
		.map((e) => e.element().textContent?.trim());

test("the list shows fields in order with move and remove", async () => {
	const screen = await render(HPIFieldListHarness, {
		fields: ["hpi-score", "hpi-economic", "hpi-employed"],
		choices: CHOICES
	});
	expect(items()).toEqual(["HPI score", "Economic", "Employed"]);
	await expect.element(up("HPI score")).toBeDisabled();
	await expect.element(up("Economic")).toBeEnabled();
	await expect.element(down("Employed")).toBeDisabled();
	await expect.element(remove("Economic")).toBeEnabled();
	expect((await axe.run(screen.container)).violations).toEqual([]);
});

test("Move up reorders, announces and keeps focus", async () => {
	await render(HPIFieldListHarness, {
		fields: ["hpi-score", "hpi-economic", "hpi-employed"],
		choices: CHOICES
	});
	up("Economic").element().focus();
	await userEvent.keyboard("{Enter}");
	expect(items()).toEqual(["Economic", "HPI score", "Employed"]);
	await expect
		.element(page.getByRole("status"))
		.toHaveTextContent(
			m.get_data_hpi_field_moved({ field: "Economic", position: "1", count: "3" })
		);
	// It's now first, so Move up is disabled: focus goes to Move down.
	expect(document.activeElement).toBe(down("Economic").element());
	await userEvent.keyboard("{Enter}");
	expect(items()).toEqual(["HPI score", "Economic", "Employed"]);
	expect(document.activeElement).toBe(down("Economic").element());
});

test("Remove is disabled on the last field, and removing keeps focus in the list", async () => {
	await render(HPIFieldListHarness, { fields: ["hpi-score", "hpi-economic"], choices: CHOICES });
	remove("HPI score").element().focus();
	await userEvent.keyboard("{Enter}");
	expect(items()).toEqual(["Economic"]);
	await expect
		.element(page.getByRole("status"))
		.toHaveTextContent(m.get_data_hpi_field_removed({ field: "HPI score" }));
	await expect.element(remove("Economic")).toBeDisabled();
	// Nothing left to remove: focus is on the add picker, not lost.
	expect(document.activeElement).toBe(
		page.getByRole("button", { name: new RegExp(m.get_data_hpi_add_field()) }).element()
	);
});

test("Add a field leaves out chosen fields and hides at 8", async () => {
	await render(HPIFieldListHarness, {
		fields: ["f0", "f1", "f2", "f3", "f4", "f5", "f6"],
		choices: MANY
	});
	const trigger = page.getByRole("button", { name: new RegExp(m.get_data_hpi_add_field()) });
	await trigger.click();
	const options = page
		.getByRole("option")
		.all()
		.map((o) => o.element().textContent?.trim());
	expect(options).toEqual(["Field 7", "Field 8"]);
	await userEvent.keyboard("{Enter}");
	expect(items()).toHaveLength(8);
	await expect
		.element(page.getByRole("status"))
		.toHaveTextContent(m.get_data_hpi_field_added({ field: "Field 7", position: "8" }));
	expect(
		page.getByRole("button", { name: new RegExp(m.get_data_hpi_add_field()) }).query()
	).toBeNull();
	expect(document.activeElement).toBe(up("Field 7").element());
});

test("every control is reachable by keyboard", async () => {
	await render(HPIFieldListHarness, { fields: ["hpi-score", "hpi-economic"], choices: CHOICES });
	await userEvent.tab();
	expect(document.activeElement).toBe(down("HPI score").element());
	await userEvent.tab();
	expect(document.activeElement).toBe(remove("HPI score").element());
	await userEvent.tab();
	expect(document.activeElement).toBe(up("Economic").element());
});

test("adding the last unchosen field keeps focus in the list", async () => {
	await render(HPIFieldListHarness, { fields: ["hpi-score"], choices: CHOICES.slice(0, 2) });
	const trigger = page.getByRole("button", { name: new RegExp(m.get_data_hpi_add_field()) });
	await trigger.click();
	await userEvent.keyboard("{Enter}");
	expect(items()).toEqual(["HPI score", "Economic"]);
	expect(trigger.query()).toBeNull();
	expect(document.activeElement).toBe(up("Economic").element());
});

test("the same announcement is read again", async () => {
	await render(HPIFieldListHarness, {
		fields: ["hpi-score", "hpi-economic", "hpi-employed"],
		choices: CHOICES
	});
	const status = page.getByRole("status").element();
	const seen: string[] = [];
	new MutationObserver(() => seen.push(status.textContent ?? "")).observe(status, {
		childList: true,
		characterData: true,
		subtree: true
	});
	up("Economic").element().focus();
	await userEvent.keyboard("{Enter}");
	await userEvent.keyboard("{Enter}");
	// Move up, then (now first) Move down on the same row: different text, then back: the
	// same text as the first must be set again after a clear.
	await userEvent.keyboard("{Enter}");
	await expect.poll(() => seen.filter((t) => t === "").length).toBeGreaterThan(1);
});
