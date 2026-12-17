<script lang="ts">
	import CircleQuestionMarkIcon from "@lucide/svelte/icons/circle-question-mark";
	import * as Popover from "$lib/components/ui/popover";

	let {
		label,
		text
	}: {
		/** The button's accessible name (e.g. "About data resolution"). */
		label: string;
		/** The help text, announced when it opens. */
		text: string;
	} = $props();

	let open = $state(false);
	let trigger = $state<HTMLElement | null>(null);
	let scroller = $state<HTMLElement | null>(null);
	/** Whether the text is taller than the popover can be, so it scrolls. */
	let overflows = $state(false);
	/** Whether focus is in the scrolling text (so closing puts it back on the button). */
	let inside = false;

	$effect(() => {
		const el = scroller;
		void text;
		if (!el) {
			overflows = false;
			return;
		}
		const measure = () => (overflows = el.scrollHeight > el.clientHeight + 1);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	});

	// Focus stays on the button when it opens: the text is announced by its live region, not by
	// moving focus.
	const keepFocus = (e: Event) => e.preventDefault();
	function returnFocus(e: Event): void {
		e.preventDefault();
		if (inside) trigger?.focus();
		inside = false;
	}

	const TABBABLE =
		'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	/**
	 * The tabbable element after the button in page order, outside the popover; inert ones (the
	 * rest of a dashboard while a widget is fullscreen) are skipped, as the browser's Tab skips them.
	 */
	function nextAfterTrigger(): HTMLElement | null {
		if (!trigger) return null;
		const all = [...document.querySelectorAll<HTMLElement>(TABBABLE)].filter(
			(el) =>
				el === trigger ||
				(!scroller?.contains(el) && !el.closest("[inert]") && el.getClientRects().length > 0)
		);
		return all[all.indexOf(trigger) + 1] ?? null;
	}

	// The popover is portalled, so the page's Tab order doesn't reach it: Tab from the button
	// moves into the scrolling text, Shift+Tab goes back, and Tab on leaves for whatever follows
	// the button (closing the popover).
	function onTriggerKeydown(e: KeyboardEvent): void {
		if (e.key !== "Tab" || e.shiftKey || !open || !overflows || !scroller) return;
		e.preventDefault();
		scroller.focus();
	}
	function onScrollerKeydown(e: KeyboardEvent): void {
		if (e.key !== "Tab") return;
		e.preventDefault();
		if (e.shiftKey) {
			inside = false;
			trigger?.focus();
			return;
		}
		const next = nextAfterTrigger();
		inside = false;
		open = false;
		next?.focus();
		// Nothing after the button, or it wouldn't take focus: back to the button, never <body>.
		if (!next || document.activeElement !== next) trigger?.focus();
	}
</script>

<!-- A toggletip: a real button; click, tap, Enter or Space toggles; hover also opens it (the
text stays while the pointer is over it); Escape or an outside click closes it. A long text
scrolls inside the popover, which never runs past the screen (bits-ui's available height); then
the text is a labelled region the keyboard reaches with Tab from the button and scrolls (WCAG
2.1.1), and Escape puts focus back on the button. -->
<!-- The live region is always rendered (empty until opened), so a screen reader announces the
text when it is set; the visible copy is aria-hidden so it isn't read twice. -->
<span class="inline-flex">
	<span role="status" class="sr-only">{open ? text : ""}</span>
	<Popover.Root bind:open>
		<Popover.Trigger
			bind:ref={trigger}
			openOnHover
			openDelay={300}
			closeDelay={300}
			aria-label={label}
			onkeydown={onTriggerKeydown}
			class="text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-ring inline-flex size-6 shrink-0 items-center justify-center rounded-full outline-hidden focus-visible:ring-2"
		>
			<CircleQuestionMarkIcon class="size-4" aria-hidden="true" />
		</Popover.Trigger>
		<Popover.Content
			class="max-h-(--bits-popover-content-available-height) w-64 overflow-hidden p-2 text-xs motion-reduce:animate-none"
			trapFocus={false}
			onOpenAutoFocus={keepFocus}
			onCloseAutoFocus={returnFocus}
		>
			<!-- A scrolling region is focusable so the keyboard can scroll it (WCAG 2.1.1, axe's
			scrollable-region-focusable); it is then a labelled region. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				bind:this={scroller}
				data-toggletip-text
				role={overflows ? "region" : undefined}
				aria-label={overflows ? label : undefined}
				tabindex={overflows ? 0 : undefined}
				onkeydown={onScrollerKeydown}
				onfocusin={() => (inside = true)}
				onfocusout={(e) => {
					// Focus left for somewhere else (a click on a field): closing mustn't take it back.
					if (!scroller?.contains(e.relatedTarget as Node | null)) inside = false;
				}}
				class="focus-visible:ring-ring min-h-0 overflow-y-auto rounded-sm outline-hidden focus-visible:ring-2"
			>
				<p aria-hidden="true" class="whitespace-pre-line">{text}</p>
			</div>
		</Popover.Content>
	</Popover.Root>
</span>
