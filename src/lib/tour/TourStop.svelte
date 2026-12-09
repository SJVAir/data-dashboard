<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { untrack } from "svelte";
	import { prefersReducedMotion } from "svelte/motion";
	import { MediaQuery } from "svelte/reactivity";
	import { announce } from "$lib/a11y/announcer.svelte";
	import { Button } from "$lib/components/ui/button";
	import * as Popover from "$lib/components/ui/popover";
	import { formatNumber } from "$lib/format";
	import { PHONE_QUERY } from "$lib/layout/config";
	import { toNoteBlocks } from "$lib/notes/markdown";
	import { m } from "$lib/paraglide/messages.js";
	import NoteBlocks from "$lib/widgets/notes/NoteBlocks.svelte";
	import type { Stop, TourStatus } from "./engine";
	import { TOUR_GHOST as ghost, TOUR_LIGHT as light, TOUR_SURFACE } from "./brand";
	import { plainText } from "./plain-text";
	import TourBadge from "./TourBadge.svelte";

	/**
	 * One stop of a tour: a non-modal dialog pinned to its target (a bottom sheet on phones).
	 * `anchor` is the stop's target, or the Help button while paused (`stop` is then unused and
	 * may be null); with no anchor (paused, Help not found) it's a sheet on every width.
	 * `canBack` defaults to "not the first stop". `canNext` false (no later stop on this page
	 * applies) makes Next read Done, which ends the tour, so there's never a Next that does
	 * nothing. `restored`: this stop was shown before a wait (a dialog or fullscreen), so it
	 * doesn't scroll, take focus or announce again.
	 */
	let {
		stop,
		anchor,
		status,
		canBack,
		canNext = true,
		restored = false,
		onnext,
		onback,
		onend,
		onresume,
		onshowme,
		onnotnow,
		ontryagain
	}: {
		stop: Stop | null;
		anchor: HTMLElement | null;
		status: TourStatus;
		canBack?: boolean;
		canNext?: boolean;
		restored?: boolean;
		onnext: () => void;
		onback: () => void;
		onend: () => void;
		onresume: () => void;
		onshowme: () => void;
		onnotnow: () => void;
		ontryagain: () => void;
	} = $props();

	const uid = $props.id();
	const headingId = `${uid}-heading`;
	const bodyId = `${uid}-body`;

	const phone = new MediaQuery(PHONE_QUERY);
	const paused = $derived(status === "paused" || stop === null);
	const shown = $derived(paused ? null : stop);
	const blocks = $derived(shown ? toNoteBlocks(shown.body) : []);
	const back = $derived(canBack ?? (shown ? shown.step > 1 : false));
	/**
	 * Waiting stops, and the new widget's stops (the add flow already focused the widget), leave
	 * focus on the target and describe it instead of taking focus.
	 */
	const describes = $derived(!!shown && (shown.waits || shown.target === "added-widget"));
	/** Changes when another stop (or the paused state) shows. */
	const key = $derived(paused ? "paused" : `${shown!.id}:${shown!.step}`);

	let heading = $state<HTMLElement | null>(null);

	// The target is ringed (and, when described, gets the stop's body as its description) while
	// the stop shows. The paused state's Help button isn't a target.
	$effect(() => {
		const el = anchor;
		if (paused || !el) return;
		const describe = describes;
		el.setAttribute("data-tour-active", "");
		const previous = el.getAttribute("aria-describedby");
		if (describe) el.setAttribute("aria-describedby", previous ? `${previous} ${bodyId}` : bodyId);
		return () => {
			el.removeAttribute("data-tour-active");
			if (!describe) return;
			if (previous === null) el.removeAttribute("aria-describedby");
			else el.setAttribute("aria-describedby", previous);
		};
	});

	// Scrolls the target into view once per stop. On a phone it goes above the sheet: the sheet's
	// height is the target's scroll margin while it scrolls, and a spacer as tall as the sheet ends
	// the page, so a target at the very bottom can still scroll clear of it. A target in a bar stuck
	// to the bottom of the screen (the Data Portal's action bar) sits under the sheet wherever the
	// page is, except at its end, above the spacer: the page scrolls to its end for it.
	let sheetHeight = $state(0);
	let scrolledFor: string | null = untrack(() => (restored ? key : null));
	$effect(() => {
		const k = key;
		const el = anchor;
		const onPhone = phone.current;
		const height = sheetHeight;
		if (!el || (onPhone && height === 0)) return;
		untrack(() => {
			if (scrolledFor === k) return;
			scrolledFor = k;
			const behavior = prefersReducedMotion.current ? "auto" : "smooth";
			if (!onPhone) {
				el.scrollIntoView({ block: "nearest", behavior });
				return;
			}
			if (stuckToBottom(el)) {
				window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
				return;
			}
			const margin = el.style.scrollMarginBottom;
			el.style.scrollMarginBottom = `${height}px`;
			el.scrollIntoView({ block: "center", behavior });
			el.style.scrollMarginBottom = margin;
		});
	});

	/**
	 * Whether the element, or a container of it, is sticky or fixed to the bottom of the screen
	 * (scrolling won't lift it above the sheet). A top bar stuck to the top shows anyway.
	 */
	function stuckToBottom(el: HTMLElement): boolean {
		for (let at: HTMLElement | null = el; at; at = at.parentElement) {
			const style = getComputedStyle(at);
			const pinned = style.position === "sticky" || style.position === "fixed";
			if (pinned && style.bottom !== "auto") return true;
		}
		return false;
	}

	// Focus once per stop: an explaining stop focuses its heading; a describing stop focuses the
	// target (unless focus is already in it) and is announced once.
	let focusedFor: string | null = untrack(() => (restored ? key : null));
	$effect(() => {
		const k = key;
		const h = heading;
		const el = anchor;
		if (describes ? !el : !h) return;
		untrack(() => {
			if (focusedFor === k) return;
			focusedFor = k;
			if (!describes) {
				h!.focus({ preventScroll: true });
				return;
			}
			if (shown!.waits && !el!.contains(document.activeElement)) el!.focus({ preventScroll: true });
			announce(m.tour_announce({ title: shown!.title, body: plainText(shown!.body) }));
		});
	});

	const keep = (event: Event) => event.preventDefault();
	// One primary action per stop, light (Next, Done, Resume, Show me); the rest (Back, End tour,
	// Not now, Try again) are ghosts on the fill.
</script>

{#snippet content()}
	<div class="flex items-center gap-2.5">
		<TourBadge />
		<h2
			id={headingId}
			bind:this={heading}
			tabindex="-1"
			class="text-base font-semibold outline-hidden"
		>
			{paused ? m.tour_paused() : shown!.title}
		</h2>
	</div>
	{#if shown}
		<!-- Links in a body take the fill's foreground (NoteBlocks colors them for a card). -->
		<div id={bodyId} class="[&_a]:text-primary-foreground flex flex-col gap-2">
			<NoteBlocks {blocks} />
			{#if shown.buttons === "chapter2-offer"}
				<p>{m.tour_chapter2_offer()}</p>
			{/if}
		</div>
		<p class="text-xs">
			{m.tour_step_count({ n: formatNumber(shown.step), total: formatNumber(shown.total) })}
		</p>
	{/if}
	<div class="flex flex-wrap items-center justify-end gap-2">
		<Button variant="ghost" size="sm" class="{ghost} me-auto" onclick={onend}>{m.tour_end()}</Button
		>
		{#if paused}
			<Button size="sm" class={light} onclick={onresume}>{m.tour_resume()}</Button>
		{:else if shown!.buttons === "chapter2-offer"}
			{#if back}
				<Button variant="ghost" size="sm" class={ghost} onclick={onback}>{m.tour_back()}</Button>
			{/if}
			<Button variant="ghost" size="sm" class={ghost} onclick={onnotnow}>{m.tour_not_now()}</Button>
			<Button size="sm" class={light} onclick={onshowme}>{m.tour_show_me()}</Button>
		{:else if shown!.buttons === "direct-added"}
			<Button variant="ghost" size="sm" class={ghost} onclick={ontryagain}>
				{m.tour_try_again()}
			</Button>
			<Button size="sm" class={light} onclick={onnext}>{m.tour_done()}</Button>
		{:else}
			{#if back}
				<Button variant="ghost" size="sm" class={ghost} onclick={onback}>{m.tour_back()}</Button>
			{/if}
			{#if !shown!.waits}
				<Button size="sm" class={light} onclick={onnext}>
					{shown!.buttons === "done" || !canNext ? m.tour_done() : m.tour_next()}
				</Button>
			{/if}
		{/if}
	</div>
{/snippet}

<!-- Not modal (no aria-modal, no focus trap, no overlay): the page stays usable, since chapter 2
needs the person to press real controls. Outside clicks don't close it; Escape is the runner's (this
layer only defers to any other menu or dialog, so they take Escape first). -->
{#if phone.current || !anchor}
	<div aria-hidden="true" data-tour-spacer style:height="{sheetHeight}px"></div>
	<div
		bind:offsetHeight={sheetHeight}
		role="dialog"
		aria-labelledby={headingId}
		data-tour-stop
		class="{TOUR_SURFACE} fixed inset-x-0 bottom-0 z-50 flex flex-col gap-2.5 rounded-t-lg p-4 pb-[max(--spacing(4),env(safe-area-inset-bottom))] text-sm"
	>
		{@render content()}
	</div>
{:else}
	<Popover.Root open={true}>
		<Popover.Content
			customAnchor={anchor!}
			trapFocus={false}
			interactOutsideBehavior="ignore"
			escapeKeydownBehavior="defer-otherwise-ignore"
			onOpenAutoFocus={keep}
			onCloseAutoFocus={keep}
			role="dialog"
			aria-labelledby={headingId}
			data-tour-stop
			side="bottom"
			collisionPadding={8}
			sideOffset={8}
			class="{TOUR_SURFACE} w-80 motion-reduce:animate-none"
		>
			{@render content()}
			<!-- The arrow takes the colour of the edge it touches: below its target that's the top
			highlight edge; on other sides, the fill. -->
			<PopoverPrimitive.Arrow class="text-primary in-data-[side=bottom]:text-highlight" />
		</Popover.Content>
	</Popover.Root>
{/if}

<style>
	/* The ring on the stop's target: the focus-ring token, no overlay. Doubled for specificity
	over the target's own outline utilities. */
	:global([data-tour-active][data-tour-active]) {
		outline: 3px solid var(--color-ring);
		outline-offset: 3px;
	}
</style>
