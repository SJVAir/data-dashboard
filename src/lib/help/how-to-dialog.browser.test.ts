import "../../app.css";
import axe from "axe-core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";
import HowToDialog from "./HowToDialog.svelte";
import { howTo, openHowTo } from "$lib/components/dialogs/lazy.svelte";
import { animationsSettled } from "../../test/animations";
import { startTour } from "$lib/tour/launch.svelte";
import { navigate } from "../../router";

vi.mock("$lib/tour/launch.svelte", () => ({ startTour: vi.fn() }));

beforeEach(async () => {
	vi.mocked(startTour).mockClear();
	await page.viewport(1280, 800);
	await render(HowToDialog);
	openHowTo();
	await expect.element(page.getByRole("dialog", { name: "How do I…" })).toBeVisible();
});

const originalUrl = location.href;
afterEach(() => {
	howTo.open = false;
	history.replaceState(null, "", originalUrl);
	document.documentElement.removeAttribute("data-theme");
});

test("opens from Help with the three groups", async () => {
	await expect.element(page.getByRole("heading", { name: "Finding data" })).toBeVisible();
	await expect.element(page.getByRole("heading", { name: "Changing my dashboard" })).toBeVisible();
	await expect.element(page.getByRole("heading", { name: "Sharing and keeping" })).toBeVisible();
	await expect.element(page.getByRole("searchbox", { name: "Search questions" })).toBeVisible();
});

test("filters as you type and announces no match", async () => {
	const search = page.getByRole("searchbox", { name: "Search questions" });
	await search.fill("spreadsheet");
	await expect
		.element(page.getByRole("button", { name: "Get the data as a spreadsheet" }))
		.toBeVisible();
	expect(page.getByRole("button", { name: "Add a widget" }).elements()).toHaveLength(0);
	await search.fill("zzzz");
	await expect
		.element(page.getByRole("status").filter({ hasText: "No questions match" }))
		.toHaveTextContent('No questions match "zzzz".');
});

test("a question discloses its answer", async () => {
	const question = page.getByRole("button", { name: "Add a widget" });
	await expect.element(question).toHaveAttribute("aria-expanded", "false");
	await question.click();
	await animationsSettled(document.body);
	await expect.element(question).toHaveAttribute("aria-expanded", "true");
	await expect
		.element(page.getByRole("listitem").filter({ hasText: "Data widgets open the Data Portal" }))
		.toBeVisible();
});

test("Show me closes the dialog and starts chapter 2", async () => {
	await page.getByRole("button", { name: "Add a widget" }).click();
	await page.getByRole("button", { name: "Show me" }).click();
	expect(startTour).toHaveBeenCalledWith("chapter2");
	expect(howTo.open).toBe(false);
});

for (const theme of ["light", "dark"]) {
	test(`has no axe violations (${theme})`, async () => {
		document.documentElement.setAttribute("data-theme", theme);
		await page.getByRole("button", { name: "Add a widget" }).click();
		const dialog = page.getByRole("dialog").element();
		await animationsSettled(dialog);
		const results = await axe.run(dialog);
		expect(results.violations).toEqual([]);
	});
}

test("phone width is a full-height sheet", async () => {
	await page.viewport(400, 700);
	const dialog = page.getByRole("dialog").element();
	await animationsSettled(dialog);
	const box = dialog.getBoundingClientRect();
	expect(Math.round(box.height)).toBe(window.innerHeight);
	expect(Math.round(box.width)).toBe(window.innerWidth);
	await userEvent.keyboard("{Escape}");
});

test("no Show me on a share link (nothing to add a widget to until there's a copy)", async () => {
	howTo.open = false;
	await navigate("/shared/:token", { params: { token: "abc" } });
	openHowTo();
	await page.getByRole("button", { name: "Add a widget" }).click();
	await animationsSettled(document.body);
	await expect
		.element(page.getByRole("listitem").filter({ hasText: "Data widgets open the Data Portal" }))
		.toBeVisible();
	expect(page.getByRole("button", { name: "Show me" }).elements()).toHaveLength(0);
});
