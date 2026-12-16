<script lang="ts">
	import { untrack } from "svelte";
	import type { HPIChoice } from "$lib/widgets/map/hpi-choices";
	import type { Draft } from "../draft.svelte";
	import HPIFieldList from "../HPIFieldList.svelte";
	import { addHPIField, moveHPIField, removeHPIField } from "../hpi-types";

	/** HPIFieldList over a real Ranked tracts draft, edited with the Data Portal's field ops. */
	let { fields, choices }: { fields: string[]; choices: HPIChoice[] } = $props();

	const draft = $state<Draft>({
		type: "hpi-ranked",
		data: { layers: untrack(() => fields).map((entryType) => ({ dataset: "hpi", entryType })) }
	});
</script>

<HPIFieldList
	fields={draft.data.layers.map((l) => l.entryType!)}
	{choices}
	onadd={(id) => addHPIField(draft, id)}
	onremove={(index) => removeHPIField(draft, index)}
	onmove={(index, by) => moveHPIField(draft, index, by)}
/>
