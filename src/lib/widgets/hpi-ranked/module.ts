import type { WidgetModule } from "../registry";
import RankedWidget from "./RankedWidget.svelte";

/** Ranked tracts' lazily loaded code. */
export const component: WidgetModule["component"] = RankedWidget;
