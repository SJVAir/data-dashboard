<script lang="ts">
	import type { HPIMeta } from "@sjvair/sdk";
	import { getContext, untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import { openPlacePicker } from "$lib/components/dialogs/lazy.svelte";
	import { Button } from "$lib/components/ui/button";
	import { getMetadata, getResolvers } from "$lib/data";
	import { hpiMeta, hpiTract } from "$lib/data/hpi-meta";
	import { profileTract, type ProfileTract } from "$lib/data/hpi-tract";
	import type { ChosenPlace } from "$lib/data/schema";
	import type { QueryState } from "$lib/data/types";
	import type { WidgetInstance } from "$lib/documents/schema";
	import { formatList } from "$lib/format";
	import { percentileText, valueText } from "$lib/hpi/format";
	import { profileOf, type Profile, type ProfileRow } from "$lib/hpi/profile";
	import { m } from "$lib/paraglide/messages.js";
	import { report } from "$lib/safety/report";
	import { useApp } from "$lib/store/app.svelte";
	import { HPI_RANKED_TYPE } from "../hpi-types";
	import { openRanked } from "../shared/hpi-hand-off";
	import HpiCredit from "../shared/HpiCredit.svelte";
	import { draftShowAs, isPreview, useTileOptions } from "../shared/tile-options.svelte";
	import { PLACE_VIEWER_KEY, type PlaceViewer } from "../shared/viewer";
	import WidgetState from "../shared/WidgetState.svelte";
	import { setGeneratedTitle } from "../titles.svelte";
	import AreaRow from "./AreaRow.svelte";
	import ProfileBar from "./ProfileBar.svelte";

	let { widget }: { widget: WidgetInstance } = $props();

	const app = useApp();
	const editable = $derived(!!app.current.session && !app.current.session.readOnly);
	const viewer = getContext<PlaceViewer | undefined>(PLACE_VIEWER_KEY) ?? "owner";
	const tileOptionsContext = useTileOptions();
	/**
	 * Show as Ranked tracts: through the Data Portal, but in its preview (or with no context) only
	 * when the preview offers its own Show as, which converts the draft (D23).
	 */
	const previewShowAs = draftShowAs(tileOptionsContext);
	const offersRanked = !isPreview(tileOptionsContext) || !!previewShowAs;

	/** What the tract shows: its profile, or the server's "no data" with the region's name. */
	type Body =
		| { kind: "covered"; meta: HPIMeta; profile: Profile; via: string | null }
		| { kind: "not-covered"; meta: HPIMeta; name: string | null };

	/** `undefined` while the place is being resolved. */
	let tract = $state.raw<ProfileTract | undefined>();
	/** `undefined` while a tract's data is loading. */
	let body = $state.raw<Body | undefined>();
	/** A failure (lookup, meta, catalog or record), wrapped so any rejection value counts. */
	let failure = $state.raw<{ error: unknown } | null>(null);
	let tries = $state(0);

	// Equal places (a re-render of the same widget) don't look the tract up again.
	const placeKey = $derived(JSON.stringify(widget.data.place ?? null));

	/** Which place led to the tract, in words; `null` for a tract place. */
	async function viaText(via: ChosenPlace | null, signal: AbortSignal): Promise<string | null> {
		if (!via || via.kind === "region") return null;
		if (via.kind === "point" && via.label) return m.hpi_profile_via({ place: via.label });
		if (via.kind === "point") {
			return viewer === "shared"
				? m.hpi_profile_via_point_shared()
				: m.hpi_profile_via_point_mine();
		}
		const found = await getResolvers()
			.locations.resolve(via.source, via.code, signal)
			.catch(() => null);
		return found ? m.hpi_profile_via({ place: found.name }) : null;
	}

	async function load(
		found: Extract<ProfileTract, { kind: "tract" }>,
		signal: AbortSignal
	): Promise<Body> {
		const [meta, catalog, record] = await Promise.all([
			hpiMeta(signal),
			getMetadata().catalog(signal),
			hpiTract(found.code, signal)
		]);
		if (catalog === "unavailable") throw new Error("The dataset catalog is unavailable");
		if (!record) {
			const region = await getResolvers()
				.regions.resolve("tract", found.code, signal)
				.catch(() => null);
			const name = region && region !== "unsupported" ? region.name : null;
			return { kind: "not-covered", meta, name };
		}
		const profile = profileOf(meta, record, catalog);
		return { kind: "covered", meta, profile, via: await viaText(found.via, signal) };
	}

	$effect(() => {
		void placeKey;
		void tries;
		const place = untrack(() => widget.data.place);
		const abort = new AbortController();
		const { signal } = abort;
		tract = undefined;
		body = undefined;
		failure = null;
		(async () => {
			const found = await profileTract(place, signal);
			if (signal.aborted) return;
			tract = found;
			if (found.kind !== "tract") return;
			const loaded = await load(found, signal);
			if (!signal.aborted) body = loaded;
		})().catch((error: unknown) => {
			if (!signal.aborted) failure = { error };
		});
		return () => abort.abort();
	});

	/**
	 * The generated title: the tract's HPI name (the region's name when HPI has no row); the type's
	 * own title for any other settled state (no tract, a failure, or no row and no name), so a
	 * tract's name never outlives it. While loading, the title stays as it is.
	 */
	$effect(() => {
		const name =
			body?.kind === "covered"
				? body.profile.name
				: body?.kind === "not-covered"
					? body.name
					: null;
		const settled = failure !== null || body !== undefined || (tract && tract.kind !== "tract");
		if (name) setGeneratedTitle(widget.id, name);
		else if (settled) setGeneratedTitle(widget.id, m.widget_hpi_profile_title());
	});

	/** The shared states: idle (no place), an error, loading. */
	const shared = $derived.by<QueryState | null>(() => {
		if (failure !== null) return { status: "error", error: failure.error };
		if (!tract) return { status: "loading" };
		if (tract.kind === "no-place") return { status: "idle" };
		if (tract.kind === "tract" && !body) return { status: "loading" };
		return null;
	});

	function choose(): void {
		openPlacePicker({ widgetId: widget.id });
	}

	/** The area as Ranked tracts, through the Data Portal (in its preview, the draft converted). */
	let openingRanked = false;
	async function showRanked(): Promise<void> {
		const place = widget.data.place;
		if (place?.kind !== "region" || openingRanked) return;
		if (previewShowAs) {
			previewShowAs(widget.id, HPI_RANKED_TYPE);
			return;
		}
		openingRanked = true;
		try {
			await openRanked(app, widget.id, place);
		} catch (error) {
			report(error);
			toast.error(m.hpi_show_in_failed());
		} finally {
			openingRanked = false;
		}
	}

	/** A quartile in meta's words; empty when meta has no words for it. */
	function quartileText(meta: HPIMeta, quartile: number): string {
		const words: Record<string, string> = meta.texts.quartile;
		const key = String(quartile);
		return Object.hasOwn(words, key) ? words[key] : "";
	}

	/** The context fields' sources, once each ("Census figures: As published with HPI 3.0"). */
	function sources(rows: ProfileRow[]): string {
		return formatList([...new Set(rows.map((row) => row.info.source).filter(Boolean))]);
	}
</script>

{#snippet none()}{/snippet}

{#snippet placeNote(text: string, ranked = false)}
	<div class="flex h-full flex-col items-center justify-center gap-2 px-2 text-center">
		<p class="text-muted-foreground text-sm">{text}</p>
		{#if editable || (ranked && offersRanked)}
			<div class="flex flex-wrap items-center justify-center gap-2">
				{#if editable}
					<Button size="sm" variant="outline" onclick={choose}>
						{m.hpi_profile_change_place()}
					</Button>
				{/if}
				{#if ranked && offersRanked && widget.data.place?.kind === "region"}
					<Button size="sm" variant="outline" onclick={() => void showRanked()}>
						{m.hpi_profile_show_ranked()}
					</Button>
				{/if}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet value(meta: HPIMeta, row: ProfileRow)}
	{#if row.value !== null}
		<span>{valueText(row.info, row.value, row.units)}</span>
	{:else}
		<span class="text-muted-foreground">{meta.texts.no_value}</span>
	{/if}
{/snippet}

{#snippet covered(meta: HPIMeta, profile: Profile, via: string | null)}
	<div
		data-profile-tract={profile.code}
		class="flex h-full flex-col gap-4 overflow-y-auto p-1 text-sm"
	>
		<header class="flex flex-col gap-0.5">
			<h3 class="font-semibold">{profile.name}</h3>
			{#if via}<p class="text-muted-foreground text-xs">{via}</p>{/if}
		</header>

		{#if !profile.scored}
			<p data-profile-not-scored>{meta.texts.not_scored}</p>
		{:else}
			{#if profile.overall}
				{@const overall = profile.overall}
				<section class="flex flex-col gap-1" data-profile-overall>
					<h4 class="font-medium">{overall.label}</h4>
					{#if overall.percentile !== null}
						<ProfileBar
							percentile={overall.percentile}
							scale={overall.scale}
							label={overall.label}
							text={percentileText(meta, overall.id, overall.percentile)}
						/>
					{:else}
						<p class="text-muted-foreground text-xs">{meta.texts.no_value}</p>
					{/if}
					{#if profile.quartile !== null}
						<p class="text-xs">{quartileText(meta, profile.quartile)}</p>
					{/if}
				</section>
			{/if}
		{/if}
		<!-- Life expectancy isn't part of the HPI score: an unscored tract still shows a value. -->
		{#if profile.lifeExpectancy && (profile.scored || profile.lifeExpectancy.value !== null)}
			{@const leb = profile.lifeExpectancy}
			<section class="flex flex-col" data-profile-life-expectancy>
				<h4 class="font-medium">{leb.label}</h4>
				{@render value(meta, leb)}
				{#if leb.value !== null && leb.percentile !== null}
					<span class="text-muted-foreground text-xs"
						>{percentileText(meta, leb.id, leb.percentile)}</span
					>
				{/if}
			</section>
		{/if}
		{#if profile.scored}
			<ul class="flex flex-col gap-3">
				{#each profile.areas as area (area.key)}
					<AreaRow {meta} {area} />
				{/each}
			</ul>
		{/if}

		{#if profile.context.rows.length > 0}
			<section class="flex flex-col gap-1" data-profile-context>
				<h4 class="font-medium">{profile.context.label ?? m.hpi_profile_context()}</h4>
				<p class="text-muted-foreground text-xs">
					{m.hpi_profile_census({ source: sources(profile.context.rows) })}
				</p>
				<dl class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 text-xs">
					{#each profile.context.rows as row (row.id)}
						<dt>{row.label}</dt>
						<dd class="text-right">{@render value(meta, row)}</dd>
					{/each}
				</dl>
			</section>
		{/if}

		<HpiCredit {meta} />
	</div>
{/snippet}

{#if shared}
	<WidgetState state={shared} {widget} onretry={() => tries++} onchoose={choose} children={none} />
{:else if tract?.kind === "area"}
	{@render placeNote(m.hpi_profile_area_note(), true)}
{:else if tract?.kind === "outside"}
	{@render placeNote(m.hpi_profile_outside_note())}
{:else if tract?.kind === "tract" && body?.kind === "covered"}
	{@render covered(body.meta, body.profile, body.via)}
{:else if tract?.kind === "tract" && body?.kind === "not-covered"}
	<div
		data-profile-tract={tract.code}
		class="flex h-full flex-col items-center justify-center gap-1 px-2 text-center text-sm"
	>
		{#if body.name}<h3 class="font-semibold">{body.name}</h3>{/if}
		<p class="text-muted-foreground">{body.meta.texts.not_covered}</p>
	</div>
{/if}
