<script lang="ts">
import { _ } from "#lib/i18n/index.js";
import type { Place } from "#lib/types.js";
import Icon from "$components/Icon.svelte";

// How many comments a place has, for a list row: the reason to pick one
// place over the next. Nothing at 0, so an empty row stays quiet.
type Props = {
	count: Place["comments"] | undefined;
};

let { count }: Props = $props();
</script>

{#if count}
	<span class="inline-flex items-center gap-1 text-xs text-body dark:text-white/70">
		<Icon w="12" h="12" icon="comment" type="material" />
		<span aria-hidden="true">{count}</span>
		<span class="sr-only">{$_('merchant.commentCount', { values: { count } })}</span>
	</span>
{/if}
