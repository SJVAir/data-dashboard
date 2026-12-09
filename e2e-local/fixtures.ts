/**
 * `test` for the local-stack suites: plain Playwright, except that every tour offer starts
 * answered (as in `e2e/fixtures.ts`), so no offer card sits over the controls a suite presses.
 * A suite that wants the offers can still clear the flags itself.
 */
import { expect, test as base } from "@playwright/test";
import { answerTourOffers } from "../e2e/fixtures";

export const test = base.extend<{ tourFlags: undefined }>({
	// Registered first, so the flags exist before any page script runs.
	tourFlags: [
		async ({ context }, use) => {
			await answerTourOffers(context);
			await use(undefined);
		},
		{ auto: true }
	]
});

export { expect };
