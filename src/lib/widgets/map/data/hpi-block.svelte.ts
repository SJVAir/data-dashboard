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
import type { WidgetDataConfig } from "$lib/data/schema";
import type { UnavailableReason } from "$lib/data/types";
import { percentileText, valueText } from "$lib/hpi/format";
import { directoryFor } from "$lib/places/host";
import { HPI_LIFE_EXPECTANCY } from "../../hpi-types";
import { HPI, HPI_NONE, HPI_SCORE } from "../options";
import { regionTypeShapes } from "../regions";
import { hpiWhereCodes } from "./hpi-where";

/** Life expectancy's field, for the tract card. */
export { HPI_LIFE_EXPECTANCY };
/** The overall score's field: its values carry each tract's quartile and least-healthy flag. */
export { HPI_NONE, HPI_SCORE, percentileText, valueText };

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
	/** The widget's data, for its Where: only the Where's tracts are drawn. */
	where: WidgetDataConfig;
	/**
	 * The Where, as a key (`JSON.stringify(widgetWhere(data))`): its tracts are looked up again
	 * when it changes.
	 */
	whereKey: string;
};

export type HPIState = "loading" | "ready" | "error";

/** A shaded tract's properties: its figure (or none, with the server's reason). */
export type HPIProps = MapFeatureProperties & {
	code: string;
	value: number | null;
	/** Why it has no figure (the server's text); only on a tract with none. */
	detail?: string;
	/**
	 * Its figure in words (the percentile through `percentileText`, or a field with no percentile's
	 * value through `valueText`); only on a tract with one.
	 */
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
	/** The codes of the Where's tracts (`hpiWhereCodes`). */
	codes(
		data: WidgetDataConfig,
		signal?: AbortSignal
	): Promise<ReadonlySet<string> | { unavailable: UnavailableReason }>;
};

const appDeps: HPIDeps = {
	meta: hpiMeta,
	values: hpiValues,
	shapes: (signal) => regionTypeShapes(TRACT, signal),
	names: (signal) => directoryFor(getMetadata(), getResolvers().regions).regionNamer(signal),
	codes: (data, signal) => hpiWhereCodes(data, signal)
};

/** No tracts: an unavailable Where draws none. */
const NO_CODES: ReadonlySet<string> = new Set();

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
 * The shaded tracts: every current tract with a code in `codes` (the Where's), ref
 * `region:tract:<code>`, its figure the field's percentile (a context field's value, which has
 * none), or none with the server's reason: no row (`not_covered`), not scored (`not_scored`), or
 * scored with the field blank (`no_value`).
 */
export function shadingFeatures(
	held: Pick<Held, "meta" | "shapes" | "name" | "values" | "score" | "leb">,
	codes: ReadonlySet<string>,
	units = ""
): FeatureCollection<Geometry, HPIProps> {
	const { meta, shapes, values } = held;
	if (!values) return collection([]);
	const info = Object.hasOwn(meta.fields, values.field) ? meta.fields[values.field] : undefined;
	const byPercentile = info?.percentile ?? false;
	const features: Feature<Geometry, HPIProps>[] = [];
	for (const shape of shapes) {
		const code = shape.properties.external_id;
		if (!code || !codes.has(code)) continue;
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
				? percentileText(meta, values.field, figure)
				: valueText(info, figure, units);
		features.push({ type: "Feature", geometry: shape.geometry as Geometry, properties: props });
	}
	return collection(features);
}

/**
 * The least healthy 25% of tracts (`hpi-score`'s `least_healthy`) with a code in `codes` (the
 * Where's), each on the outline's one level.
 */
export function outlineFeatures(
	held: Pick<Held, "shapes" | "name" | "score" | "leb" | "values">,
	codes: ReadonlySet<string>
): FeatureCollection<Geometry, HPIProps> {
	const { shapes, score } = held;
	const features: Feature<Geometry, HPIProps>[] = [];
	for (const shape of shapes) {
		const code = shape.properties.external_id;
		if (
			!code ||
			!codes.has(code) ||
			!Object.hasOwn(score.tracts, code) ||
			score.tracts[code].least_healthy !== true
		)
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

/** The Where's tract codes, for the Where key they were looked up for. */
type Codes = { key: string; codes: ReadonlySet<string> };

/**
 * The Map's Healthy Places Index data: the Where's tracts shaded by the chosen field, and the
 * least healthy 25% of them outlined. It loads the field's values, `hpi-score`'s (the outline and
 * the card's rank) and life expectancy's (the card), each memoized for the page, and joins them by
 * tract code onto the tracts' shapes, Valley-wide; the Where's tract codes (looked up again when
 * the Where changes) pick which are drawn, so a new Where never loads the values or shapes again.
 * Never polls: the data is static. Its effects run in their own root; `destroy()` ends them and
 * any request.
 */
export class HPIBlock {
	readonly #getInput: () => HPIBlockInput;
	readonly #deps: HPIDeps;
	readonly #stop: () => void;

	#held = $state.raw<Held | null>(null);
	#retries = $state(0);
	#run = 0;
	#load: AbortController | null = null;
	/** The values' and shapes' load. */
	#loadState = $state<HPIState>("loading");

	#codes = $state.raw<Codes | null>(null);
	#codesRun = 0;
	#codesLoad: AbortController | null = null;
	/** The Where's tract codes' lookup. */
	#codesState = $state<HPIState>("loading");

	/** An error when either load failed, loading while either loads, else ready. */
	get state(): HPIState {
		if (this.#loadState === "error" || this.#codesState === "error") return "error";
		if (this.#loadState === "loading" || this.#codesState === "loading") return "loading";
		return "ready";
	}

	readonly #on = $derived.by(() => this.#getInput().on);
	readonly #field = $derived.by(() => this.#getInput().field);
	readonly #outlined = $derived.by(() => this.#getInput().outline);
	readonly #units = $derived.by(() => this.#getInput().units ?? "");
	readonly #whereKey = $derived.by(() => this.#getInput().whereKey);
	/** The Where's tract codes, when looked up for the Where showing. */
	readonly #inWhere = $derived(
		this.#codes && this.#codes.key === this.#whereKey ? this.#codes.codes : null
	);
	/** What's held, when it's for the field asked for. */
	readonly #current = $derived(this.#held && this.#held.field === this.#field ? this.#held : null);
	readonly #shading = $derived.by(() =>
		this.#current && this.#inWhere
			? shadingFeatures(this.#current, this.#inWhere, this.#units)
			: null
	);
	readonly #outline = $derived.by(() =>
		this.#held && this.#outlined && this.#inWhere
			? outlineFeatures(this.#held, this.#inWhere)
			: null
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
			// Ready once anything is held and the Where's tracts are known: the outline's tracts don't
			// change with the field.
			status: () =>
				(this.#loadState === "loading" && !this.#held) || this.#codesState === "loading"
					? { state: "loading" }
					: { state: "ready" },
			features: () => this.#outline,
			scale: () => hpiScaleRef(HPI_OUTLINE)
		});
		this.#stop = $effect.root(() => {
			$effect(() => this.#effect());
			$effect(() => this.#codesEffect());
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
		this.#codesLoad?.abort();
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
			if (this.#held?.field === field && this.#loadState === "ready") return;
			this.#loadState = "loading";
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
			this.#loadState = "ready";
		} catch (error) {
			if (!current() || isAbort(error)) return;
			this.#loadState = "error";
		}
	}

	/** Looks up the Where's tract codes when HPI is on and the Where changes (or on Retry). */
	#codesEffect(): void {
		const on = this.#on;
		const key = this.#whereKey;
		void this.#retries;
		const run = ++this.#codesRun;
		this.#codesLoad?.abort();
		this.#codesLoad = null;
		if (!on) return;
		untrack(() => {
			if (this.#codes?.key === key && this.#codesState === "ready") return;
			this.#codesState = "loading";
			const load = new AbortController();
			this.#codesLoad = load;
			void this.#fetchCodes(this.#getInput().where, key, run, load.signal);
		});
	}

	async #fetchCodes(
		where: WidgetDataConfig,
		key: string,
		run: number,
		signal: AbortSignal
	): Promise<void> {
		const current = () => run === this.#codesRun && !signal.aborted;
		try {
			const found = await this.#deps.codes(where, signal);
			if (!current()) return;
			// Unavailable (a point outside the Valley, say): no tracts, and the frame says why.
			this.#codes = { key, codes: "unavailable" in found ? NO_CODES : found };
			this.#codesState = "ready";
		} catch (error) {
			if (!current() || isAbort(error)) return;
			this.#codesState = "error";
		}
	}
}
