import { untrack } from "svelte";
import type {
	DataSource,
	FireFeatureProperties,
	MonitorFeatureProperties,
	SchoolsSource
} from "@sjvair/map-sdk/data";
import type { Bounds } from "@sjvair/map-sdk";
import type { RegionSummaryBulkType } from "@sjvair/sdk";
import type { NowClient, NowSource } from "$lib/data/now/client";
import { NowQuery } from "$lib/data/now/now-query.svelte";
import { noticeFiltersSkipped } from "$lib/data/adapters/pesticides";
import type { Layer, PesticideFilters } from "$lib/data/schema";
import type { UnavailableReason } from "$lib/data/types";
import { atKey, atOfKey, type SnapshotAt } from "$lib/data/snapshot";
import type { WidgetInstance } from "$lib/documents/schema";
import { hasHPI, hasNotices, hasSmokeAndFire, locationsLayer } from "$lib/get-data/map";
import { hasWhere, widgetWhere } from "$lib/widgets/shared/input";
import { mapMessages } from "../host/messages";
import { PESTICIDE_NOTICES, PESTICIDE_USE } from "../options";
import type { MonitorFilters } from "../toolbar/values";
import { AHEAD, DayLayer } from "./day-layer.svelte";
import { filtersKey } from "./filters-key";
import { fillEntry, fillPolls, fillSourceOf, type FillData, type FillSource } from "./fill";
import { HPI_NONE, HPIBlock } from "./hpi-block.svelte";
import { hmsEntry, hmsPolls, hmsSourceOf, type HmsData } from "./hms";
import { locationsEntry, locationsSourceOf, type LocationsData } from "./locations";
import { MonitorsBlock } from "./monitors-block.svelte";
import {
	NO_NOTICES,
	noticeFilterNames,
	noticesEntry,
	noticesPolls,
	noticesSourceOf,
	type NoticeFeatureProperties,
	type NoticesData
} from "./notices";
import type { DayRating } from "./monitors";
import type { UseQuery } from "./use";
import { UseBlock } from "./use-block.svelte";

/** Numbers the locations' stand-in sources after a failed lookup, unique across Maps. */
let lookupFailures = 0;

/** What the data blocks read from the widget, each time they run. */
export type MapDataInput = {
	widget: WidgetInstance;
	layer: Layer | undefined;
	/** The pollutant drawn now. */
	entryType: string | undefined;
	/** Whether the tile loads its data: a map is (or will be) drawn. */
	loads: boolean;
	/** What the drawn monitors are filtered by (the toolbar's); null filters nothing. */
	filters: MonitorFilters | null;
	/** Now, or the day showing. */
	at: SnapshotAt;
	/** The days fetched ahead of a step (the neighbouring day stops); none on now. */
	ahead: readonly string[];
	/** Today's Pacific date key: Now's smoke and fill are remade when it turns over. */
	today: string;
	/** The region type filled (one the metadata lists); null for no fill. */
	fill: RegionSummaryBulkType | null;
	/** What pesticide use draws (figure, period, filters); null until the figure is known. */
	useQuery: UseQuery | null;
	/** The map's view; null before the map has one. */
	bounds: Bounds | null;
	zoom: number;
	/** The zoom from which use is drawn by section (with any refused zoom added). */
	sectionZoom: number;
	/** The township refKey the use lens is centred on, or null. */
	lensCenter: string | null;
	/** The HPI field shaded, or `"none"` (`hpiFieldOf`). */
	hpiField: string;
	/** Whether the least healthy 25% of tracts are outlined. */
	hpiOutline: boolean;
	/** Whether the HPI is shown (a Layers row can hide it). */
	hpiShown: boolean;
	/** Whether the catalog lists the HPI: unlisted, it never loads (nothing could be drawn). */
	hpiListed: boolean;
	/** The shaded field's units (the catalog's), for a number field's value text. */
	hpiUnits?: string;
};

/**
 * The map widget's loaded data: the monitors (the pollutant showing's readings, or the day
 * showing's figures, limited by the places), the region fill (the day's figures, or today's so
 * far on now; over the whole map), smoke and fire (now's or the day's) and the spray notices
 * (active now, or on the day showing; narrowed by the pesticide filters), and the schools and
 * child care sites in the Where (every type; not tied to the day, never polled). Its effects
 * run in their own root; `destroy()` ends them and the queries. Give the input as an object of
 * getters, so each field is read on its own (the filters follow the loaded monitors: reading them
 * with the places would be a cycle).
 *
 * On a day the monitors list (names, positions; the same on every day, so not polled) is joined
 * to the day's figures (polled hourly only while they aren't all final), and the neighbouring
 * days are fetched ahead.
 */
export class MapData {
	readonly #monitors: MonitorsBlock;
	readonly #hms: DayLayer<HmsData>;
	readonly #fill: DayLayer<FillData>;
	readonly #notices: DayLayer<NoticesData>;
	/** The schools and child care sites: one query, never polled (sites have no time). */
	readonly #locations: NowQuery<LocationsData>;
	/** Pesticide use: the townships, the sections in view and the lens's block. */
	readonly useBlock: UseBlock;
	/** The Healthy Places Index: the tracts shaded, and the least healthy outlined. */
	readonly hpiBlock: HPIBlock;

	#getInput: () => MapDataInput;
	#stopEffects: () => void;

	/** The pollutant the fill query loads (its scale). */
	#fillFor = $state<string | undefined>();
	/** Why the notices can't load (a saved filter gone), if they can't. */
	#noticesUnavailable = $state<UnavailableReason | undefined>();
	/** Counts the notices' updates, so a late answer for an older one is ignored. */
	#noticesRun = 0;
	/** The filter params the notice endpoints take (the server's meta); null until loaded. */
	#noticeFilters = $state.raw<readonly string[] | null>(null);
	/** A load of the notice filter names is in flight (not reactive: only a guard). */
	#noticeFiltersLoading = false;
	/** Why the locations can't load (a Where with no region on the server), if they can't. */
	#locationsUnavailable = $state<UnavailableReason | undefined>();
	/** Counts the locations' updates, so a late lookup for an older one is ignored. */
	#locationsRun = 0;
	/** Aborts the locations' lookup in flight. */
	#locationsLookup: AbortController | null = null;
	/** The locations' query holds a failed lookup's stand-in: Retry looks up again. */
	#locationsStandIn = false;

	/** Narrow deriveds, so an effect re-runs only when the one value it needs changes. */
	readonly #entryType = $derived.by(() => this.#getInput().entryType);
	readonly #loads = $derived.by(() => this.#getInput().loads);
	/** `"now"`, the day showing's date key, or the month or year showing's (`atKey`). */
	readonly #day = $derived.by(() => atKey(this.#getInput().at));
	readonly #aheadKey = $derived.by(() => this.#getInput().ahead.join(","));
	readonly #today = $derived.by(() => this.#getInput().today);
	readonly #regionType = $derived.by(() => this.#getInput().fill);
	/** The notices' saved filters, as a key (the notices are refetched when it changes). */
	readonly #noticesFiltersKey = $derived.by(() =>
		filtersKey(
			this.#getInput().widget.data.layers.find((l) => l.dataset === PESTICIDE_NOTICES)?.filters ??
				{}
		)
	);

	/** The Where, as a key: the locations are looked up again only when it changes. */
	readonly #whereKey = $derived.by(() => JSON.stringify(widgetWhere(this.#getInput().widget.data)));

	/**
	 * Whether the tile loads the schools and child care sites: it has the layer with a type ticked
	 * (missing or empty ticks are nothing ticked).
	 */
	readonly locations = $derived.by(
		() => !!locationsLayer(this.#getInput().widget.data)?.locationTypes?.length
	);
	readonly locationsFailed = $derived(this.locationsState.status === "error");

	/** Whether the tile has the pesticide use layer. */
	readonly use = $derived.by(() =>
		this.#getInput().widget.data.layers.some((l) => l.dataset === PESTICIDE_USE)
	);

	/** Whether the tile has the HPI layer. */
	readonly hpi = $derived.by(() => hasHPI(this.#getInput().widget.data));
	/**
	 * Whether the HPI draws anything: the tile has it, the catalog lists it, it's shown, it shades a
	 * field or outlines the least healthy tracts, and there's a Where (it draws only the Where's
	 * tracts; with none it loads nothing and the Map's note asks for a place).
	 */
	readonly hpiDrawn = $derived.by(() => {
		const input = this.#getInput();
		return (
			this.hpi &&
			hasWhere(input.widget.data) &&
			input.hpiListed &&
			input.hpiShown &&
			(input.hpiField !== HPI_NONE || input.hpiOutline)
		);
	});

	/** Whether the tile has the spray notices layer. */
	readonly notices = $derived.by(() => hasNotices(this.#getInput().widget.data));
	/** The notices as map-sdk data; before they load, with no features. */
	readonly noticesDrawn: DataSource<NoticeFeatureProperties> = $derived(
		noticesEntry.toDataSources(this.noticesState.data ?? NO_NOTICES, {
			messages: mapMessages,
			entryType: this.#entryType ?? ""
		}).notices
	);
	readonly noticesFailed = $derived(this.noticesState.status === "error");
	/**
	 * The saved pesticide filters that are set but don't apply to notices (the server's meta
	 * doesn't list them), so they can be named; empty when none or the meta isn't loaded.
	 */
	readonly noticesSkipped: (keyof PesticideFilters)[] = $derived.by(() => {
		const names = this.#noticeFilters;
		const filters = JSON.parse(this.#noticesFiltersKey) as PesticideFilters;
		return this.notices && names ? noticeFiltersSkipped(filters, names) : [];
	});

	/** Whether smoke and fire are on. */
	readonly smokeAndFire = $derived.by(() => hasSmokeAndFire(this.#getInput().widget.data));
	/** Smoke and fire as map-sdk data; before they load, with no features but the scales. */
	readonly hmsDrawn = $derived(
		hmsEntry.toDataSources(this.hmsState.data ?? { smoke: [], fires: [] }, {
			messages: mapMessages,
			entryType: this.#entryType ?? ""
		})
	);
	readonly hmsFailed = $derived(this.hmsState.status === "error");
	/** The fill failed to load. */
	readonly fillFailed = $derived(this.fillState.status === "error");

	readonly monitorsSource: DataSource<MonitorFeatureProperties>;
	readonly smokeSource: DataSource<FireFeatureProperties>;
	readonly fireSource: DataSource<FireFeatureProperties>;
	readonly hotspotsSource: DataSource<FireFeatureProperties>;
	/** The fill's source for the regions plugin; no features until it loads. */
	readonly fillSource: DataSource;
	/** The notices' source, one feature per section; no features until they load. */
	readonly noticesSource: DataSource<NoticeFeatureProperties>;
	/** The schools and child care sites, every type, for each group's plugin to filter. */
	readonly locationsSource: SchoolsSource;

	constructor(getInput: () => MapDataInput, deps: { now: NowClient; rating: DayRating }) {
		this.#getInput = getInput;
		this.#monitors = new MonitorsBlock(getInput, deps);
		this.#hms = new DayLayer<HmsData>(deps.now, {
			sourceFor: async (at) => {
				const input = untrack(() => ({
					data: $state.snapshot(this.#getInput().widget.data),
					entryType: this.#entryType ?? ""
				}));
				const source = await hmsEntry.source({ ...input, at });
				return source && "fetch" in source ? source : null;
			},
			// Now: hourly. A day: hourly while its monitors' figures aren't all final.
			polls: (at) => hmsPolls(at, this.#monitors.dayPolls)
		});
		this.#fill = new DayLayer<FillData>(deps.now, {
			// With no pollutant, the region type's outlines alone (no figures fetched).
			sourceFor: (at) => {
				const entryType = this.#entryType;
				const regionType = this.#regionType;
				if (!regionType) return null;
				return entryType
					? fillEntry.source({ regionType, entryType, at })
					: fillEntry.outlines({ regionType });
			},
			// Every source the fill holds is one `fillEntry` made.
			polls: (_at, value, source) => fillPolls(source as FillSource | null, value)
		});
		this.#notices = new DayLayer<NoticesData>(deps.now, {
			sourceFor: async (at) => {
				const run = this.#noticesRun;
				const data = untrack(() => $state.snapshot(this.#getInput().widget.data));
				const source = await noticesEntry.source({ data, entryType: "", at });
				// Gone filters are gone on every day: any answer for the current update tells.
				if (run === this.#noticesRun) {
					this.#noticesUnavailable =
						source && "unavailable" in source ? source.unavailable : undefined;
				}
				return source && "fetch" in source ? source : null;
			},
			// Now: hourly. A day: hourly until the server stops rewriting it.
			polls: (at) => noticesPolls(at)
		});

		this.#locations = new NowQuery<LocationsData>(deps.now);
		this.#locations.setPolling(false);

		const useOn = () => this.#loads && this.use;
		this.useBlock = new UseBlock(() => ({
			get on() {
				return useOn();
			},
			get query() {
				return getInput().useQuery;
			},
			get bounds() {
				return getInput().bounds;
			},
			get zoom() {
				return getInput().zoom;
			},
			get sectionZoom() {
				return getInput().sectionZoom;
			},
			get lensCenter() {
				return getInput().lensCenter;
			}
		}));

		const hpiOn = () => this.#loads && this.hpiDrawn;
		const whereKey = () => this.#whereKey;
		this.hpiBlock = new HPIBlock(() => ({
			get on() {
				return hpiOn();
			},
			get field() {
				return getInput().hpiField;
			},
			get outline() {
				return getInput().hpiOutline;
			},
			get units() {
				return getInput().hpiUnits;
			},
			// Only the Where's tracts are drawn, looked up again when the Where changes.
			get where() {
				return getInput().widget.data;
			},
			get whereKey() {
				return whereKey();
			}
		}));

		this.monitorsSource = this.#monitors.monitorsSource;
		this.smokeSource = hmsSourceOf(this, "smoke");
		this.fireSource = hmsSourceOf(this, "fireGroups");
		this.hotspotsSource = hmsSourceOf(this, "fireHotspots");
		this.fillSource = fillSourceOf(this);
		this.noticesSource = noticesSourceOf(this);
		this.locationsSource = locationsSourceOf(this);

		this.#stopEffects = $effect.root(() => {
			$effect(() => {
				// Now's source is keyed by today's date: remade at Pacific midnight.
				this.#hms.update({
					on: this.#loads && this.smokeAndFire,
					at: this.#at(),
					ahead: this.#ahead(),
					today: this.#today
				});
			});
			$effect(() => {
				const type = this.#entryType;
				const on = this.#loads && !!this.#regionType;
				this.#fillFor = on ? type : undefined;
				this.#fill.update({ on, at: this.#at(), ahead: this.#ahead(), today: this.#today });
			});
			$effect(() => {
				const on = this.#loads && this.notices;
				// Only a trigger: the source reads the filters from the widget.
				void this.#noticesFiltersKey;
				this.#noticesRun++;
				if (!on) this.#noticesUnavailable = undefined;
				this.#notices.update({ on, at: this.#at(), ahead: this.#ahead(), today: this.#today });
			});
			$effect(() => {
				// The Where and the layer's presence only: ticking other types never refetches.
				const on = this.#loads && this.locations;
				void this.#whereKey;
				untrack(() => this.#updateLocations(on));
			});
			$effect(() => {
				// Tried again each time the notices' state changes: the fetch loads the meta too, so a
				// failed load here can't leave notices drawn without naming the filters they skip.
				void this.noticesState.status;
				if (!(this.#loads && this.notices)) return;
				if (this.#noticeFiltersLoading || untrack(() => this.#noticeFilters)) return;
				this.#loadNoticeFilters();
			});
		});
	}

	/** The monitors' members, as the block holds them. */
	get monitorsQuery(): MonitorsBlock["monitorsQuery"] {
		return this.#monitors.monitorsQuery;
	}
	get dayQuery(): MonitorsBlock["dayQuery"] {
		return this.#monitors.dayQuery;
	}
	/** A day shows (not now). */
	get onDay(): boolean {
		return this.#monitors.onDay;
	}
	get monitorsCurrent(): boolean {
		return this.#monitors.monitorsCurrent;
	}
	get listState(): MonitorsBlock["listState"] {
		return this.#monitors.listState;
	}
	get dayState(): MonitorsBlock["dayState"] {
		return this.#monitors.dayState;
	}
	get monitorsState(): MonitorsBlock["monitorsState"] {
		return this.#monitors.monitorsState;
	}
	get monitorsData(): MonitorsBlock["monitorsData"] {
		return this.#monitors.monitorsData;
	}
	get monitorsDrawn(): MonitorsBlock["monitorsDrawn"] {
		return this.#monitors.monitorsDrawn;
	}
	get monitorsLoaded(): MonitorsBlock["monitorsLoaded"] {
		return this.#monitors.monitorsLoaded;
	}
	get placesLoaded(): MonitorsBlock["placesLoaded"] {
		return this.#monitors.placesLoaded;
	}
	get inPlaces(): MonitorsBlock["inPlaces"] {
		return this.#monitors.inPlaces;
	}
	get dayDrawn(): MonitorsBlock["dayDrawn"] {
		return this.#monitors.dayDrawn;
	}
	get dayUnrated(): boolean {
		return this.#monitors.dayUnrated;
	}
	get dayNotFinal(): boolean {
		return this.#monitors.dayNotFinal;
	}
	get dayNoFigures(): boolean {
		return this.#monitors.dayNoFigures;
	}
	get exempt(): MonitorsBlock["exempt"] {
		return this.#monitors.exempt;
	}
	get monitorsShown(): MonitorsBlock["monitorsShown"] {
		return this.#monitors.monitorsShown;
	}
	get monitorsLoading(): boolean {
		return this.#monitors.monitorsLoading;
	}
	get monitorsRefreshFailed(): boolean {
		return this.#monitors.monitorsRefreshFailed;
	}
	get unlisted(): boolean {
		return this.#monitors.unlisted;
	}
	/** Why the places can't be scoped to monitors, if they can't. */
	get monitorsUnavailable(): MonitorsBlock["monitorsUnavailable"] {
		return this.#monitors.monitorsUnavailable;
	}

	get hmsQuery(): DayLayer<HmsData>["query"] {
		return this.#hms.query;
	}
	get hmsState(): DayLayer<HmsData>["state"] {
		return this.#hms.state;
	}
	get fillQuery(): DayLayer<FillData>["query"] {
		return this.#fill.query;
	}
	get fillState(): DayLayer<FillData>["state"] {
		return this.#fill.state;
	}
	/** The pollutant the fill loads (its scale); undefined with no fill. */
	get fillFor(): string | undefined {
		return this.#fillFor;
	}
	get noticesQuery(): DayLayer<NoticesData>["query"] {
		return this.#notices.query;
	}
	get noticesState(): DayLayer<NoticesData>["state"] {
		return this.#notices.state;
	}
	/** Why the notices can't load (a saved filter the server no longer has), if they can't. */
	get noticesUnavailable(): UnavailableReason | undefined {
		return this.#noticesUnavailable;
	}

	get locationsQuery(): NowQuery<LocationsData> {
		return this.#locations;
	}
	get locationsState(): NowQuery<LocationsData>["state"] {
		return this.#locations.state;
	}
	/** Why the locations can't load (a Where with no region on the server), if they can't. */
	get locationsUnavailable(): UnavailableReason | undefined {
		return this.#locationsUnavailable;
	}

	/** Why pesticide use can't load (a saved filter the server no longer has), if it can't. */
	get useUnavailable(): UnavailableReason | undefined {
		return this.useBlock.townshipsState === "filter-gone" ? "filter-gone" : undefined;
	}

	/** Polls the live data (and a day's figures not final yet) only while the map is worth drawing. */
	setPolling(on: boolean): void {
		this.#monitors.setPolling(on);
		this.#hms.setPolling(on);
		this.#fill.setPolling(on);
		this.#notices.setPolling(on);
	}

	/** Fetches again what failed: the list, the day's figures, or both. */
	retryMonitors(): void {
		this.#monitors.retry();
	}

	retryHms(): void {
		this.#hms.retry();
	}

	retryFill(): void {
		this.#fill.retry();
	}

	retryNotices(): void {
		this.#notices.retry();
	}

	/** Fetches the locations again; after a failed lookup, looks the Where up again first. */
	retryLocations(): void {
		if (this.#locationsStandIn) this.#updateLocations(true);
		else this.#locations.retry();
	}

	/** Asks again for the pesticide use that failed (never polled: it changes once a year). */
	retryUse(): void {
		this.useBlock.retry();
	}

	/** Asks again for the HPI that failed (never polled: it is static). */
	retryHPI(): void {
		this.hpiBlock.retry();
	}

	destroy(): void {
		this.#stopEffects();
		this.#monitors.destroy();
		this.#hms.destroy();
		this.#fill.destroy();
		this.#notices.destroy();
		this.#locationsLookup?.abort();
		this.#locations.destroy();
		this.useBlock.destroy();
		this.hpiBlock.destroy();
	}

	/**
	 * Loads the filter params the notice endpoints take. On a failure they stay unknown (nothing
	 * named as skipped) until the notices' state next changes, except when the notices have loaded
	 * meanwhile: their fetch kept the meta, so it is asked again at once (once).
	 */
	#loadNoticeFilters(again = true): void {
		this.#noticeFiltersLoading = true;
		noticeFilterNames().then(
			(names) => {
				this.#noticeFiltersLoading = false;
				this.#noticeFilters = names;
			},
			() => {
				this.#noticeFiltersLoading = false;
				if (again && this.noticesState.status === "ready") this.#loadNoticeFilters(false);
			}
		);
	}

	/**
	 * Looks the locations' areas up for the widget's Where and loads them (or drops them when
	 * off). A failed lookup becomes a stand-in source that fails with its error, so the layer
	 * shows the failure; Retry then runs this again, so every answer goes through `apply`.
	 */
	#updateLocations(on: boolean): void {
		const run = ++this.#locationsRun;
		this.#locationsLookup?.abort();
		this.#locationsLookup = null;
		if (!on) {
			this.#locationsStandIn = false;
			this.#locationsUnavailable = undefined;
			this.#locations.set(null);
			return;
		}
		const lookup = new AbortController();
		this.#locationsLookup = lookup;
		const data = $state.snapshot(this.#getInput().widget.data);
		const sourceFor = (signal: AbortSignal) =>
			locationsEntry.source({ data, entryType: "", at: "now" }, signal);
		const apply = (
			source: NowSource<LocationsData> | null,
			unavailable?: UnavailableReason,
			standIn = false
		): void => {
			if (run !== this.#locationsRun) return;
			this.#locationsLookup = null;
			this.#locationsStandIn = standIn;
			this.#locationsUnavailable = unavailable;
			this.#locations.set(source);
		};
		sourceFor(lookup.signal).then(
			(source) =>
				source && "unavailable" in source ? apply(null, source.unavailable) : apply(source),
			(error) => {
				if (lookup.signal.aborted) return;
				const standIn: NowSource<LocationsData> = {
					key: `map-locations:failed:${++lookupFailures}`,
					cadence: "hour",
					fetch: () => Promise.reject(error)
				};
				apply(standIn, undefined, true);
			}
		);
	}

	/** Now, or the day, month or year showing (built from its key). */
	#at(): SnapshotAt {
		return atOfKey(this.#day);
	}

	/** The days to fetch ahead, as the input names them. */
	#ahead(): string[] {
		const key = this.#aheadKey;
		return key ? key.split(",").slice(0, AHEAD) : [];
	}
}
