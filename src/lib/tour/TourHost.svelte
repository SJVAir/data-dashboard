<script lang="ts">
	import { onMount, untrack, type Component } from "svelte";
	import { fullscreenOpen } from "$lib/layout/fullscreen-view.svelte";
	import { m } from "$lib/paraglide/messages.js";
	import { platform } from "$lib/platform";
	import { isActive, route } from "../../router";
	import type { FlowId } from "./engine";
	import { markAnswered, markShown, shouldOffer, type OfferKind } from "./flags";
	import { countVisit, endTour, loadRunner, startTour, tourState } from "./launch.svelte";
	import { onTour } from "./signals";

	/**
	 * Decides when to offer the tour, and mounts the runner while one runs. It never holds up
	 * someone who only came to check the air: it waits for the page to paint, stays away from
	 * toasts, dialogs and fullscreen, and asks once per page load. The card and the runner are
	 * lazy chunks; only this host is in the initial bundle.
	 */

	type CardProps = {
		heading: string;
		body: string;
		startLabel: string;
		onstart: () => void;
		ondismiss: () => void;
	};
	type Runner = typeof import("./TourRunner.svelte").default;

	let painted = $state(false);
	/** A toast or an open dialog is on screen. */
	let busy = $state(false);
	/** Where the person was when Make a copy finished; the copy offer waits until they leave. */
	let copyFrom = $state<string | null>(null);
	let Card = $state.raw<Component<CardProps> | null>(null);
	let Runner = $state.raw<Runner | null>(null);

	function dashboardRoute(): boolean {
		return isActive("/") || isActive("/dashboards/:id");
	}

	/** The offer this page could make now (before the waiting rules), or null. */
	const candidate = $derived.by((): OfferKind | null => {
		const pathname = route.pathname;
		if (!painted) return null;
		const flags = platform().tour.read();
		if (copyFrom !== null && pathname !== copyFrom && dashboardRoute()) {
			return !flags.chapter2Done && shouldOffer(flags, "copyOffer") ? "copyOffer" : null;
		}
		if (dashboardRoute() || isActive("/shared/:token")) {
			return shouldOffer(flags, "dashboardOffer") ? "dashboardOffer" : null;
		}
		if (
			isActive("/data") ||
			isActive("/dashboards/:id/widgets/new") ||
			isActive("/dashboards/:id/widgets/:widgetId/edit")
		) {
			return shouldOffer(flags, "portalOffer") ? "portalOffer" : null;
		}
		return null;
	});

	const wanted = $derived(
		tourState.running === null && !busy && !fullscreenOpen() ? candidate : null
	);

	// Show or hide the card; count the visit the first time a kind appears on this page load.
	$effect(() => {
		const kind = wanted;
		untrack(() => {
			if (kind === tourState.offer) return;
			if (kind && countVisit(kind)) {
				platform().tour.write(markShown(platform().tour.read(), kind));
			}
			tourState.offer = kind;
		});
	});

	// Load the card's chunk once an offer is wanted.
	$effect(() => {
		if (tourState.offer && !Card) {
			void import("./OfferCard.svelte").then((module) => {
				Card = module.default as Component<CardProps>;
			});
		}
	});

	// Load the runner's chunk when a tour starts.
	$effect(() => {
		if (tourState.running && !Runner) {
			void loadRunner().then((module) => {
				Runner = module.default;
			});
		}
	});

	function answer(kind: OfferKind): void {
		platform().tour.write(markAnswered(platform().tour.read(), kind));
		if (kind === "copyOffer") copyFrom = null;
		tourState.offer = null;
	}

	function start(kind: OfferKind): void {
		answer(kind);
		const flow: FlowId =
			kind === "portalOffer"
				? "portal"
				: kind === "copyOffer"
					? "chapter2"
					: isActive("/shared/:token")
						? "viewer"
						: "chapter1";
		startTour(flow);
	}

	function finished(flow: FlowId | null): void {
		if (flow === "chapter1" || flow === "viewer") {
			platform().tour.write(markAnswered(platform().tour.read(), "dashboardOffer"));
		}
		endTour();
	}

	const copy = $derived.by(() => {
		switch (tourState.offer) {
			case "portalOffer":
				return {
					heading: m.tour_offer_portal_heading(),
					body: m.tour_offer_portal_body(),
					startLabel: m.tour_offer_look()
				};
			case "copyOffer":
				return {
					heading: m.tour_offer_copy_heading(),
					body: m.tour_offer_copy_body(),
					startLabel: m.tour_offer_start()
				};
			case "dashboardOffer":
				return {
					heading: m.tour_offer_heading(),
					body: isActive("/shared/:token") ? m.tour_offer_viewer_body() : m.tour_offer_body(),
					startLabel: isActive("/shared/:token") ? m.tour_offer_look() : m.tour_offer_start()
				};
			default:
				return null;
		}
	});

	onMount(() => {
		// The route's content has painted after two frames; then wait for idle (Safari has no
		// requestIdleCallback).
		let cancelled = false;
		let idle: number | undefined;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const ready = () => {
			if (!cancelled) painted = true;
		};
		const frame = requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				if (typeof requestIdleCallback === "function") {
					idle = requestIdleCallback(ready, { timeout: 2000 });
				} else {
					timer = setTimeout(ready, 1);
				}
			})
		);

		const offSignals = onTour((event) => {
			if (event.kind === "copy-made") copyFrom = untrack(() => route.pathname);
		});

		// Toasts and dialogs: wait until they're gone.
		const check = () => {
			busy = !!document.querySelector(
				'[data-sonner-toast], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'
			);
		};
		const observer = new MutationObserver(check);
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["data-state"]
		});
		check();

		return () => {
			cancelled = true;
			cancelAnimationFrame(frame);
			if (idle !== undefined) cancelIdleCallback(idle);
			clearTimeout(timer);
			offSignals();
			observer.disconnect();
		};
	});
</script>

{#if Card && tourState.offer && copy}
	<Card
		{...copy}
		onstart={() => start(tourState.offer!)}
		ondismiss={() => answer(tourState.offer!)}
	/>
{/if}
{#if Runner && tourState.running}
	{#key tourState.run}
		<Runner flow={tourState.running} onend={() => finished(tourState.running)} />
	{/key}
{/if}
