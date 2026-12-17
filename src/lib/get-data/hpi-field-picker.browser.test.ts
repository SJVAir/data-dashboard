import "../../app.css";
import axe from "axe-core";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { m } from "$lib/paraglide/messages.js";
import type { HPIChoice } from "$lib/widgets/map/hpi-choices";
import HPIFieldPicker from "./HPIFieldPicker.svelte";

const CHOICES: HPIChoice[] = [
	{ id: "hpi-score", label: "HPI score", group: "Overall" },
	{ id: "hpi-economic", label: "Economic", group: "Economic" },
	{ id: "hpi-employed", label: "Employed", group: "Economic", indent: true },
	{ id: "hpi-population", label: "Population", group: "About the people" }
];

const trigger = () =>
	page.getByRole("button", { name: new RegExp(`^${m.getdata_hpi_shade_by()}`) });

test("None first, then each group under its name, indicators indented; keyboard picks a field", async () => {
	const picked: string[] = [];
	const screen = await render(HPIFieldPicker, {
		choices: CHOICES,
		value: "hpi-score",
		summary: "The overall score.",
		onchange: (field: string) => picked.push(field)
	});
	await expect.element(trigger()).toHaveAccessibleName(`${m.getdata_hpi_shade_by()} HPI score`);
	await expect.element(trigger()).toHaveAccessibleDescription("The overall score.");
	// Closed (open, bits-ui's trigger carries aria-activedescendant, as every Select here does).
	expect((await axe.run(screen.container)).violations).toEqual([]);
	// The label is a real label for the trigger.
	const label = page.getByText(m.getdata_hpi_shade_by()).element() as HTMLLabelElement;
	expect(label.control).toBe(trigger().element());
	await trigger().click();
	const listbox = page.getByRole("listbox");
	await expect.element(listbox).toBeVisible();
	expect(listbox.getByRole("option").all()[0].element().textContent?.trim()).toBe(m.map_hpi_none());
	const economic = listbox.getByRole("group", { name: "Economic" });
	await expect.element(economic).toBeInTheDocument();
	const area = economic.getByRole("option", { name: "Economic" }).element() as HTMLElement;
	const indicator = economic.getByRole("option", { name: "Employed" }).element() as HTMLElement;
	expect(indicator.getBoundingClientRect().width).toBeGreaterThan(0);
	expect(parseFloat(getComputedStyle(indicator).paddingInlineStart)).toBeGreaterThan(
		parseFloat(getComputedStyle(area).paddingInlineStart)
	);
	await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
	expect(picked).toHaveLength(1);
});

test("None shows no summary", async () => {
	await render(HPIFieldPicker, { choices: CHOICES, value: "none", onchange: () => {} });
	await expect
		.element(trigger())
		.toHaveAccessibleName(`${m.getdata_hpi_shade_by()} ${m.map_hpi_none()}`);
	expect(page.getByText("The overall score.").query()).toBeNull();
});
