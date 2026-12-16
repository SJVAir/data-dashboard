<script lang="ts">
	import type { WidgetInstance } from "$lib/documents/schema";

	let { widget }: { widget: WidgetInstance } = $props();
</script>

<!-- Filled in by the table task. -->
<div data-ranked-pending data-widget-id={widget.id}></div>
