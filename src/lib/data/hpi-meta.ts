import {
	getHPIMeta,
	getHPITract,
	getHPIValues,
	type HPIField,
	type HPIMeta,
	type HPITract,
	type HPIValues,
	type Scale
} from "@sjvair/sdk";
import { untilAborted } from "./metadata";

/** The scale ref entry type for the outline of the least healthy 25% of tracts. */
export const HPI_OUTLINE = "outline";

let meta: Promise<HPIMeta> | undefined;
/** Each field's values for every tract, fetched this page, by field. */
const values = new Map<string, Promise<HPIValues>>();
/** Each tract's record fetched this page, by census code (`null`: the server has none). */
const tracts = new Map<string, Promise<HPITract | null>>();

/** Forgets the remembered meta and values (for tests). */
export function resetHpiMeta(): void {
	meta = undefined;
	values.clear();
	tracts.clear();
}

/**
 * The server's Healthy Places Index meta (fields, scales, outline, texts, groups, attribution),
 * fetched once for the session; a failure is forgotten so the next call retries. The shared
 * request carries no caller's signal, so one caller's abort rejects only that caller.
 */
export function hpiMeta(signal?: AbortSignal): Promise<HPIMeta> {
	if (!meta) {
		const request = getHPIMeta();
		meta = request;
		request.catch(() => {
			if (meta === request) meta = undefined;
		});
	}
	return untilAborted(meta, signal);
}

/** A field's scale (`"outline"` is the least-healthy outline's); `null` when the meta has none. */
export function hpiScale(meta: HPIMeta, field: string): Scale | null {
	if (field === HPI_OUTLINE) return meta.outline ?? null;
	return Object.hasOwn(meta.scales, field) ? (meta.scales as Record<string, Scale>)[field] : null;
}

/**
 * One field's values for every tract, fetched once per field for the page (the data is static);
 * a failure is forgotten so the next call retries. A caller's abort rejects only that caller.
 */
export function hpiValues(field: string, signal?: AbortSignal): Promise<HPIValues> {
	let request = values.get(field);
	if (!request) {
		const made = getHPIValues(field as HPIField);
		made.catch(() => {
			if (values.get(field) === made) values.delete(field);
		});
		values.set(field, made);
		request = made;
	}
	return untilAborted(request, signal);
}

/** Whether a failed request was the server's 404 (the SDK's `APIError` carries the response). */
function isNotFound(fault: unknown): boolean {
	const cause = (fault as { cause?: { result?: { status?: number } } } | null)?.cause;
	return cause?.result?.status === 404;
}

/**
 * One tract's record, fetched once per code for the page; a code the server has no record for
 * (a 404, such as a 2010 tract) is `null`. Any other failure is forgotten so the next call
 * retries. A caller's abort rejects only that caller.
 */
export function hpiTract(code: string, signal?: AbortSignal): Promise<HPITract | null> {
	let request = tracts.get(code);
	if (!request) {
		const made = getHPITract(code).catch((error: unknown) => {
			if (isNotFound(error)) return null;
			if (tracts.get(code) === made) tracts.delete(code);
			throw error;
		});
		made.catch(() => {});
		tracts.set(code, made);
		request = made;
	}
	return untilAborted(request, signal);
}
