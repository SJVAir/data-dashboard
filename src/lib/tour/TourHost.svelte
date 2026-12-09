<script lang="ts">
	import { SvelteSet } from "svelte/reactivity";
	import { onMount, tick, untrack, type Component } from "svelte";
	import { announce } from "$lib/a11y/announcer.svelte";
	import { fullscreenOpen } from "$lib/layout/fullscreen-view.svelte";
	import { m } from "$lib/paraglide/messages.js";
	import { useApp } from "$lib/store/app.svelte";
	import type { TourFlags } from "$lib/platform/types";
	import { isActive, route } from "../../router";
	import type { FlowId } from "./engine";
	import { markAnswered, markShown, shouldOffer, type OfferKind } from "./flags";
	import {
		countVisit,
		forgetOfferVisits,
		wasCounted,
		endTour,
		loadRunner,
		startTour,
		tourState
	} from "./launch.svelte";
	import { onTour } from "./signals";
	import { targetSelector } from "./targets";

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
	/** How long Help stays ringed after an offer is dismissed. */
	const RING_MS = 2000;
	type Runner = typeof import("./TourRunner.svelte").default;

	/**
	 * The flags, held reactive. Every write goes through `writeFlags`, which changes what's stored
	 * now (another tab, the runner, or Clear browser data may have changed it since); a tour re-reads
	 * them when it ends, and so does a reset.
	 */
	const app = useApp();
	const { tour } = app.platform;
	let flags = $state.raw(tour.read());
	function writeFlags(change: (stored: TourFlags) => TourFlags): void {
		const next = change(tour.read());
		tour.write(next);
		flags = next;
	}

	/** Kinds the person answered (or a tour of them ended) on this page load. */
	const settled = new SvelteSet<OfferKind>();
	/**
	 * Whether `kind` may be offered: it is until answered or shown 3 times. The visit that makes it
	 * the third still shows its card (counting it marks the flag answered).
	 */
	function eligible(kind: OfferKind): boolean {
		return !settled.has(kind) && (shouldOffer(flags, kind) || wasCounted(kind));
	}

	let painted = $state(false);
	/** A toast is on screen: a card waits for it to go before showing (once shown, it stays, and
	 * toasts stack above it). */
	let toastUp = $state(false);
	/** A dialog is open: the card waits, and hides while one is up. */
	let dialogUp = $state(false);
	/** Where the person was when Make a copy finished; the copy offer waits until they leave. */
	let copyFrom = $state<string | null>(null);
	let Card = $state.raw<Component<CardProps> | null>(null);
	let Runner = $state.raw<Runner | null>(null);

	/** A share link that loaded (its heading is on the page), not one that failed or is loading. */
	let sharedShown = $state(false);

	function dashboardRoute(): boolean {
		return isActive("/") || isActive("/dashboards/:id");
	}

	/** A dashboard the person can edit is showing: not a not-found page, not a read-only one. */
	function editableDashboard(): boolean {
		const session = app.current.session;
		return dashboardRoute() && !!session && !session.readOnly;
	}

	/** The offer this page could make now (before the waiting rules), or null. */
	const candidate = $derived.by((): OfferKind | null => {
		const pathname = route.pathname;
		if (!painted) return null;
		if (copyFrom !== null && pathname !== copyFrom && dashboardRoute()) {
			return editableDashboard() && !flags.chapter2Done && eligible("copyOffer")
				? "copyOffer"
				: null;
		}
		if (editableDashboard() || (isActive("/shared/:token") && sharedShown)) {
			return eligible("dashboardOffer") ? "dashboardOffer" : null;
		}
		if (
			isActive("/data") ||
			isActive("/dashboards/:id/widgets/new") ||
			isActive("/dashboards/:id/widgets/:widgetId/edit")
		) {
			return eligible("portalOffer") ? "portalOffer" : null;
		}
		return null;
	});

	const wanted = $derived.by(() => {
		if (tourState.running !== null || dialogUp || fullscreenOpen() || !candidate) return null;
		// A toast holds back a card that isn't showing yet, never one already on screen.
		if (toastUp && untrack(() => tourState.offer) !== candidate) return null;
		return candidate;
	});

	// Show or hide the card.
	$effect(() => {
		const kind = wanted;
		untrack(() => {
			tourState.offer = kind;
		});
	});

	// The first time a kind's card is on screen this page load: count the visit and announce it
	// (once; it isn't announced again when it comes back after a toast, dialog or fullscreen).
	$effect(() => {
		const kind = tourState.offer;
		if (!Card || !kind || !copy) return;
		const text = m.tour_offer_announce({ heading: copy.heading, body: copy.body });
		untrack(() => {
			if (!countVisit(kind)) return;
			writeFlags((stored) => markShown(stored, kind));
			announce(text);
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
		writeFlags((stored) => markAnswered(stored, kind));
		settled.add(kind);
		if (kind === "copyOffer") copyFrom = null;
		tourState.offer = null;
	}

	/** No thanks or the close button: answer it, and show where the tour lives (Help), once. */
	let ringTimer: ReturnType<typeof setTimeout> | undefined;
	function dismiss(kind: OfferKind): void {
		answer(kind);
		// Off and on again (a tick apart), so a second dismissal within the window restarts the fade.
		tourState.helpRing = false;
		clearTimeout(ringTimer);
		void tick().then(() => {
			tourState.helpRing = true;
			clearTimeout(ringTimer);
			ringTimer = setTimeout(() => {
				tourState.helpRing = false;
			}, RING_MS);
		});
		announce(m.tour_offer_find_later({ help: m.help_menu() }));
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
		// The runner wrote its own flags (portal answered, chapter 2 done): take them in first.
		flags = tour.read();
		if (flow) {
			settled.add(
				flow === "portal" ? "portalOffer" : flow === "chapter2" ? "copyOffer" : "dashboardOffer"
			);
		}
		if (flow === "chapter1" || flow === "viewer") {
			writeFlags((stored) => markAnswered(stored, "dashboardOffer"));
		}
		endTour();
	}

	// This browser's data was cleared (no reload): start over, as a first visit would.
	let resets = untrack(() => app.resetCount);
	$effect(() => {
		if (app.resetCount === resets) return;
		resets = app.resetCount;
		untrack(() => {
			flags = tour.read();
			settled.clear();
			copyFrom = null;
			forgetOfferVisits();
		});
	});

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
					startLabel: m.tour_offer_start()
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

		return () => {
			cancelled = true;
			cancelAnimationFrame(frame);
			if (idle !== undefined) cancelIdleCallback(idle);
			clearTimeout(timer);
			offSignals();
		};
	});

	/** Some offer can still be made this page load (else the page needn't be watched). */
	const anyOffer = $derived(
		eligible("dashboardOffer") ||
			eligible("portalOffer") ||
			(!flags.chapter2Done && eligible("copyOffer"))
	);

	// Toasts and dialogs: wait until they're gone. A share link: wait until it has loaded. Watched
	// only while an offer can be made (Clear browser data starts it again).
	$effect(() => {
		if (!anyOffer) return;
		let checkFrame = 0;
		const check = () => {
			checkFrame = 0;
			toastUp = !!document.querySelector("[data-sonner-toast]");
			sharedShown = !!document.querySelector(targetSelector("shared-heading"));
			dialogUp = !!document.querySelector(
				'[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'
			);
		};
		const observer = new MutationObserver(() => {
			checkFrame ||= requestAnimationFrame(check);
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["data-state"]
		});
		check();
		return () => {
			observer.disconnect();
			clearTimeout(ringTimer);
			cancelAnimationFrame(checkFrame);
		};
	});
</script>

{#if Card && tourState.offer && copy}
	<Card
		{...copy}
		onstart={() => start(tourState.offer!)}
		ondismiss={() => dismiss(tourState.offer!)}
	/>
{/if}
{#if Runner && tourState.running}
	{#key tourState.run}
		<Runner flow={tourState.running} onend={() => finished(tourState.running)} />
	{/key}
{/if}
