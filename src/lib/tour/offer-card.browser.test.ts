import "../../app.css";
import axe from "axe-core";
import { afterEach, expect, test } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import OfferCard from "./OfferCard.svelte";

const props = {
	heading: "New here?",
	body: "Take a 2-minute tour of the dashboard and how to add your own widget.",
	startLabel: "Start tour",
	onstart: () => {},
	ondismiss: () => {}
};

afterEach(() => {
	document.documentElement.removeAttribute("data-theme");
});

const card = () => document.querySelector<HTMLElement>("[data-tour-offer]")!;
/** The computed color of a theme token, via a probe element. */
function token(name: string): string {
	const probe = document.createElement("div");
	probe.style.color = `var(${name})`;
	document.body.append(probe);
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}

test("the card is filled with the primary color, with an icon badge and a highlight top edge", async () => {
	await render(OfferCard, { props });
	await expect.element(page.getByRole("region", { name: "New here?" })).toBeVisible();
	const style = getComputedStyle(card());
	expect(style.backgroundColor).toBe(token("--primary"));
	expect(style.color).toBe(token("--primary-foreground"));
	expect(style.borderTopWidth).toBe("4px");
	expect(style.borderTopColor).toBe(token("--highlight"));
	expect(style.borderBottomWidth).toBe("0px");
	const badge = card().querySelector<HTMLElement>("[data-offer-badge]")!;
	expect(badge.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
	expect(badge.getBoundingClientRect().width).toBe(32);
	expect(getComputedStyle(badge).borderRadius).not.toBe("0px");
});

test("Start tour is a light button on the card", async () => {
	await render(OfferCard, { props });
	const start = page.getByRole("button", { name: "Start tour" }).element();
	expect(getComputedStyle(start).backgroundColor).toBe(token("--primary-foreground"));
	expect(getComputedStyle(start).color).toBe(token("--primary"));
});

for (const [theme, width, height] of [
	["light", 1280, 800],
	["dark", 1280, 800],
	["light", 390, 844],
	["dark", 390, 844]
] as const) {
	test(`no axe violations on the card (${theme}, ${width}×${height})`, async () => {
		document.documentElement.setAttribute("data-theme", theme);
		await page.viewport(width, height);
		await render(OfferCard, { props });
		await expect.element(page.getByRole("region", { name: "New here?" })).toBeVisible();
		const results = await axe.run(card());
		expect(results.violations).toEqual([]);
	});
}
