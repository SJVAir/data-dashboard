<script lang="ts">
	import { untrack } from "svelte";
	import { Accordion } from "bits-ui";
	import { Button } from "$lib/components/ui/button";
	import Toggletip from "$lib/components/Toggletip.svelte";
	import { noticeFiltersSkipped } from "$lib/data/adapters/pesticides";
	import type { HPIMeta } from "@sjvair/sdk";
	import { hpiMeta } from "$lib/data/hpi-meta";
	import { AIR_QUALITY, isPollutantLayer } from "$lib/data/layer-kind";
	import type { CatalogEntry, EntryTypeMeta } from "$lib/data/metadata";
	import type { Layer, PesticideFilters as Filters, WidgetDataConfig } from "$lib/data/schema";
	import { formatList, formatNumber } from "$lib/format";
	import { m } from "$lib/paraglide/messages.js";
	import { CURRENT_TYPE } from "$lib/widgets/current";
	import { OUTSIDE_TYPE } from "$lib/widgets/outside";
	import { FORECAST_TYPE } from "$lib/widgets/forecast";
	import {
		HMS_SMOKE,
		HPI,
		HPI_NONE,
		MAP_TYPE,
		PESTICIDE_NOTICES,
		PESTICIDE_USE,
		pollutantLayer
	} from "$lib/widgets/map/options";
	import type { WidgetType } from "$lib/widgets/registry";
	import { mainLayer } from "$lib/widgets/shared/input";
	import AirQualitySection from "./AirQualitySection.svelte";
	import { PESTICIDE_FILTER_NAMES } from "./filter-names";
	import { canAddLayer, WEATHER, type EntryPick } from "./layers";
	import { HPI_RANKED_TYPE, isHPIType } from "$lib/widgets/hpi-types";
	import { hpiChoicesOf } from "$lib/widgets/map/hpi-choices";
	import HPIFieldList from "./HPIFieldList.svelte";
	import HPIFieldPicker from "./HPIFieldPicker.svelte";
	import { hasHPI, hasNotices, hasSmokeAndFire, hasUse, mapPesticideFilters } from "./map";
	import { nowPollutants } from "./now";
	import type { OfferedDataset } from "./offer";
	import PesticideFilters from "./PesticideFilters.svelte";
	import PesticideLayers from "./PesticideLayers.svelte";
	import SectionTrigger from "./SectionTrigger.svelte";
	import { pesticideMeta } from "./sources";
	import StationChoice from "./StationChoice.svelte";
	import { PESTICIDES, sectionTypes, whatSections, type WhatSection } from "./what-sections";

	/**
	 * What, for every widget type (spec decision 16): one list of sections, in catalog order, the
	 * same for every type. A type shows the sections its `accepts.datasets` allow, and the Map its
	 * own (smoke and fire as one, spray notices, pesticide use, "Fill regions by"); any other is
	 * greyed out with the types that show it, never hidden. Each section keeps its type's own
	 * controls: the Map's notices and use share one filter set, a Chart's pesticide layers each have
	 * their own.
	 */
	let {
		type,
		types,
		sections,
		data,
		catalog,
		places,
		limit,
		maxOverlays,
		onpollutant,
		onnowpollutant,
		onnowpollutants,
		guidelines,
		onmonitortypes,
		onmonitors,
		ontoggle,
		onaddpesticide,
		onremove,
		onfilters,
		onstation,
		blocked,
		map,
		ranked
	}: {
		/** The draft's widget type. */
		type: WidgetType;
		/** Every type Get data offers (who shows a greyed section). */
		types: WidgetType[];
		/** The offered datasets, each with at least one entry type. */
		sections: OfferedDataset[];
		/** The draft's data (plain). */
		data: WidgetDataConfig;
		catalog: CatalogEntry[];
		/** How many places the widget has (the station choice shows for one). */
		places: number;
		/** How many places the widget type takes (`placeLimit`): 1 offers one monitor, no types. */
		limit: number;
		maxOverlays: number;
		/** A pollutant, or `null` for None. */
		onpollutant: (pick: EntryPick | null) => void;
		/** "Can we go outside?"'s pollutant (its alert level follows it). */
		onnowpollutant: (entryType: string) => void;
		/** Current conditions' ticked pollutants, in the offered order (each has its alert level). */
		onnowpollutants: (entryTypes: string[]) => void;
		/** The ticked monitor types after a change (Air quality). */
		onmonitortypes: (types: string[]) => void;
		/** The searched monitors after a change (Air quality). */
		onmonitors: (ids: string[]) => void;
		/** A weather, smoke or forecast layer on or off. */
		ontoggle: (pick: EntryPick, on: boolean) => void;
		onaddpesticide: (entryType: string) => void;
		onremove: (index: number) => void;
		onfilters: (index: number, filters: Filters) => void;
		onstation: (station: string | undefined) => void;
		/**
		 * Why a dataset (its layers) can't be chosen at the data resolution, or undefined; `without`
		 * is the layer it would replace (the pollutant chosen now).
		 */
		blocked?: (candidate: Layer[], without?: Layer) => string | undefined;
		/**
		 * The pollutants with school guidelines, in the meta's order (what "Can we go outside?"
		 * offers); undefined while loading.
		 */
		guidelines?: EntryTypeMeta[];
		/** Ranked tracts' field edits (the HPI section's list). */
		ranked?: {
			onadd: (id: string) => void;
			onremove: (index: number) => void;
			onmove: (index: number, by: -1 | 1) => void;
		};
		/** The Map's own sections' state and edits. */
		map: {
			/** The pollutants the Map offers, in order (the monitors meta's `available_pollutants`). */
			pollutants: EntryTypeMeta[];
			/** Smoke and fire on or off (both together). */
			onsmoke: (on: boolean) => void;
			/** Spray notices on or off. */
			onnotices: (on: boolean) => void;
			/** The pesticide filters chosen for the notices and use (the whole new set). */
			onfilters: (filters: Filters) => void;
			/**
			 * The years with use data (the pesticide meta's, newest first); undefined while loading,
			 * `"unavailable"` when they couldn't be loaded, empty when the server lists none.
			 */
			years: readonly number[] | "unavailable" | undefined;
			/** Pesticide use on or off. */
			onuse: (on: boolean) => void;
			/** Asks for the years again after they couldn't be loaded. */
			onretryyears: () => void;
			/**
			 * Why smoke and fire, the notices or use can't be switched on at the Map's data resolution
			 * (or, for use, on Now); greyed with the reason, never hidden.
			 */
			blocks?: { smoke?: string; notices?: string; use?: string };
			/** The HPI field shaded (`hpiFieldOf`: `"none"` for the outline alone). */
			hpiField: string;
			/** The least-healthy outline is on. */
			hpiOutline: boolean;
			/** The Healthy Places Index on or off. */
			onhpi: (on: boolean) => void;
			/** The field to shade (`"none"` with no outline turns the HPI off). */
			onhpifield: (field: string) => void;
			/** The outline on or off (off with no field shaded turns the HPI off). */
			onhpioutline: (on: boolean) => void;
		};
	} = $props();

	const uid = $props.id();

	const isMap = $derived(type.type === MAP_TYPE);
	/** An HPI type (the Neighborhood profile): only the HPI section, always on. */
	const isHPI = $derived(isHPIType(type.type));
	/** Ranked tracts: the HPI section is its field list (the profile shows every field). */
	const isRanked = $derived(type.type === HPI_RANKED_TYPE);
	const list = $derived(
		whatSections(catalog, sections, data.layers).filter((s) => !isHPI || s.key === HPI)
	);
	/** Why `key` is greyed out for this type: the types that show it; undefined when it shows. */
	function greyed(key: string): string | undefined {
		const showing = sectionTypes(key, types);
		if (showing.some((t) => t.type === type.type)) return undefined;
		return m.get_data_section_only_for({ types: formatList(showing.map((t) => t.label())) });
	}

	const main = $derived(mainLayer(data, catalog));
	// An air-quality layer the catalog doesn't know is still the pollutant (no radio, not None).
	const pollutantAt = $derived(data.layers.findIndex((l) => isPollutantLayer(l, catalog)));
	const pollutant = $derived(pollutantAt >= 0 ? data.layers[pollutantAt] : undefined);

	const greyedFor = (key: string, of: WidgetType) =>
		!sectionTypes(key, types).some((t) => t.type === of.type);

	// Every section starts closed and opens only when the person opens it.
	let open = $state<string[]>([]);
	// Another type: any section it greys out closes.
	let openFor = untrack(() => type.type);
	$effect(() => {
		const next = type;
		if (next.type === openFor) return;
		openFor = next.type;
		untrack(() => {
			open = open.filter((key) => !greyedFor(key, next));
		});
	});

	const isOn = (p: EntryPick) =>
		data.layers.some((l) => l.dataset === p.dataset && l.entryType === p.entryType);
	const atCap = $derived(!canAddLayer(data, catalog));
	const limitText = $derived(
		m.get_data_overlay_limit({ count: formatNumber(maxOverlays), countValue: maxOverlays })
	);

	const weatherLayers = $derived(data.layers.filter((l) => l.dataset === WEATHER));
	const station = $derived(weatherLayers.find((l) => l.station)?.station);
	const pesticideLayers = $derived(
		data.layers
			.map((layer, index) => ({ layer, index }))
			.filter(({ layer }) => layer.dataset === PESTICIDE_USE && layer.entryType)
	);

	/** The pollutants this type offers (Current conditions' as checkboxes); `null` when none here. */
	const radios = $derived.by<EntryTypeMeta[] | null>(() => {
		if (isMap) {
			// The Map's offered pollutants, plus the chosen one when it isn't (checked, so it shows).
			const chosen = pollutantLayer(data, catalog)?.entryType;
			return [
				...map.pollutants,
				...nowPollutants(catalog).filter(
					(e) => e.id === chosen && !map.pollutants.some((o) => o.id === e.id)
				)
			];
		}
		if (type.type === CURRENT_TYPE) return nowPollutants(catalog);
		// "Can we go outside?" holds one pollutant with guidelines: radios from two up, none for one.
		if (type.type === OUTSIDE_TYPE) return guidelines && guidelines.length >= 2 ? guidelines : null;
		// The Forecast strip has no pollutant of its own.
		if (type.time === "now") return null;
		const offer = sections.find((s) => s.dataset.id === AIR_QUALITY);
		return offer?.entryTypes.filter((e) => e.kind === "pollutant") ?? [];
	});

	/**
	 * A section's checkboxes: its stand-alone and overlay choices, plus any already chosen (checked,
	 * so it can be removed), in catalog order.
	 */
	function checkboxesIn(section: OfferedDataset) {
		const id = section.dataset.id;
		return section.dataset.entryTypes.filter(
			(e) =>
				e.kind !== "pollutant" &&
				(section.layerTypes.includes(e) ||
					section.overlayTypes.includes(e) ||
					isOn({ dataset: id, entryType: e.id }))
		);
	}

	/** What's chosen in a section, for its heading (so a closed section still says). */
	function chosen(section: WhatSection): string | undefined {
		if (section.key === PESTICIDES) {
			const { use: usePart, notices: noticesPart } = section.parts ?? {};
			const labels = usePart ? chosenLabels(usePart) : [];
			// The Map's use switch holds no measure of its own: the part's name says it's on.
			if (usePart && use && labels.length === 0) labels.push(labelOf(usePart));
			if (noticesPart && notices) labels.push(labelOf(noticesPart));
			return formatList(labels) || undefined;
		}
		if (section.key === HPI) {
			// The profile shows every field: no one field to name.
			if (!hpi || isHPI) return undefined;
			if (map.hpiField === HPI_NONE) return m.map_hpi_outline();
			return section.entry?.entryTypes.find((e) => e.id === map.hpiField)?.label;
		}
		return formatList(chosenLabels(section)) || undefined;
	}

	/** The chosen measures of a dataset section, each once, in layer order. */
	function chosenLabels(section: WhatSection): string[] {
		const entryTypes = section.entry?.entryTypes ?? [];
		const labels = data.layers
			.filter((l) => l.dataset === section.key)
			.map((l) => entryTypes.find((e) => e.id === l.entryType)?.label)
			.filter((label): label is string => label !== undefined);
		// Two pesticide layers of one measure (different filters) name it once.
		return [...new Set(labels)];
	}

	/** A section's heading. */
	function labelOf(section: WhatSection): string {
		if (section.key === PESTICIDES) return m.get_data_pesticides();
		if (section.key === HMS_SMOKE && isMap) return m.get_data_smoke_and_fire();
		if (section.entry) return section.entry.label;
		if (section.key === HMS_SMOKE) return m.get_data_smoke_and_fire();
		if (section.key === PESTICIDE_NOTICES) {
			return m.getdata_map_section_fallback({ section: "notices" });
		}
		if (section.key === PESTICIDE_USE) return m.getdata_map_section_fallback({ section: "use" });
		return section.key;
	}

	// The Map's own sections.
	const smoke = $derived(hasSmokeAndFire(data));
	const notices = $derived(hasNotices(data));
	const use = $derived(hasUse(data));
	const listed = $derived(Array.isArray(map.years) ? map.years : []);
	const blocks = $derived(map.blocks ?? {});
	/** Why use can't be switched on: the years are known not to allow it, or the resolution. */
	const useBlocked = $derived(
		map.years === "unavailable"
			? m.getdata_map_use_years_unavailable()
			: Array.isArray(map.years) && map.years.length === 0
				? m.getdata_map_use_no_years()
				: blocks.use
	);
	const smokeBlocked = $derived(!smoke ? blocks.smoke : undefined);
	const noticesBlocked = $derived(!notices ? blocks.notices : undefined);
	/** The Map's one filter set, kept in step on both pesticide layers. */
	const noticeFiltersSaved = $derived(mapPesticideFilters(data));

	/** The filter params the notice endpoints take (the pesticides meta's); undefined until known. */
	let noticeFilters = $state.raw<readonly string[] | undefined>();
	$effect(() => {
		if (!isMap || !notices || noticeFilters) return;
		const controller = new AbortController();
		pesticideMeta(controller.signal).then(
			(meta) => (noticeFilters = meta.notice_filters),
			() => {
				// Unknown: nothing is named (the filters' own section says the meta didn't load).
			}
		);
		return () => controller.abort();
	});
	// The Healthy Places Index (the Map's own): its field picker and credit come from its meta.
	const hpi = $derived(hasHPI(data));
	const hpiListed = $derived((isMap || isHPI) && list.some((s) => s.key === HPI));
	/** The HPI meta; `"unavailable"` when it couldn't be loaded. */
	let hpiLoaded = $state.raw<HPIMeta | "unavailable" | undefined>();
	let hpiTry = $state(0);
	$effect(() => {
		void hpiTry;
		if (!hpiListed || untrack(() => hpiLoaded) !== undefined) return;
		const controller = new AbortController();
		hpiMeta(controller.signal).then(
			(meta) => (hpiLoaded = meta),
			() => {
				if (!controller.signal.aborted) hpiLoaded = "unavailable";
			}
		);
		return () => controller.abort();
	});
	const hpiKnown = $derived(typeof hpiLoaded === "object" ? hpiLoaded : undefined);

	/** The saved filters the notices can't apply: still shown and kept, and named. */
	const noticesSkipped = $derived(
		notices && noticeFilters ? noticeFiltersSkipped(noticeFiltersSaved ?? {}, noticeFilters) : []
	);
</script>

{#snippet reason(id: string, text: string)}
	<span {id} class="text-muted-foreground text-xs">{text}</span>
{/snippet}

{#snippet description(text: string | undefined, help?: { label: string; text: string })}
	{#if text || help}
		<div class="flex items-start gap-1">
			{#if text}
				<p class="text-muted-foreground flex-1 text-xs">{text}</p>
			{:else}
				<span class="flex-1"></span>
			{/if}
			{#if help}
				<Toggletip label={help.label} text={help.text} />
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet checkboxes(section: OfferedDataset, legend: string, labelled: boolean)}
	{@const id = section.dataset.id}
	{@const boxes = checkboxesIn(section)}
	{#if boxes.length}
		<fieldset class="flex flex-col gap-1">
			<legend class={labelled ? "text-muted-foreground text-xs" : "sr-only"}>{legend}</legend>
			{#each boxes as entry (entry.id)}
				{@const pick = { dataset: id, entryType: entry.id }}
				{@const on = isOn(pick)}
				{@const capped = !on && atCap}
				{@const why = on || capped ? undefined : blocked?.([pick])}
				{@const reasonId = `${uid}-${id}-${entry.id}-reason`}
				<div class="flex min-h-6 flex-wrap items-center gap-x-2 text-sm">
					<label class="flex items-center gap-2">
						<input
							type="checkbox"
							class="accent-primary size-4"
							checked={on}
							disabled={capped || !!why}
							aria-describedby={capped || why ? reasonId : undefined}
							onchange={(e) => ontoggle(pick, e.currentTarget.checked)}
						/>
						<span class={[(capped || why) && "text-muted-foreground"]}>{entry.label}</span>
					</label>
					{#if capped}
						{@render reason(reasonId, limitText)}
					{:else if why}
						{@render reason(reasonId, why)}
					{/if}
				</div>
			{/each}
		</fieldset>
	{/if}
{/snippet}

{#snippet filterSet()}
	<div role="group" aria-label={m.getdata_map_pesticide_filters()}>
		<PesticideFilters filters={noticeFiltersSaved} onchange={map.onfilters} />
		{#each noticesSkipped as key (key)}
			<p class="text-muted-foreground mt-2 text-xs" data-notices-skipped={key}>
				{m.getdata_map_notices_filter_skipped({ filter: PESTICIDE_FILTER_NAMES[key]() })}
			</p>
		{/each}
	</div>
{/snippet}

{#snippet airQuality(section: WhatSection)}
	{@render description(section.entry?.description)}
	{#if type.type === FORECAST_TYPE}
		<!-- A Forecast strip: one monitor, on its own forecasts layer (decision 11, R11). -->
		<AirQualitySection
			{data}
			{catalog}
			{limit}
			pollutants={null}
			strip
			{onpollutant}
			ontypes={onmonitortypes}
			{onmonitors}
		/>
	{:else if type.type === CURRENT_TYPE}
		<!-- Current conditions: a checkbox per pollutant, none greyed out (unticking the last is
		     allowed; the preview and Save then ask for one). -->
		<AirQualitySection
			{data}
			{catalog}
			{limit}
			pollutants={radios}
			multiple
			onpollutants={onnowpollutants}
			ontypes={onmonitortypes}
			{onmonitors}
		/>
	{:else if type.time !== "now" || main}
		<!-- A single-place type shows only the search: one monitor or one place (decision 33). -->
		<AirQualitySection
			{data}
			{catalog}
			{limit}
			pollutants={radios}
			none={type.type !== OUTSIDE_TYPE}
			pollutantReason={isMap
				? undefined
				: (entry) => blocked?.([{ dataset: AIR_QUALITY, entryType: entry.id }], pollutant)}
			capText={!isMap && atCap ? limitText : undefined}
			onpollutant={type.type === OUTSIDE_TYPE
				? (pick) => pick && onnowpollutant(pick.entryType)
				: onpollutant}
			ontypes={onmonitortypes}
			{onmonitors}
		/>
	{/if}
	{#if type.type === OUTSIDE_TYPE && guidelines?.length === 0}
		<!-- No pollutant has school guidelines: nothing to pick, and the widget says so too. -->
		<p class="text-muted-foreground text-sm" data-no-guidelines>
			{m.outside_no_guideline_pollutants()}
		</p>
	{/if}
	{#if section.offered && !isMap && type.time !== "now"}
		<!-- Air quality's other entry types (humidity), as overlays. -->
		{@render checkboxes(section.offered, m.get_data_overlays(), true)}
	{/if}
{/snippet}

{#snippet smokeSection(section: WhatSection)}
	{#if isMap}
		<div class="flex min-h-6 items-center gap-2 text-sm">
			<label class="flex flex-1 items-center gap-2">
				<input
					type="checkbox"
					class="accent-primary size-4"
					checked={smoke}
					disabled={!!smokeBlocked}
					aria-describedby={smokeBlocked ? `${uid}-smoke-blocked` : undefined}
					onchange={(e) => map.onsmoke(e.currentTarget.checked)}
				/>
				<span class={[smokeBlocked && "text-muted-foreground"]}>
					{m.get_data_smoke_and_fire()}
				</span>
			</label>
			<Toggletip label={m.get_data_map_smoke_help_label()} text={m.get_data_map_smoke_help()} />
		</div>
		{#if smokeBlocked}
			{@render reason(`${uid}-smoke-blocked`, smokeBlocked)}
		{/if}
	{:else if section.offered}
		{@render description(section.entry?.description, {
			label: m.get_data_smoke_help_label(),
			text: m.get_data_smoke_help()
		})}
		{@render checkboxes(section.offered, section.offered.dataset.label, false)}
	{/if}
{/snippet}

{#snippet noticesSection(section: WhatSection)}
	{@const blockedNow = noticesBlocked ?? greyed(PESTICIDE_NOTICES)}
	{@render description(section.entry?.description)}
	<div class="flex min-h-6 flex-wrap items-center gap-x-2 text-sm">
		<label class="flex items-center gap-2">
			<input
				type="checkbox"
				role="switch"
				class="accent-primary size-4"
				checked={notices}
				disabled={!!blockedNow}
				aria-describedby={blockedNow ? `${uid}-notices-blocked` : undefined}
				onchange={(e) => map.onnotices(e.currentTarget.checked)}
			/>
			<span class={[blockedNow && "text-muted-foreground"]}>
				{m.getdata_map_notices_switch()}
			</span>
		</label>
		{#if blockedNow}
			{@render reason(`${uid}-notices-blocked`, blockedNow)}
		{/if}
	</div>
{/snippet}

{#snippet useSection(section: WhatSection)}
	{#if isMap}
		{@render description(section.entry?.description)}
		<div class="flex min-h-6 flex-wrap items-center gap-x-2 text-sm">
			<label class="flex items-center gap-2">
				<input
					type="checkbox"
					role="switch"
					class="accent-primary size-4"
					checked={use}
					disabled={!use && (listed.length === 0 || !!blocks.use)}
					aria-describedby={!use && useBlocked ? `${uid}-use-blocked` : undefined}
					onchange={(e) => map.onuse(e.currentTarget.checked)}
				/>
				<span class={[!use && (listed.length === 0 || blocks.use) && "text-muted-foreground"]}
					>{m.getdata_map_use_switch()}</span
				>
			</label>
			{#if !use && useBlocked}
				{@render reason(`${uid}-use-blocked`, useBlocked)}
			{/if}
		</div>
		{#if map.years === "unavailable"}
			<div>
				<Button variant="outline" size="sm" onclick={map.onretryyears}>{m.get_data_retry()}</Button>
			</div>
		{/if}
	{:else if section.offered}
		{@render description(section.entry?.description, {
			label: m.get_data_pesticide_help_label(),
			text: m.get_data_pesticide_help()
		})}
		<PesticideLayers
			entryTypes={section.offered.layerTypes}
			layers={pesticideLayers}
			blocked={atCap
				? limitText
				: blocked?.(
						section.offered.layerTypes
							.slice(0, 1)
							.map((e) => ({ dataset: PESTICIDE_USE, entryType: e.id }))
					)}
			onadd={onaddpesticide}
			{onremove}
			{onfilters}
		/>
	{/if}
{/snippet}

<!-- Pesticide use and spray notices, one section (2026-11-25): each part under its own heading (the
     catalog's label), then the Map's one filter set, below both, while either is on. -->
{#snippet pesticidesSection(section: WhatSection)}
	{#if section.parts?.use}
		<div class="flex flex-col gap-2">
			<h4 class="text-sm font-medium">{labelOf(section.parts.use)}</h4>
			{@render useSection(section.parts.use)}
		</div>
	{/if}
	{#if section.parts?.notices}
		<div class="flex flex-col gap-2">
			<!-- Greyed with its switch where notices aren't shown (off the Map). -->
			<h4 class={["text-sm font-medium", greyed(PESTICIDE_NOTICES) && "text-muted-foreground"]}>
				{labelOf(section.parts.notices)}
			</h4>
			{@render noticesSection(section.parts.notices)}
		</div>
	{/if}
	{#if isMap && (use || notices)}
		{@render filterSet()}
	{/if}
{/snippet}

{#snippet hpiSection(section: WhatSection)}
	{@const name = labelOf(section)}
	{@render description(section.entry?.description)}
	{#if isHPI && !isRanked}
		<!-- The profile shows every field: nothing to switch or pick. -->
		<p class="text-muted-foreground text-xs">{m.get_data_section_always_shown()}</p>
	{:else if !isRanked}
		<!-- Ranked tracts: its fields are its columns, chosen and ordered below. -->
		<label class="flex min-h-6 items-center gap-2 text-sm">
			<input
				type="checkbox"
				role="switch"
				class="accent-primary size-4"
				checked={hpi}
				onchange={(e) => map.onhpi(e.currentTarget.checked)}
			/>
			<span>{m.getdata_hpi_switch({ dataset: name })}</span>
		</label>
	{/if}
	{#if hpiLoaded === "unavailable"}
		<p class="text-muted-foreground text-xs" data-hpi-unavailable>
			{m.map_hpi_failed({ layer: name })}
		</p>
		<div>
			<Button
				variant="outline"
				size="sm"
				onclick={() => {
					hpiLoaded = undefined;
					hpiTry++;
				}}>{m.get_data_retry()}</Button
			>
		</div>
	{:else if hpiKnown}
		{#if isRanked && ranked}
			<HPIFieldList
				fields={data.layers.flatMap((l) => (l.entryType ? [l.entryType] : []))}
				choices={hpiChoicesOf(hpiKnown, section.entry?.entryTypes ?? [])}
				onadd={ranked.onadd}
				onremove={ranked.onremove}
				onmove={ranked.onmove}
			/>
		{/if}
		{#if hpi && !isHPI}
			<HPIFieldPicker
				choices={hpiChoicesOf(hpiKnown, section.entry?.entryTypes ?? [])}
				value={map.hpiField}
				summary={map.hpiField === HPI_NONE ? undefined : hpiKnown.fields[map.hpiField]?.summary}
				onchange={map.onhpifield}
			/>
			<label class="flex min-h-6 items-center gap-2 text-sm">
				<input
					type="checkbox"
					class="accent-primary size-4"
					checked={map.hpiOutline}
					onchange={(e) => map.onhpioutline(e.currentTarget.checked)}
				/>
				<span>{m.map_hpi_outline()}</span>
			</label>
		{/if}
		<div class="flex flex-col gap-0.5" data-hpi-credit>
			<p class="text-muted-foreground text-xs">
				{m.getdata_hpi_credit({ credit: hpiKnown.attribution.credit })}
			</p>
			<div class="flex items-start gap-1">
				<p class="text-muted-foreground flex-1 text-xs">{hpiKnown.attribution.license}</p>
				<Toggletip
					label={m.getdata_hpi_notice_label({ dataset: name })}
					text={[
						hpiKnown.attribution.credit,
						hpiKnown.attribution.copyright,
						hpiKnown.attribution.license
					].join("\n\n")}
				/>
			</div>
		</div>
	{/if}
{/snippet}

<Accordion.Root type="multiple" bind:value={open} class="flex flex-col gap-2" data-what-sections>
	{#each list as section (section.key)}
		{@const why = greyed(section.key)}
		{@const reasonId = `${uid}-${section.key}-greyed`}
		<Accordion.Item
			value={section.key}
			disabled={!!why}
			data-what-section={section.key}
			class="border-card-border rounded-(--radius-control) border"
		>
			<SectionTrigger
				label={labelOf(section)}
				detail={why ? undefined : chosen(section)}
				reasonId={why ? reasonId : undefined}
			/>
			{#if why}
				<p id={reasonId} class="text-muted-foreground px-2 pb-2 text-xs">{why}</p>
			{:else}
				<Accordion.Content class="flex flex-col gap-2 px-2 pb-2">
					{#if section.key === AIR_QUALITY}
						{@render airQuality(section)}
					{:else if section.key === HMS_SMOKE}
						{@render smokeSection(section)}
					{:else if section.key === PESTICIDES}
						{@render pesticidesSection(section)}
					{:else if section.key === HPI && (isMap || isHPI)}
						{@render hpiSection(section)}
					{:else if section.offered}
						{@render description(section.entry?.description)}
						{#if type.type === FORECAST_TYPE}
							<!-- The strip's forecasts are its whole content: nothing to choose. -->
							<p class="text-muted-foreground text-xs">{m.get_data_section_always_shown()}</p>
						{:else}
							{@const pollutants = section.offered.entryTypes.some((e) => e.kind === "pollutant")}
							{@render checkboxes(
								section.offered,
								pollutants ? m.get_data_overlays() : section.offered.dataset.label,
								pollutants
							)}
							{#if section.key === WEATHER && weatherLayers.length > 0 && places === 1 && main}
								<StationChoice where={data} value={station} onchange={onstation} />
							{/if}
						{/if}
					{/if}
				</Accordion.Content>
			{/if}
		</Accordion.Item>
	{/each}
</Accordion.Root>
