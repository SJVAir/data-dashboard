/** The hooks the tour points at: a `data-tour` attribute on the real control. */
export type TargetId =
	| "dashboard-picker"
	| "place-bar-change"
	| "dashboard-menu"
	| "widget-menu"
	| "undo"
	| "help"
	| "add-widget"
	| "add-widget-menu"
	| "portal-heading"
	| "portal-when"
	| "portal-where"
	| "portal-where-section"
	| "portal-what"
	| "portal-preview"
	| "portal-add"
	| "portal-save"
	| "portal-download"
	| "shared-heading"
	| "make-copy"
	| "added-widget";

/**
 * The CSS selector for a target: `[data-tour="<id>"]`, or for "added-widget" the widget the last
 * add produced (`[data-tour-widget="<id>"]`). The first match in document order is the target.
 */
export function targetSelector(id: TargetId, env?: { addedWidgetId?: string }): string {
	if (id === "added-widget") {
		return `[data-tour-widget="${escapeAttribute(env?.addedWidgetId ?? "")}"]`;
	}
	return `[data-tour="${id}"]`;
}

/** Escapes a value for a double-quoted attribute selector (no DOM `CSS.escape` in plain TS). */
function escapeAttribute(value: string): string {
	return value.replace(/["\\]/g, "\\$&");
}
