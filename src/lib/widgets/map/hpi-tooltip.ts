import { createRawSnippet, mount, unmount, type Snippet } from "svelte";
import type { FeatureListItem } from "@sjvair/map-sdk";
import type { HPIMeta } from "@sjvair/sdk";
import type { HPIProps, HPITractInfo } from "./data/hpi-block.svelte";
import HPITractCard from "./HPITractCard.svelte";

/** What the tract card reads, each reactively. */
export type HPITooltipContext = {
	/** A tract's card figures by code; undefined until loaded. */
	tract: (code: string) => HPITractInfo | undefined;
	meta: () => HPIMeta | null;
	/** The shaded field's id. */
	field: () => string;
	/** A field's catalog label and units. */
	label: (id: string) => { label: string; units?: string } | undefined;
};

/** A tract's card, as the shapes plugin's tooltip snippet. */
export type HPITooltip = (
	item: FeatureListItem,
	props: HPIProps,
	interactive: boolean
) => Snippet | undefined;

/**
 * The tract cards as tooltip snippets (mounted outside the map's component tree). As
 * `useTooltips`: one tract in one form keeps one snippet while its card is mounted, so map-sdk
 * asking again (Tab into the pinned card, a refetch) doesn't mount it afresh and drop focus; the
 * card reads the tract's latest figures from `context` by code. `interactive` is false for the
 * hover tooltip, which takes no pointer or focus.
 */
export function hpiTooltips(context: HPITooltipContext): HPITooltip {
	const made = new Map<string, Snippet>();
	return (_item, props, interactive) => {
		const code = props.code;
		const key = `${code}|${interactive}`;
		const known = made.get(key);
		if (known) return known;
		// The card shows nothing until the figures are loaded.
		if (!context.tract(code) || !context.meta()) return undefined;
		let last = context.tract(code)!;
		const latest = () => {
			const now = context.tract(code);
			if (now) last = now;
			return last;
		};
		let mounted = 0;
		const snippet = createRawSnippet(() => ({
			render: () => "<div></div>",
			setup(target) {
				mounted++;
				made.set(key, snippet);
				const card = mount(HPITractCard, {
					target,
					props: {
						get info() {
							return latest();
						},
						get meta() {
							return context.meta()!;
						},
						get field() {
							return context.field();
						},
						label: (id: string) => context.label(id),
						interactive
					}
				});
				return () => {
					void unmount(card);
					if (--mounted === 0 && made.get(key) === snippet) made.delete(key);
				};
			}
		}));
		return snippet;
	};
}
