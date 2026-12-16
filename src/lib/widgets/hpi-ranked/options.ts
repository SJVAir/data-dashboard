import { z } from "$lib/zod";

/** Ranked tracts' options: only the "least healthy quarter" switch, stored only when on. */
export const RankedOptionsSchema = z.strictObject({
	leastHealthyOnly: z.literal(true).optional()
});

/** The saved options as the widget reads them; invalid or missing options are all off. */
export function rankedOptions(options: unknown): { leastHealthyOnly: boolean } {
	const parsed = RankedOptionsSchema.safeParse(options);
	return { leastHealthyOnly: parsed.success && parsed.data.leastHealthyOnly === true };
}
