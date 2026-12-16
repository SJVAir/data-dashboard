import { getContext, setContext, untrack } from "svelte";
import { toast } from "svelte-sonner";
import { displayNames } from "$lib/documents/names";
import { m } from "$lib/paraglide/messages.js";
import type { Platform, SpaceId } from "$lib/platform/types";
import type { SyncContext } from "$lib/sync/context";
import type { SyncWorker } from "$lib/sync/worker.svelte";
import { BUILD_ID } from "$lib/safety/build-id";
import { StorageProtection } from "$lib/safety/protection.svelte";
import { purgeExpired } from "$lib/safety/purge";
import { report } from "$lib/safety/report";
import { updateNotice } from "$lib/safety/update-notice.svelte";
import { barChange } from "$lib/places/replace";
import { sameRef } from "$lib/places/types";
import {
	defaultStarterPlace,
	readStarterArea,
	readStarterPlace,
	saveStarterArea,
	saveStarterPlace,
	type ChosenPlace
} from "$lib/starter/place.svelte";
import { STARTER_ID, resolveHome, starterSession, type HomeTarget } from "$lib/starter/starter";
import { hasPoints } from "$lib/sharing/point-layers";
import { registerWidgetType } from "$lib/widgets/registry";
import { monthCalendarType } from "$lib/widgets/calendars/month";
import { contributionCalendarType } from "$lib/widgets/calendars/contribution";
import { chartType } from "$lib/widgets/chart";
import { currentType } from "$lib/widgets/current";
import { forecastType } from "$lib/widgets/forecast";
import { outsideType } from "$lib/widgets/outside";
import { hpiProfileType } from "$lib/widgets/hpi-profile";
import { hpiRankedType } from "$lib/widgets/hpi-ranked";
import { dataTableType } from "$lib/widgets/table";
import { mapType } from "$lib/widgets/map";
import { loadMonitorTypesResult } from "$lib/widgets/map/start";
import { noteType } from "$lib/widgets/notes";
import { placeholderType } from "$lib/widgets/placeholder";
import { AccountState, type Notify } from "./account.svelte";
import { DashboardIndex } from "./dashboard-index.svelte";
import { DocumentSession } from "./document-session.svelte";
import { markDeleted, spaceFor, spaceLock, tidySpaces, unhideSpace } from "./spaces";
import { createTabChannel, withLocalEcho, type TabChannel } from "./tab-channel";

/** Preference key: the id of the dashboard opened last in this space. */
export const LAST_OPENED_KEY = "lastOpened";

export type CurrentDashboard = { session: DocumentSession | null; isStarter: boolean };

export type AppContext = {
	platform: Platform;
	space: SpaceId;
	tabId: string;
	channel: TabChannel;
	index: DashboardIndex;
	protection: StorageProtection;
	/** Who is signed in, shared with the other tabs. */
	account: AccountState;
	/** The folder holding `app.js` (and `version.json`). */
	staticBase: URL;
	/** Open sessions by id (one per dashboard in this tab); `STARTER_ID` gives the starter. Opening records the last-opened dashboard unless `remember` is false. */
	sessions: {
		get(id: string, opts?: { remember?: boolean }): Promise<DocumentSession | null>;
	};
	current: CurrentDashboard;
	/**
	 * The place the starter shows: the space's preference, read when the app opens and after
	 * "Clear browser data" (Fresno County when unset).
	 */
	starterPlace: ChosenPlace;
	/**
	 * The region the starter's Chart shows when its place is a school or point (a Chart's Where
	 * holds areas only); `null` when none was looked up (`starterAreaFor` then decides).
	 */
	starterArea: ChosenPlace | null;
	/**
	 * The catalog's monitor types, which the starter's Map ticks: `null` until loaded, and when a
	 * load gave none (the catalog failed, or was late). Metadata, not a preference: loaded once per
	 * app and kept through "Clear browser data".
	 */
	starterTypes: readonly string[] | null;
	/**
	 * Starts loading `starterTypes` and resolves to them; never rejects. Asked once per app: a
	 * failed catalog (it threw, or the server had none) is kept as none, with no second wait or
	 * report; only a late one is asked again. Every exit from the starter awaits it, so its copy's
	 * Map has them.
	 */
	starterTypesReady(): Promise<readonly string[]>;
	/**
	 * Discards every starter kept by a types swap (opened, maybe about to be shown) that can no
	 * longer be: not current, its hand-off not started, and not the one the next open gives. Runs
	 * when a dashboard is made current and when the last starter claim is released.
	 */
	releaseStarter(): void;
	/**
	 * Claims the starter for a page that may show it (Home, while mounted): a starter the types
	 * swap replaces before it's shown is kept usable only while a claim is held (with none, it's
	 * discarded at once). Returns the release; releasing the last claim runs `releaseStarter`.
	 */
	claimStarter(): () => void;
	/**
	 * The starter's "Change place": saves `place` as the space's chosen place and shows a fresh
	 * starter there (every widget at once; no copy, no undo). A starter whose first edit already
	 * started its hand-off gives its copy the bar's change instead (an ordinary, undoable edit).
	 */
	changeStarterPlace(place: ChosenPlace): Promise<void>;
	/**
	 * Makes the shown starter this person's own dashboard with no edit (sharing it first makes
	 * the copy), through the same hand-off as its first edit: the copy is stored (validated) and
	 * made current. It doesn't navigate: `Home.svelte`'s hand-off effect, seeing the copy current,
	 * replaces the URL with the copy's and shows the "Saved as your own dashboard" toast.
	 * Resolves to the copy's session; `null` when the starter isn't shown or the copy couldn't be
	 * stored.
	 */
	copyStarter(): Promise<DocumentSession | null>;
	/** This tab's sync worker in an account space (`null`: not syncing). */
	sync: SyncWorker | null;
	/** The sessions this tab has open (the starter's included). */
	openSessions(): DocumentSession[];
	/**
	 * `docId` may hold a point its live link mustn't show (`SyncContext.onPointsHeld`: a held
	 * upload, or a link this device just learned of): swapped here if this tab has it open.
	 */
	pointsHeld(docId: string): void;
	/**
	 * Leaving this space (the app is remounted for another): stores and disposes every open
	 * session, stops the sync worker, and stops following the other tabs.
	 */
	close(): Promise<void>;
	/** Counts `resetAfterClear` calls; the root component goes to `/` when it changes. */
	readonly resetCount: number;
	/** Storage is about to go away: journal every open session's changes and stop saving. */
	suspendAll(): void;
	/**
	 * After this browser's data was cleared: drop every open session without saving, show no
	 * dashboard, and reload the index. The root component then goes to `/` (the starter).
	 */
	resetAfterClear(): Promise<void>;
};

export type AppOptions = {
	/** Defaults to the browser's channel between tabs. */
	channel?: TabChannel;
	tabId?: string;
	/** Defaults to the current page's folder. */
	staticBase?: URL;
	debounceMs?: number;
	now?: () => Date;
	/** How account changes are told to the person. Defaults to toasts. */
	notify?: Notify;
	/**
	 * Gives an account space its sync worker. Defaults to `loadSyncWorker`, loaded only then, so
	 * the anonymous space never loads the sync code; `null` starts none (tests that drive one).
	 */
	loadSync?: ((ctx: Omit<SyncContext, "remote">) => Promise<SyncWorker>) | null;
};

const loadSync = async (ctx: Omit<SyncContext, "remote">): Promise<SyncWorker> => {
	const { loadSyncWorker } = await import("$lib/sync/load");
	return loadSyncWorker(ctx);
};

const toastNotify: Notify = {
	info: (message) => toast(message),
	error: (message) => toast.error(message)
};

class App implements AppContext {
	#current = $state<CurrentDashboard>({ session: null, isStarter: false });
	sync = $state.raw<SyncWorker | null>(null);
	resetCount = $state(0);
	// Raw: places are cloned into documents, and a deep proxy can't be.
	starterPlace = $state.raw<ChosenPlace>(defaultStarterPlace());
	starterArea = $state.raw<ChosenPlace | null>(null);
	starterTypes = $state.raw<readonly string[] | null>(null);
	/** The load of `starterTypes`, started once (again after a late answer). */
	#typesLoad: Promise<readonly string[]> | null = null;
	/** Starters replaced while not shown, kept usable until `releaseStarter`. */
	readonly #kept = new Set<DocumentSession>();
	/** Pages that may show the starter (`claimStarter`). */
	#claims = 0;
	/** Counts starter place changes: a lookup answered after a newer change (or a reset) is stale. */
	#starterChange = 0;
	readonly index: DashboardIndex;
	readonly protection: StorageProtection;
	readonly account: AccountState;
	readonly sessions: AppContext["sessions"];
	readonly staticBase: URL;

	readonly #open = new Map<string, Promise<DocumentSession | null>>();
	/** The sessions in `#open` that have finished opening, for synchronous `suspendAll`. */
	readonly #live = new Map<string, DocumentSession>();
	/** Stops this app's channel listeners (`close`). */
	readonly #stops: Array<() => void> = [];
	/** Releases the space's lock (`close`). */
	readonly #lock = new AbortController();
	#holding: Promise<void> = Promise.resolve();
	#closed = false;

	constructor(
		readonly platform: Platform,
		readonly space: SpaceId,
		readonly tabId: string,
		readonly channel: TabChannel,
		readonly options: AppOptions
	) {
		this.index = new DashboardIndex({ platform, space, channel, tabId, now: options.now });
		this.protection = new StorageProtection(platform, space);
		this.account = new AccountState(
			platform.identity,
			channel,
			tabId,
			options.notify ?? toastNotify
		);
		this.staticBase =
			options.staticBase ?? new URL(".", globalThis.location?.href ?? "http://localhost/");
		this.sessions = { get: (id, opts) => this.#get(id, opts?.remember ?? true) };
	}

	/**
	 * Given to every session: storage moved to a newer format, or was cleared, elsewhere; and
	 * each edit, for a live link's points.
	 */
	readonly #guards = {
		onNeedsReload: () => {
			updateNotice.show("newer-data");
			this.suspendAll();
		},
		onCleared: () => void this.resetAfterClear(),
		onEdit: (session: DocumentSession) => this.#guardPoints(session)
	};

	/**
	 * A dashboard with an exact location, unless the worker knows it has no live link (`held`:
	 * the worker said it may, whatever its states say yet): the live-link rule (loaded only
	 * then) swaps its points if the link mustn't show them.
	 */
	#guardPoints(session: DocumentSession, held = false): void {
		const doc = session.editTarget.doc;
		if (!this.sync || !hasPoints(doc)) return;
		const state = this.sync.states[doc.id];
		if (!held && state && !state.shareToken) return;
		void import("$lib/sharing/live-points")
			.then(({ guardLivePoints }) => guardLivePoints(this, session))
			.catch((error) => report(error, { operation: "live-points" }));
	}

	pointsHeld(docId: string): void {
		const session = this.#live.get(docId);
		if (session) this.#guardPoints(session, true);
	}

	async #get(id: string, remember: boolean): Promise<DocumentSession | null> {
		// Closed: its sessions are gone, and a new one would never be stored or disposed.
		if (this.#closed) return null;
		if (id === STARTER_ID) {
			if (!this.#open.has(id)) this.#open.set(id, Promise.resolve(this.#starter()));
			return this.#open.get(id)!;
		}
		let opening = this.#open.get(id);
		if (!opening) {
			const { channel, debounceMs, now } = this.options;
			opening = DocumentSession.open(this.platform, this.space, id, this.tabId, {
				channel,
				debounceMs,
				now,
				...this.#guards
			});
			const own = opening;
			void own.then(
				(session) => {
					if (!session || this.#open.get(id) !== own) return;
					this.#live.set(id, session);
					// Opened holding a point its live link mustn't show (uploaded or not).
					this.#guardPoints(session);
				},
				// Told to the caller, who awaits `opening`.
				() => {}
			);
			this.#open.set(id, opening);
		}
		const session = await opening;
		if (!session) {
			// Not stored (yet): a later creation must be able to open it.
			if (this.#open.get(id) === opening) this.#open.delete(id);
			return null;
		}
		if (remember) await this.platform.preferences.set(this.space, LAST_OPENED_KEY, id);
		return session;
	}

	openSessions(): DocumentSession[] {
		return [...this.#live.values()];
	}

	/** Follows the other tabs: a clear elsewhere, and this tab's first change. */
	listen(): void {
		const { channel, tabId } = this;
		this.#stops.push(
			// Another tab cleared this browser's data: drop everything this tab has open.
			channel.subscribe((msg) => {
				if (msg.type === "cleared" && msg.tabId !== tabId) void this.resetAfterClear();
			})
		);
		// The first create or edit in this tab (its own message comes back through the echo).
		const stop = channel.subscribe((msg) => {
			if (msg.type !== "committed" || msg.tabId !== tabId) return;
			stop();
			void this.protection.requestAuto();
		});
		this.#stops.push(stop);
	}

	/**
	 * Holds the space's lock (shared with this space's other tabs) while open, so another tab's
	 * `tidySpaces` leaves the space alone. Resolves once granted: a tidy removing the space
	 * meanwhile finishes first, so nothing stored after this is removed with it.
	 */
	holdSpace(): Promise<void> {
		let grant = () => {};
		const granted = new Promise<void>((resolve) => (grant = resolve));
		this.#holding = this.platform.locks
			.hold(spaceLock(this.space), this.#lock.signal, () => grant(), { shared: true })
			.catch((error) => report(error, { operation: "space-lock" }))
			// Never granted (it failed): the app still opens.
			.finally(() => grant());
		return granted;
	}

	/** Loads and starts the account space's sync worker; a failed load leaves it local-only. */
	async startSync(load: NonNullable<AppOptions["loadSync"]>): Promise<void> {
		if (this.space === "anonymous") return;
		const now = this.options.now ?? (() => new Date());
		try {
			const worker = await load({
				platform: this.platform,
				space: this.space,
				accountId: this.space.slice("account:".length),
				channel: this.channel,
				tabId: this.tabId,
				buildId: BUILD_ID,
				now,
				onBlocked: () => updateNotice.show("build-blocked"),
				onPointsHeld: (docId) => this.pointsHeld(docId)
			});
			if (this.#closed) return;
			this.sync = worker;
			worker.start();
		} catch (error) {
			// Its dashboards still open and save here; they upload after a reload.
			report(error, { operation: "sync-load" });
		}
	}

	async close(): Promise<void> {
		this.#closed = true;
		for (const stop of this.#stops.splice(0)) stop();
		this.account.dispose();
		this.index.dispose();
		// Requests for the space being left stop here; its queue waits in storage.
		this.sync?.stop();
		// One that failed to open (told to its caller) mustn't keep the others from being stored.
		const opened = (await Promise.allSettled(this.#open.values()))
			.map((result) => (result.status === "fulfilled" ? result.value : null))
			.filter((session) => session !== null);
		const sessions = [...new Set([...this.#live.values(), ...opened, ...this.#kept])];
		this.#kept.clear();
		this.#open.clear();
		this.#live.clear();
		this.current = { session: null, isStarter: false };
		try {
			await Promise.all(
				sessions.map(async (session) => {
					try {
						await session.flush();
					} finally {
						session.dispose();
					}
				})
			);
		} finally {
			// After the last edits are stored: the next space's tidy may then remove this one.
			this.#lock.abort();
			await this.#holding;
		}
	}

	suspendAll(): void {
		for (const session of this.#live.values()) session.suspend();
		// Still opening: suspended as soon as they're open.
		for (const opening of this.#open.values())
			void opening.then(
				(session) => session?.suspend(),
				() => {}
			);
	}

	async resetAfterClear(): Promise<void> {
		for (const session of [...this.#live.values(), ...this.#kept]) session.discard();
		this.#kept.clear();
		for (const opening of this.#open.values())
			void opening.then(
				(session) => session?.discard(),
				() => {}
			);
		this.#live.clear();
		this.#open.clear();
		this.current = { session: null, isStarter: false };
		// Cleared with the rest, so unset. Set before anything awaits: a starter built from here on
		// has this place and this reset's count.
		this.starterPlace = defaultStarterPlace();
		this.starterArea = null;
		this.#starterChange++;
		this.resetCount++;
		await this.index.refresh();
	}

	/** Whether the starter's first edit started (or finished) its hand-off to a copy. */
	#handedOff(): boolean {
		const starter = this.#live.get(STARTER_ID) ?? null;
		return starter ? starter.edited : !this.current.isStarter && !!this.current.session;
	}

	/**
	 * The starter's area for `place` (a school or point): its region, looked up as the Chart reads
	 * it, saved for later visits. A failed lookup keeps the area it had (the Chart keeps its place).
	 * Resolves `false` when a newer change superseded it (`#superseded`): nothing was written.
	 */
	async #lookUpStarterArea(place: ChosenPlace): Promise<boolean> {
		const change = ++this.#starterChange;
		const shown = this.starterPlace;
		if (place.kind === "region") {
			// An area is its own: kept, so a later school whose lookup fails keeps the Chart here.
			this.starterArea = place;
			await saveStarterArea(this.platform, this.space, place).catch((error: unknown) =>
				report(error, { operation: "starter-area" })
			);
			// A newer change started while it saved: that one wins.
			return !this.#superseded(change, shown);
		}
		if (place.kind !== "location" && place.kind !== "point") return true;
		try {
			const { starterAreaOf } = await import("$lib/starter/area");
			const area = await starterAreaOf(place);
			if (this.#superseded(change, shown)) return false;
			// Handed off meanwhile: the copy's bar changes instead, and the starter keeps its area.
			if (!area || this.#handedOff()) return true;
			this.starterArea = area;
			await saveStarterArea(this.platform, this.space, area);
		} catch (error) {
			if (this.#superseded(change, shown)) return false;
			report(error, { operation: "starter-area" });
		}
		return true;
	}

	/**
	 * Whether a lookup that started at `change`, with `shown` the starter's place, answered too
	 * late: a newer place change or a reset started since, or the starter's place changed.
	 */
	#superseded(change: number, shown: ChosenPlace): boolean {
		return change !== this.#starterChange || !sameRef(shown, this.starterPlace);
	}

	async changeStarterPlace(place: ChosenPlace): Promise<void> {
		// The place it shows already: nothing to change (unless a copy shows another).
		if (!this.#handedOff() && sameRef(place, this.starterPlace)) return;
		// A school or point: the Chart's region first, so the fresh starter is built with it. A
		// newer change made while it was looked up wins: this one changes nothing.
		if (!this.#handedOff() && !(await this.#lookUpStarterArea(place))) return;
		const starter = this.#live.get(STARTER_ID) ?? null;
		// The starter's first edit started (or finished: it's gone from here) its hand-off: the
		// copy is what's shown, and its bar changes.
		const handedOff = this.#handedOff();
		if (handedOff) {
			// A hand-off that failed keeps its edits queued on the starter: nothing to change then.
			const copy = starter ? await starter.handoff : this.current.session;
			const target = copy?.editTarget;
			if (!target || target.readOnly) return;
			const change = barChange(target.doc, place, { others: false });
			if (change) target.apply(change);
			return;
		}
		// The place it shows already: nothing to change.
		if (sameRef(place, this.starterPlace)) return;
		// Replaced before anything awaits, so an edit can't reach the old starter meanwhile.
		this.starterPlace = place;
		if (starter) {
			this.#replaceStarter(starter);
		} else {
			this.#open.delete(STARTER_ID);
		}
		try {
			await saveStarterPlace(this.platform, this.space, place);
		} catch (error) {
			// Shown for now; the next visit shows the place saved before.
			report(error, { operation: "starter-place" });
		}
	}

	/**
	 * Shows a fresh starter in place of `starter` (unedited): every widget at once, no copy, no
	 * undo. Its widget ids are the same, so fullscreen and open dialogs keep their target.
	 * `keep`: `starter` isn't shown but may be about to be (opened, not yet made current), so it
	 * stays usable: its first edit still makes a copy, and the next open gets the fresh one.
	 */
	#replaceStarter(starter: DocumentSession, keep = false): void {
		if (keep) this.#kept.add(starter);
		else starter.discard();
		this.#live.delete(STARTER_ID);
		const fresh = this.#starter();
		this.#open.set(STARTER_ID, Promise.resolve(fresh));
		if (this.current.isStarter) this.current = { session: fresh, isStarter: true };
	}

	get current(): CurrentDashboard {
		return this.#current;
	}

	/** A kept starter can't be shown once another dashboard, or its replacement, is current. */
	set current(value: CurrentDashboard) {
		this.#current = value;
		if (value.session) this.releaseStarter();
	}

	claimStarter(): () => void {
		this.#claims++;
		let released = false;
		return () => {
			if (released) return;
			released = true;
			this.#claims--;
			if (this.#claims === 0) this.releaseStarter();
		};
	}

	releaseStarter(): void {
		if (this.#kept.size === 0) return;
		// Called from effects (setting `current`): reading `current` here mustn't track it.
		const shown = untrack(() => this.#current.session);
		const next = this.#live.get(STARTER_ID);
		for (const starter of this.#kept) {
			if (starter === shown || starter === next || starter.edited) continue;
			this.#kept.delete(starter);
			starter.discard();
		}
	}

	starterTypesReady(): Promise<readonly string[]> {
		if (this.#typesLoad) return this.#typesLoad;
		const load: Promise<readonly string[]> = loadMonitorTypesResult()
			// It never rejects; were it to, the starter's first edit would wait forever.
			.catch(() => ({ types: [] as string[], failed: true }))
			.then(({ types, failed }) => {
				// None. A failed catalog is kept as none for the page's life (decision 17: no second
				// wait, no second report). A late one isn't, so the next ask tries again.
				if (types.length === 0) {
					if (!failed && this.#typesLoad === load) this.#typesLoad = null;
					return types;
				}
				try {
					this.#typesArrived(types);
				} catch (error) {
					report(error, { operation: "starter-types" });
				}
				return types;
			});
		this.#typesLoad = load;
		return load;
	}

	/**
	 * The catalog's monitor types arrived: kept, and the shown starter (built before, so without
	 * them) is replaced by one with them, unless its first edit started its hand-off (the copy
	 * gets them then) or the app is closed.
	 */
	#typesArrived(types: readonly string[]): void {
		this.starterTypes = types;
		if (this.#closed) return;
		const starter = this.#live.get(STARTER_ID);
		if (!starter || this.#handedOff()) return;
		// Not shown: kept only while a page that may show it holds a claim (Home, between opening
		// it and making it current); with none, nothing can show it.
		this.#replaceStarter(starter, this.current.session !== starter && this.#claims > 0);
	}

	async copyStarter(): Promise<DocumentSession | null> {
		const { session, isStarter } = this.current;
		if (!session || !isStarter) return null;
		const copy = await session.handOff();
		// Not kept (the data was cleared meanwhile): nothing to share.
		return copy && this.#live.get(copy.doc.id) === copy ? copy : null;
	}

	#starter(): DocumentSession {
		const { debounceMs, now } = this.options;
		const resets = this.resetCount;
		// Shown at once; replaced by one with the types when they arrive (`#typesArrived`).
		if (this.starterTypes === null) void this.starterTypesReady();
		const starter = starterSession({
			platform: this.platform,
			space: this.space,
			tabId: this.tabId,
			channel: this.channel,
			debounceMs,
			now,
			place: this.starterPlace,
			area: this.starterArea,
			types: this.starterTypes ?? [],
			typesReady: () => this.starterTypesReady(),
			...this.#guards,
			onCopied: (copy) => {
				// A hand-off that finished after the data was cleared mustn't come back.
				if (this.resetCount !== resets) return copy.discard();
				const id = copy.doc.id;
				this.#kept.delete(starter);
				const next = this.#live.get(STARTER_ID);
				// The copy takes the starter's place only where the starter is still shown (it, or the
				// fresh one a types swap put in its place). A person who moved on during the types wait
				// (another dashboard, the list, Get data, a shared page) stays there: the copy is stored
				// and listed, and opens from its link. A fresh one the person edited meanwhile has its
				// own hand-off: it isn't taken over, and keeps its place as the starter.
				const { session: shown, isStarter } = this.current;
				const ownStarter = !!next && next !== starter && next.edited;
				const takesOver =
					shown === starter || (isStarter && !!next && shown === next && !next.edited);
				if (!ownStarter) {
					this.#open.delete(STARTER_ID);
					this.#live.delete(STARTER_ID);
				}
				this.#open.set(id, Promise.resolve(copy));
				this.#live.set(id, copy);
				if (takesOver) {
					this.current = { session: copy, isStarter: false };
					void this.platform.preferences.set(this.space, LAST_OPENED_KEY, id);
				}
				// The next visit to the starter gets a fresh one. One built when this one was kept
				// (a types swap) goes too, shown or not: the copy replaced it, and its listeners
				// mustn't stay.
				if (next && next !== starter && !next.edited) next.discard();
				void this.index.refresh();
			}
		});
		this.#live.set(STARTER_ID, starter);
		return starter;
	}
}

/** A storage error in housekeeping mustn't keep the app from opening. */
async function housekeeping(task: () => Promise<void>): Promise<void> {
	try {
		await task();
	} catch {
		// Tried again the next time the app opens.
	}
}

/**
 * Set up the app for this tab: the space (whoever is signed in), the widget types, the tab
 * channel, who is signed in, the index, and in an account space its sync worker.
 */
export async function initApp(platform: Platform, options: AppOptions = {}): Promise<AppContext> {
	registerWidgetType(placeholderType);
	registerWidgetType(chartType);
	registerWidgetType(monthCalendarType);
	registerWidgetType(contributionCalendarType);
	registerWidgetType(currentType);
	registerWidgetType(forecastType);
	registerWidgetType(outsideType);
	registerWidgetType(hpiProfileType);
	registerWidgetType(hpiRankedType);
	registerWidgetType(dataTableType);
	registerWidgetType(mapType);
	registerWidgetType(noteType);
	// The space is whoever is signed in, known once the identity has started.
	platform.identity.start();
	const space = await platform.identity.currentSpace();
	const tabId = options.tabId ?? crypto.randomUUID();
	const channel = withLocalEcho(options.channel ?? createTabChannel());
	const app = new App(platform, space, tabId, channel, { ...options, channel });
	// A timestamp, not reactive state.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const now = options.now?.() ?? new Date();
	// Before anything is stored in the space.
	await app.holdSpace();
	// Its person is back: the space is in use again.
	if (space !== "anonymous") await housekeeping(() => unhideSpace(platform, space));
	// The page says an account was just deleted in this browser: its space goes now.
	const deleted = platform.identity.deletedAccount();
	if (deleted !== null && `account:${deleted}` !== space) {
		const gone = `account:${deleted}` as const;
		await housekeeping(async () => {
			if ((await platform.spaces.list()).includes(gone)) await markDeleted(platform, gone, now);
		});
	}
	// Only an identity known to be this space's may hide other spaces as signed out.
	const identity = platform.identity.current();
	const identityKnown = identity.state !== "unknown" && spaceFor(identity) === space;
	await housekeeping(() => tidySpaces(platform, space, now, { identityKnown }));
	await housekeeping(() => purgeExpired(platform, space, now));
	// Before the first starter session is built.
	app.starterPlace = await readStarterPlace(platform, space);
	app.starterArea = await readStarterArea(platform, space);
	await app.index.refresh();
	await app.protection.refresh();
	app.listen();
	if (options.loadSync !== null) await app.startSync(options.loadSync ?? loadSync);
	return app;
}

/** Where `/workspace/` goes for this app. */
export async function homeTarget(app: AppContext): Promise<HomeTarget> {
	const lastOpened = await app.platform.preferences.get<string>(app.space, LAST_OPENED_KEY);
	return resolveHome(app.index.items, lastOpened);
}

/**
 * The current dashboard's display name: its own name as edited (before it's saved), else its
 * generated name. `null` when no dashboard is open.
 */
export function currentDashboardName(app: AppContext): string | null {
	const { session, isStarter } = app.current;
	if (!session) return null;
	if (isStarter) return m.dashboard_starter();
	// A read-only "invalid" document is the raw stored value, so check the name's type.
	const own = typeof session.doc.name === "string" ? session.doc.name : null;
	if (own !== null) return own;
	const id = session.doc.id;
	// The list holds the stored name, which trails a cleared name until the autosave (a restore
	// of an unnamed version): number this dashboard as unnamed now.
	const listed = app.index.items.find((d) => d.id === id);
	if (listed && listed.name !== null) {
		const items = [...app.index.items, ...app.index.deleted].map((d) =>
			d.id === id ? { ...d, name: null } : d
		);
		return displayNames(items, STARTER_ID).get(id) ?? m.dashboard_untitled();
	}
	return app.index.names.get(id) ?? m.dashboard_untitled();
}

/** The context key, for `mount(App, { context: new Map([[APP_CONTEXT_KEY, app]]) })`. */
export const APP_CONTEXT_KEY = Symbol("app");

/** Or call from the root component with `initApp`'s result. */
export function provideApp(app: AppContext): void {
	setContext(APP_CONTEXT_KEY, app);
}

export function useApp(): AppContext {
	const app = getContext<AppContext | undefined>(APP_CONTEXT_KEY);
	if (!app) throw new Error("useApp() called outside the app (provideApp was not called)");
	return app;
}
