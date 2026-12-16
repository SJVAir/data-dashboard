<script lang="ts">
	import { untrack } from "svelte";
	import { openPlacePicker } from "$lib/components/dialogs/lazy.svelte";
	import { Button } from "$lib/components/ui/button";
	import { profileTract, type ProfileTract } from "$lib/data/hpi-tract";
	import type { QueryState } from "$lib/data/types";
	import type { WidgetInstance } from "$lib/documents/schema";
	import { m } from "$lib/paraglide/messages.js";
	import { useApp } from "$lib/store/app.svelte";
	import WidgetState from "../shared/WidgetState.svelte";

	let { widget }: { widget: WidgetInstance } = $props();

	const app = useApp();
	const editable = $derived(!!app.current.session && !app.current.session.readOnly);

	/** `undefined` while the place is being resolved. */
	let tract = $state.raw<ProfileTract | undefined>();
	/** The lookup's failure, wrapped so any rejection value (even a falsy one) counts. */
	let failure = $state.raw<{ error: unknown } | null>(null);
	let tries = $state(0);

	// Equal places (a re-render of the same widget) don't look the tract up again.
	const placeKey = $derived(JSON.stringify(widget.data.place ?? null));

	$effect(() => {
		void placeKey;
		void tries;
		const place = untrack(() => widget.data.place);
		const abort = new AbortController();
		tract = undefined;
		failure = null;
		profileTract(place, abort.signal).then(
			(found) => {
				if (!abort.signal.aborted) tract = found;
			},
			(error: unknown) => {
				if (!abort.signal.aborted) failure = { error };
			}
		);
		return () => abort.abort();
	});

	/** The shared states: idle (no place), the lookup's error, loading. */
	const shared = $derived.by<QueryState | null>(() => {
		if (failure !== null) return { status: "error", error: failure.error };
		if (!tract) return { status: "loading" };
		if (tract.kind === "no-place") return { status: "idle" };
		return null;
	});

	function choose(): void {
		openPlacePicker({ widgetId: widget.id });
	}
</script>

{#snippet none()}{/snippet}

{#snippet placeNote(text: string)}
	<div class="flex h-full flex-col items-center justify-center gap-2 px-2 text-center">
		<p class="text-muted-foreground text-sm">{text}</p>
		{#if editable}
			<Button size="sm" variant="outline" onclick={choose}>{m.hpi_profile_change_place()}</Button>
		{/if}
	</div>
{/snippet}

{#if shared}
	<WidgetState state={shared} {widget} onretry={() => tries++} onchoose={choose} children={none} />
{:else if tract?.kind === "area"}
	{@render placeNote(m.hpi_profile_area_note())}
{:else if tract?.kind === "outside"}
	{@render placeNote(m.hpi_profile_outside_note())}
{:else if tract?.kind === "tract"}
	<div data-profile-tract={tract.code} class="h-full"></div>
{/if}
