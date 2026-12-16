import { untrack } from "svelte";
import {
	encodeRef,
	type DataSource,
	type DataStatus,
	type MapFeatureProperties,
	type ScaleRef
} from "@sjvair/map-sdk/data";
import type { HPIMeta, HPITractValue, HPIValues, RegionFeature } from "@sjvair/sdk";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { getMetadata, getResolvers } from "$lib/data";
import { HPI_OUTLINE, hpiMeta, hpiValues } from "$lib/data/hpi-meta";
import { formatNumber, formatValue } from "$lib/format";
import { m } from "$lib/paraglide/messages.js";
import { directoryFor } from "$lib/places/host";
import { HPI } from "../options";
import { regionTypeShapes } from "../regions";

/** The overall score's field: its values carry each tract's quartile and least-healthy flag. */
export const HPI_SCORE = "hpi-score";
/** Life expectancy's field, for the tract card. */
export const HPI_LIFE_EXPECTANCY = "hpi-life-expectancy";
/** The field value that shades nothing (the outline alone). */
export const HPI_NONE = "none";

const TRACT = "tract";

/** What the HPI block reads from the widget, each time it runs. */
export type HPIBlockInput = {
	/** Whether HPI loads: the tile has the layer, shows it, and a map is drawn. */
	on: boolean;
	/** The field shaded, or `"none"` (the outline alone). */
	field: string;
	/** Whether the least healthy 25% of tracts are outlined. */
	outline: boolean;
	/** The field's units (the catalog's), for a number field's value text. */
	units?: string;
};

export type HPIState = "loading" | "ready" | "error";

/** A shaded tract's properties: its figure (or none, with the server's reason). */
export type HPIProps = MapFeatureProperties & {
	code: string;
	value: number | null;
	/** Why it has no figure (the server's text); only on a tract with none. */
	detail?: string;
	/** Its figure in words (the percentile, `texts.percentile`); only on a tract with one. */
	valueText?: string;
};

/** What the tract card shows of a tract, from the loaded values. */
export type HPITractInfo = {
	name: string;
	/** The shaded field's value and percentile; both null with no field shaded. */
	field: { value: number | null; percentile: number | null };
	score: {
		percentile: number | null;
		quartile: 1 | 2 | 3 | 4 | null;
		least_healthy: boolean | null;
	};
	leb: { value: number | null };
	/** Whether HPI scores the tract. */
	scored: boolean;
	/** Whether HPI has a row for the tract at all (false: the server's `not_covered`). */
	covered: boolean;
};

/** Where the block's meta, values, tracts and names come from (stubbed in tests). */
export type HPIDeps = {
	meta(signal?: AbortSignal): Promise<HPIMeta>;
	values(field: string, signal?: AbortSignal): Promise<HPIValues>;
	shapes(signal?: AbortSignal): Promise<RegionFeature[]>;
	names(signal?: AbortSignal): Promise<(region: { type: string; name: string }) => string>;
};

const appDeps: HPIDeps = {
	meta: hpiMeta,
	values: hpiValues,
	shapes: (signal) => regionTypeShapes(TRACT, signal),
	names: (signal) => directoryFor(getMetadata(), getResolvers().regions).regionNamer(signal)
};

/** Everything loaded for one field. */
type Held = {
	field: string;
	meta: HPIMeta;
	shapes: RegionFeature[];
	name: (region: { type: string; name: string }) => string;
	score: HPIValues;
	leb: HPIValues;
	/** The shaded field's values; null with no field shaded. */
	values: HPIValues | null;
};

/** One ScaleRef per field, so map-sdk matches a resolved scale to its source by identity. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a cache, never rendered
const scaleRefs = new Map<string, ScaleRef>();
function hpiScaleRef(entryType: string): ScaleRef {
	let ref = scaleRefs.get(entryType);
	if (!ref) {
		ref = { dataset: HPI, entryType };
		scaleRefs.set(entryType, ref);
	}
	return ref;
}

const collection = <P>(features: Feature<Geometry, P>[]): FeatureCollection<Geometry, P> => ({
	type: "FeatureCollection",
	features
});

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

/** A 0–1 percentile in the server's words ("Healthier conditions than 35% of …"). */
export function percentileText(meta: HPIMeta, percentile: number): string {
	const percent = formatNumber(percentile, { style: "percent", maximumFractionDigits: 0 });
	return meta.texts.percentile.replace("{percent}", percent);
}

/**
 * A field's value in words, as HPI meta's `format` and `precision` say: a share (0–1) as a percent
 * ("42%"), a number with the catalog's units ("4,254 people"), or dollars.
 */
export function valueText(
	info: { format: "percent" | "number" | "currency"; precision: number } | undefined,
	value: number,
	units: string
): string {
	const precision = info?.precision ?? 0;
	const digits = { minimumFractionDigits: precision, maximumFractionDigits: precision };
	if (info?.format === "percent") return formatNumber(value, { style: "percent", ...digits });
	if (info?.format === "currency")
		return formatNumber(value, { style: "currency", currency: "USD", ...digits });
	const number = formatValue(value, precision);
	return units ? m.map_hpi_value({ value: number, units }) : number;
}

/**
 * A tract's name as HPI's rows give it ("Census Tract 1, Fresno County"), else as the regions
 * name it (a tract HPI has no row for).
 */
function tractName(
	held: Pick<Held, "name" | "score" | "leb" | "values">,
	code: string,
	shape: RegionFeature | undefined
): string | undefined {
	for (const values of [held.values, held.score, held.leb]) {
		if (values && Object.hasOwn(values.tracts, code)) return values.tracts[code].name;
	}
	return shape ? held.name({ type: TRACT, name: shape.properties.name }) : undefined;
}

/**
 * The shaded tracts: every current tract with a code, ref `region:tract:<code>`, its figure the
 * field's percentile (a context field's value, which has none), or none with the server's reason:
 * no row (`not_covered`), not scored (`not_scored`), or scored with the field blank (`no_value`).
 */
export function shadingFeatures(
	held: Pick<Held, "meta" | "shapes" | "name" | "values" | "score" | "leb">,
	units = ""
): FeatureCollection<Geometry, HPIProps> {
	const { meta, shapes, values } = held;
	if (!values) return collection([]);
	const info = Object.hasOwn(meta.fields, values.field) ? meta.fields[values.field] : undefined;
	const byPercentile = info?.percentile ?? false;
	const features: Feature<Geometry, HPIProps>[] = [];
	for (const shape of shapes) {
		const code = shape.properties.external_id;
		if (!code) continue;
		const row: HPITractValue | undefined = Object.hasOwn(values.tracts, code)
			? values.tracts[code]
			: undefined;
		const figure = row?.scored ? (byPercentile ? row.percentile : row.value) : null;
		const props: HPIProps = {
			refKey: encodeRef({ kind: "region", type: TRACT, code }),
			name: tractName(held, code, shape)!,
			code,
			value: figure ?? null
		};
		if (!row) props.detail = meta.texts.not_covered;
		else if (!row.scored) props.detail = meta.texts.not_scored;
		else if (figure === null || figure === undefined) props.detail = meta.texts.no_value;
		else
			props.valueText = byPercentile
				? percentileText(meta, figure)
				: valueText(info, figure, units);
		features.push({ type: "Feature", geometry: shape.geometry as Geometry, properties: props });
	}
	return collection(features);
}

/** The least healthy 25% of tracts (`hpi-score`'s `least_healthy`), each on the outline's one level. */
export function outlineFeatures(
	held: Pick<Held, "shapes" | "name" | "score" | "leb" | "values">
): FeatureCollection<Geometry, HPIProps> {
	const { shapes, score } = held;
	const features: Feature<Geometry, HPIProps>[] = [];
	for (const shape of shapes) {
		const code = shape.properties.external_id;
		if (!code || !Object.hasOwn(score.tracts, code) || score.tracts[code].least_healthy !== true)
			continue;
		features.push({
			type: "Feature",
			geometry: shape.geometry as Geometry,
			properties: {
				refKey: encodeRef({ kind: "region", type: TRACT, code }),
				name: tractName(held, code, shape)!,
				code,
				// The outline scale's one level (a category scale's value).
				value: 1
			}
		});
	}
	return collection(features);
}

/** A data source whose fields are read, each on its own, from `read`. */
function sourceOf(read: {
	status: () => DataStatus;
	features: () => FeatureCollection<Geometry, HPIProps> | null;
	scale: () => ScaleRef | null;
}): DataSource<HPIProps> {
	return {
		get status() {
			return read.status();
		},
		get features() {
			return read.features();
		},
		get scale() {
			return read.scale();
		}
	};
}

/**
 * The Map's Healthy Places Index data: every current tract shaded by the chosen field, and the
 * least healthy 25% outlined. It loads the field's values, `hpi-score`'s (the outline and the
 * card's rank) and life expectancy's (the card), each memoized for the page, and joins them by
 * tract code onto the tracts' shapes. Never polls: the data is static. Its effects run in their own
 * root; `destroy()` ends them and any request.
 */
export class HPIBlock {
	readonly #getInput: () => HPIBlockInput;
	readonly #deps: HPIDeps;
	readonly #stop: () => void;

	#held = $state.raw<Held | null>(null);
	#retries = $state(0);
	#run = 0;
	#load: AbortController | null = null;

	state = $state<HPIState>("loading");

	readonly #on = $derived.by(() => this.#getInput().on);
	readonly #field = $derived.by(() => this.#getInput().field);
	readonly #outlined = $derived.by(() => this.#getInput().outline);
	readonly #units = $derived.by(() => this.#getInput().units ?? "");
	/** What's held, when it's for the field asked for. */
	readonly #current = $derived(this.#held && this.#held.field === this.#field ? this.#held : null);
	readonly #shading = $derived.by(() =>
		this.#current ? shadingFeatures(this.#current, this.#units) : null
	);
	readonly #outline = $derived.by(() =>
		this.#held && this.#outlined ? outlineFeatures(this.#held) : null
	);
	readonly #shadingSource: DataSource<HPIProps>;
	readonly #outlineSource: DataSource<HPIProps>;

	/** The shading's source; null with no field shaded. */
	get shading(): DataSource<HPIProps> | null {
		return this.#field === HPI_NONE ? null : this.#shadingSource;
	}

	/** The outline's source; null with the outline off. */
	get outline(): DataSource<HPIProps> | null {
		return this.#outlined ? this.#outlineSource : null;
	}

	/** The meta, once loaded (the legend note, the labels). */
	get meta(): HPIMeta | null {
		return this.#held?.meta ?? null;
	}

	constructor(getInput: () => HPIBlockInput, deps: HPIDeps = appDeps) {
		this.#getInput = getInput;
		this.#deps = deps;
		this.#shadingSource = sourceOf({
			// Errors are the widget's to show (a note with Retry), as the other layers do.
			status: () => (this.state === "loading" ? { state: "loading" } : { state: "ready" }),
			features: () => this.#shading,
			scale: () => {
				const field = this.#field;
				return field === HPI_NONE ? null : hpiScaleRef(field);
			}
		});
		this.#outlineSource = sourceOf({
			// Ready once anything is held: the outline's tracts don't change with the field.
			status: () =>
				this.state === "loading" && !this.#held ? { state: "loading" } : { state: "ready" },
			features: () => this.#outline,
			scale: () => hpiScaleRef(HPI_OUTLINE)
		});
		this.#stop = $effect.root(() => {
			$effect(() => this.#effect());
		});
	}

	/** What the card shows of tract `code`; undefined until loaded or for a tract none lists. */
	tract(code: string): HPITractInfo | undefined {
		const held = this.#current;
		if (!held) return undefined;
		const row = (values: HPIValues | null) =>
			values && Object.hasOwn(values.tracts, code) ? values.tracts[code] : undefined;
		const score = row(held.score);
		const leb = row(held.leb);
		const field = row(held.values);
		const shape = held.shapes.find((s) => s.properties.external_id === code);
		const name = tractName(held, code, shape);
		if (name === undefined) return undefined;
		return {
			name,
			field: { value: field?.value ?? null, percentile: field?.percentile ?? null },
			score: {
				percentile: score?.percentile ?? null,
				quartile: score?.quartile ?? null,
				least_healthy: score?.least_healthy ?? null
			},
			leb: { value: leb?.value ?? null },
			scored: score?.scored ?? false,
			covered: score !== undefined || leb !== undefined || field !== undefined
		};
	}

	/** Asks again after a failure. */
	retry(): void {
		if (this.state === "error") this.#retries++;
	}

	destroy(): void {
		this.#stop();
		this.#load?.abort();
	}

	#effect(): void {
		const on = this.#on;
		const field = this.#field;
		void this.#retries;
		const run = ++this.#run;
		this.#load?.abort();
		this.#load = null;
		if (!on) return;
		untrack(() => {
			if (this.#held?.field === field && this.state === "ready") return;
			this.state = "loading";
			const load = new AbortController();
			this.#load = load;
			void this.#fetch(field, run, load.signal);
		});
	}

	async #fetch(field: string, run: number, signal: AbortSignal): Promise<void> {
		const current = () => run === this.#run && !signal.aborted;
		const deps = this.#deps;
		// The score and life expectancy are fetched once; the field reuses them when it is one.
		const valuesOf = (id: string) => deps.values(id, signal);
		try {
			const [meta, shapes, name, score, leb, values] = await Promise.all([
				deps.meta(signal),
				deps.shapes(signal),
				deps.names(signal),
				valuesOf(HPI_SCORE),
				valuesOf(HPI_LIFE_EXPECTANCY),
				field === HPI_NONE ? Promise.resolve(null) : valuesOf(field)
			]);
			if (!current()) return;
			this.#held = { field, meta, shapes, name, score, leb, values };
			this.state = "ready";
		} catch (error) {
			if (!current() || isAbort(error)) return;
			this.state = "error";
		}
	}
}
