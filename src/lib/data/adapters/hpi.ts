import type { DatasetAdapter } from "./registry";

/**
 * The Healthy Places Index is drawn by the Map's own block, which fetches it directly (as pesticide
 * use's is), so this adapter only names the dataset: it offers no level and fetches nothing.
 */
export const hpiAdapter: DatasetAdapter = {
	id: "hpi",
	offered: () => [],
	target: () => Promise.reject(new Error("HPI is drawn by the Map's own block")),
	fetch: () => Promise.reject(new Error("HPI is drawn by the Map's own block"))
};
