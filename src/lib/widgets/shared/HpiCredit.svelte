<script lang="ts">
	import type { HPIMeta } from "@sjvair/sdk";
	import Toggletip from "$lib/components/Toggletip.svelte";
	import { citationText } from "$lib/hpi/format";
	import { m } from "$lib/paraglide/messages.js";

	// The HPI widgets' footer: meta's estimates line and "Data: {credit}", whose toggletip holds
	// the citation (today's Pacific date), the copyright, the licence and the link.
	let { meta }: { meta: HPIMeta } = $props();
</script>

<footer class="flex flex-col gap-1 text-xs">
	<p class="text-muted-foreground">{meta.texts.estimates}</p>
	<div class="flex items-start gap-1" data-hpi-credit>
		<p class="text-muted-foreground flex-1">
			{m.hpi_profile_credit({ credit: meta.attribution.credit })}
		</p>
		<Toggletip
			label={m.hpi_profile_credit_label()}
			text={[
				citationText(meta, new Date()),
				meta.attribution.copyright,
				meta.attribution.license,
				meta.attribution.url
			]
				.filter(Boolean)
				.join("\n\n")}
		/>
	</div>
</footer>
