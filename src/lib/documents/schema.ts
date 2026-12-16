import { ChosenPlaceSchema, WidgetDataConfigSchema, hasDefaultPlace } from "$lib/data/schema";
import { ThresholdsSchema } from "$lib/thresholds/schema";
import { GRID_COLUMNS, MAX_HEIGHT, MAX_ROW } from "$lib/layout/config";
import { NOTE_TYPE, NoteOptionsSchema } from "$lib/notes/options";
import { HPI_RANKED_TYPE } from "$lib/widgets/hpi-types";
import { RankedOptionsSchema } from "$lib/widgets/hpi-ranked/options";
import { MAP_TYPE, MapOptionsSchema } from "$lib/widgets/map/options";
import { z } from "$lib/zod";

export { GRID_COLUMNS };

export const CURRENT_SCHEMA_VERSION = 1;
export const NAME_MAX = 100;

export const RectSchema = z
	.object({
		x: z.number().int().min(0),
		y: z.number().int().min(0).max(MAX_ROW),
		w: z.number().int().min(1),
		h: z.number().int().min(1).max(MAX_HEIGHT)
	})
	.refine((r) => r.x + r.w <= GRID_COLUMNS, { message: "Rect exceeds the grid width" });
export type Rect = z.infer<typeof RectSchema>;

export const WidgetInstanceSchema = z.object({
	id: z.string().min(1),
	type: z.string().min(1),
	title: z.string().max(NAME_MAX).nullable(),
	rect: RectSchema,
	minimized: z.object({ order: z.number().int().min(0) }).optional(),
	data: WidgetDataConfigSchema,
	options: z.record(z.string(), z.unknown()).optional(),
	thresholds: ThresholdsSchema.optional()
});
export type WidgetInstance = z.infer<typeof WidgetInstanceSchema>;

/**
 * Whether `options` are valid for a widget of `type`: a Note's must parse (they're required), a
 * Map's must parse when present, and other types' aren't checked here.
 */
export function widgetOptionsValid(type: string, options: unknown): boolean {
	if (type === NOTE_TYPE) return NoteOptionsSchema.safeParse(options).success;
	if (type === MAP_TYPE)
		return options === undefined || MapOptionsSchema.safeParse(options).success;
	if (type === HPI_RANKED_TYPE)
		return options === undefined || RankedOptionsSchema.safeParse(options).success;
	return true;
}

/** The issue message for a type whose options are invalid (a Map's is the fallback). */
const OPTIONS_ISSUE: Record<string, string> = {
	[NOTE_TYPE]: "Invalid note options",
	[HPI_RANKED_TYPE]: "Invalid ranked tracts options"
};

export const DashboardBodySchema = z
	.object({
		widgets: z.array(WidgetInstanceSchema),
		defaultCollectionId: z.string().optional(),
		/**
		 * The "Change place" bar's place: the starter's chosen place, kept on copies of it.
		 * `closed`: hidden for good on this dashboard (only `true` is stored; copies drop it).
		 */
		placeBar: z.object({ place: ChosenPlaceSchema, closed: z.literal(true).optional() }).optional()
	})
	.refine((b) => new Set(b.widgets.map((w) => w.id)).size === b.widgets.length, {
		message: "Widget ids must be unique"
	})
	.superRefine((b, ctx) => {
		b.widgets.forEach((w, i) => {
			if (!widgetOptionsValid(w.type, w.options))
				ctx.addIssue({
					code: "custom",
					message: OPTIONS_ISSUE[w.type] ?? "Invalid map options",
					path: ["widgets", i, "options"]
				});
		});
	});
export type DashboardBody = z.infer<typeof DashboardBodySchema>;

function dashboardSchema(allowDefaultPlace: boolean) {
	return z.object({
		kind: z.literal("dashboard"),
		schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
		id: z.string().min(1).max(64),
		name: z.string().max(NAME_MAX).nullable(),
		copiedFrom: z.string().optional(),
		deletedAt: z.iso.datetime().optional(),
		version: z.number().int().min(0),
		createdAt: z.iso.datetime(),
		updatedAt: z.iso.datetime(),
		body: allowDefaultPlace
			? DashboardBodySchema
			: DashboardBodySchema.refine((b) => !b.widgets.some((w) => hasDefaultPlace(w.data)), {
					message: "default-place is only allowed in the built-in starter"
				})
	});
}

/** Every stored or incoming document: `default-place` is rejected. */
export const DashboardSchema = dashboardSchema(false);
/** The built-in starter, which may use `default-place`. */
export const StarterDashboardSchema = dashboardSchema(true);
export type Dashboard = z.infer<typeof DashboardSchema>;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Cut to at most `max` UTF-16 units, keeping whole grapheme clusters. */
function cutGraphemes(text: string, max: number): string {
	if (text.length <= max) return text;
	let length = 0;
	for (const { segment } of graphemes.segment(text)) {
		if (length + segment.length > max) break;
		length += segment.length;
	}
	return text.slice(0, length);
}

/** Trim, cut to NAME_MAX on a grapheme boundary, and map empty to null (a generated name). */
export function normalizeName(input: string): string | null {
	const name = cutGraphemes(input.trim(), NAME_MAX).trim();
	return name === "" ? null : name;
}
