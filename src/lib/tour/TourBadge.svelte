<script lang="ts">
	import Compass from "@lucide/svelte/icons/compass";
</script>

<!-- The tour's compass badge, before an offer's or a stop's heading (decorative). -->
<span
	data-tour-badge
	class="bg-offer-badge text-offer-badge-foreground flex size-8 shrink-0 items-center justify-center rounded-full"
>
	<Compass aria-hidden="true" class="size-5" />
</span>
