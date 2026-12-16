import "../../../app.css";
import { beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { placePicker } from "$lib/components/dialogs/lazy.svelte";
import type { ProfileTract } from "$lib/data/hpi-tract";
import type { PlaceRef } from "$lib/data/schema";
import type { Dashboard, WidgetInstance } from "$lib/documents/schema";
import { m } from "$lib/paraglide/messages.js";
import { createMemoryPlatform } from "$lib/platform/memory";
import { APP_CONTEXT_KEY, initApp } from "$lib/store/app.svelte";
import { DocumentSession } from "$lib/store/document-session.svelte";
import { createMemoryTabHub } from "$lib/store/tab-channel";
import ProfileWidget from "./ProfileWidget.svelte";

const fake = vi.hoisted(() => ({
	profileTract: undefined as
		((place: PlaceRef | undefined, signal?: AbortSignal) => Promise<ProfileTract>) | undefined
}));
vi.mock("$lib/data/hpi-tract", () => ({
	profileTract: (place: PlaceRef | undefined, signal?: AbortSignal) =>
		fake.profileTract!(place, signal)
}));

beforeEach(() => {
	fake.profileTract = undefined;
});

function profile(place?: PlaceRef): WidgetInstance {
	return {
		id: "p1",
		type: "hpi-profile",
		title: null,
		rect: { x: 0, y: 0, w: 4, h: 10 },
		data: { ...(place ? { place } : {}), layers: [{ dataset: "hpi" }] }
	};
}

async function show(widget: WidgetInstance) {
	const platform = createMemoryPlatform();
	const app = await initApp(platform, { channel: createMemoryTabHub().channel(), tabId: "t1" });
	const id = await app.index.createBlank();
	const stored = (await platform.documents.get(app.space, id)) as Dashboard;
	await platform.documents.commit(app.space, {
		docId: id,
		baseVersion: stored.version,
		doc: { ...stored, body: { widgets: [widget] } },
		entries: []
	});
	const session = (await DocumentSession.open(platform, app.space, id, "t2"))!;
	app.current = { session, isStarter: false };
	return render(ProfileWidget, {
		props: { widget },
		context: new Map<unknown, unknown>([[APP_CONTEXT_KEY, app]])
	});
}

test("no place shows the choose-a-place prompt", async () => {
	fake.profileTract = async () => ({ kind: "no-place" });
	const screen = await show(profile());
	const choose = screen.getByRole("button", { name: m.widget_state_choose_place() });
	await expect.element(choose).toBeVisible();
	placePicker.widgetId = null;
	await choose.click();
	expect(placePicker.widgetId).toBe("p1");
});

test("an area shows the area note with Change place", async () => {
	fake.profileTract = async () => ({ kind: "area" });
	const screen = await show(profile({ kind: "region", type: "county", code: "fresno" }));
	await expect.element(screen.getByText(m.hpi_profile_area_note())).toBeVisible();
	expect(screen.getByText(m.hpi_profile_outside_note()).query()).toBeNull();
	placePicker.widgetId = null;
	await screen.getByRole("button", { name: m.hpi_profile_change_place() }).click();
	expect(placePicker.widgetId).toBe("p1");
});

test("a point outside every tract shows the no-tract note", async () => {
	fake.profileTract = async () => ({ kind: "outside" });
	const screen = await show(profile({ kind: "point", lat: 40, lon: -100 }));
	await expect.element(screen.getByText(m.hpi_profile_outside_note())).toBeVisible();
	expect(screen.getByText(m.hpi_profile_area_note()).query()).toBeNull();
	placePicker.widgetId = null;
	await screen.getByRole("button", { name: m.hpi_profile_change_place() }).click();
	expect(placePicker.widgetId).toBe("p1");
});

test("a failed lookup shows Retry and retrying looks up again", async () => {
	let calls = 0;
	fake.profileTract = async () => {
		calls++;
		if (calls === 1) throw new Error("lookup failed");
		return { kind: "tract", code: "06019000602", via: null };
	};
	const screen = await show(profile({ kind: "point", lat: 36.7, lon: -119.8 }));
	const retry = screen.getByRole("button", { name: m.widget_state_retry() });
	await expect.element(retry).toBeVisible();
	await retry.click();
	await expect.poll(() => calls).toBe(2);
	await expect
		.poll(() =>
			screen.container.querySelector("[data-profile-tract]")?.getAttribute("data-profile-tract")
		)
		.toBe("06019000602");
});

test("a lookup rejected with no reason still shows Retry", async () => {
	fake.profileTract = () => Promise.reject(undefined);
	const screen = await show(profile({ kind: "point", lat: 36.7, lon: -119.8 }));
	await expect.element(screen.getByRole("button", { name: m.widget_state_retry() })).toBeVisible();
});
