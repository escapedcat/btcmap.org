<script lang="ts">
import { trackEvent } from "#lib/analytics.js";
import type { DirectionsPlace } from "#lib/directions.js";
import { _, locale } from "#lib/i18n/index.js";
import { stickyBarAction, stickyBarShown } from "#lib/stickyBar.js";
import type { MerchantPageData, Place } from "#lib/types.js";
import { verifyLocationHref } from "#lib/verifyLocation.js";
import Icon from "$components/Icon.svelte";
import NavigateLink from "$components/NavigateLink.svelte";
import OpenStatusPill from "$components/OpenStatusPill.svelte";

// The phone's bottom bar on the place page: once the action chips scroll
// away, the place's name, one status line and its main action stay in
// reach. Navigate leads on a place verified in the last year, Verify on one
// that isn't. lg+ keeps its sidebar, where the actions never scroll away.
type Props = {
	id: MerchantPageData["id"];
	place: DirectionsPlace;
	verifiedAt: Place["verified_at"];
	deletedAt: Place["deleted_at"];
	hours?: string;
	// The action chips' wrapper: the bar shows once it's off the top
	chips: HTMLElement | undefined;
};

let { id, place, verifiedAt, deletedAt, hours, chips }: Props = $props();

const action = $derived(
	stickyBarAction({ verified_at: verifiedAt, deleted_at: deletedAt }),
);

let shown = $state(false);
$effect(() => {
	if (!chips) return;
	const observer = new IntersectionObserver(([entry]) => {
		shown = stickyBarShown({
			isIntersecting: entry.isIntersecting,
			top: entry.boundingClientRect.top,
		});
	});
	observer.observe(chips);
	return () => observer.disconnect();
});

const verifiedMonth = $derived.by(() => {
	const parsed = verifiedAt ? Date.parse(verifiedAt) : Number.NaN;
	if (Number.isNaN(parsed)) return undefined;
	return new Date(parsed).toLocaleDateString($locale || undefined, {
		month: "short",
		year: "numeric",
	});
});

const primary =
	"inline-flex items-center gap-1.5 rounded-xl bg-link px-4 py-3 text-[15px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-hover";
const secondary =
	"inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-link/60 text-link transition-colors hover:bg-link/10 dark:border-white/40 dark:text-white dark:hover:bg-white/10";
</script>

{#if action}
	<div
		class="fixed inset-x-0 bottom-0 z-[1000] flex items-center gap-2.5 border-t border-gray-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(20,64,70,0.12)] transition-transform duration-200 lg:hidden dark:border-white/10 dark:bg-dark {shown ? 'translate-y-0' : 'pointer-events-none translate-y-full'}"
		aria-hidden={!shown}
		inert={!shown}
	>
		<div class="min-w-0 flex-1">
			<p class="truncate text-[15px] font-semibold text-primary dark:text-white">{place.name}</p>
			{#if action === 'verify'}
				<p class="truncate text-xs text-amber-700 dark:text-amber-400">
					{verifiedMonth
						? $_('verification.notVerifiedSince', { values: { date: verifiedMonth } })
						: $_('verification.neverVerified')}
				</p>
			{:else if hours}
				<p class="truncate text-xs">
					<OpenStatusPill {hours} lat={place.lat} long={place.lon} variant="text" />
				</p>
			{/if}
		</div>

		{#if action === 'navigate'}
			<NavigateLink {place} source="merchant_sticky_bar" class={primary}>
				<Icon w="18" h="18" icon="explore" type="material" class="shrink-0" />
				{$_('merchant.navigate')}
			</NavigateLink>
		{:else}
			<NavigateLink {place} source="merchant_sticky_bar" class={secondary}>
				<Icon w="20" h="20" icon="explore" type="material" class="shrink-0" />
				<span class="sr-only">{$_('merchant.navigate')}</span>
			</NavigateLink>
			<a
				href={verifyLocationHref(String(id))}
				onclick={() => trackEvent('verify_location_click', { source: 'merchant_sticky_bar' })}
				class={primary}
			>
				<Icon w="18" h="18" icon="verified" type="material" class="shrink-0" />
				{$_('verification.verify')}
			</a>
		{/if}
	</div>
{/if}
