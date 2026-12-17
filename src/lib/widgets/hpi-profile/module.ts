import type { WidgetModule } from "../registry";
import ProfileWidget from "./ProfileWidget.svelte";

/** The Neighborhood profile's lazily loaded code. */
export const component: WidgetModule["component"] = ProfileWidget;
