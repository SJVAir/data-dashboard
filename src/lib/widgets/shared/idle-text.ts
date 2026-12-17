import { m } from "$lib/paraglide/messages.js";
import type { ChartEmpty } from "./input";

/**
 * What a Chart or Table's idle state says for `empty` (`chartInput`); undefined: the general one.
 * `inPreview`: the Data Portal's preview, which names its own What section.
 */
export function idleText(empty: ChartEmpty | undefined, inPreview: boolean): string | undefined {
	if (empty === "add-layers") {
		return inPreview ? m.widget_empty_add_layers_preview() : m.widget_empty_add_layers();
	}
	if (empty === "add-where-or-monitors") return m.widget_empty_add_where_or_monitors();
	return undefined;
}

/**
 * Whether a Chart or Table's idle state offers "Choose a place": not when it has nothing to show
 * (`add-layers`), which a place can't fix (as the Map's empty state, it says where to choose data).
 */
export function offersChoosePlace(empty: ChartEmpty | undefined): boolean {
	return empty !== "add-layers";
}
