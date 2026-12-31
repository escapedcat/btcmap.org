<script lang="ts">
import { _ } from "#lib/i18n/index.js";
import type { Place } from "#lib/types.js";
import { userLocation } from "#lib/userLocationStore.js";
import {
	calculateDistance,
	isBoosted as checkBoosted,
	formatDistance,
} from "#lib/utils.js";
import { isUpToDate as checkUpToDate } from "#lib/verification.js";
import BoostBadge from "$components/BoostBadge.svelte";
import CategoryIconTile from "$components/CategoryIconTile.svelte";
import CommentCount from "$components/CommentCount.svelte";
import Icon from "$components/Icon.svelte";
import OpenStatusPill from "$components/OpenStatusPill.svelte";
import Skeleton from "$components/Skeleton.svelte";

type Props = {
	merchant: Place;
	enrichedData?: Place | null;
	isSelected?: boolean;
	onclick?: (merchant: Place) => void;
	onmouseenter?: (merchant: Place) => void;
	onmouseleave?: (merchant: Place) => void;
};

let {
	merchant,
	enrichedData = null,
	isSelected = false,
	onclick = () => {},
	onmouseenter = () => {},
	onmouseleave = () => {},
}: Props = $props();

const showSkeleton = $derived(!enrichedData);
const displayData = $derived(enrichedData || merchant);

const isVerified = $derived(checkUpToDate(displayData));
const isBoosted = $derived(checkBoosted(merchant));

const userLoc = $derived($userLocation.location);
const usesMetric = $derived($userLocation.usesMetricSystem);
const distanceKm = $derived(
	userLoc &&
		Number.isFinite(displayData?.lat) &&
		Number.isFinite(displayData?.lon)
		? calculateDistance(
				userLoc.lat,
				userLoc.lon,
				displayData.lat,
				displayData.lon,
			)
		: null,
);
const distanceDisplay = $derived(
	distanceKm !== null && usesMetric !== null
		? formatDistance(distanceKm, usesMetric)
		: null,
);

const hasBorder = $derived(!!enrichedData && isVerified);
const borderColor = $derived(
	hasBorder ? "border-l-[3px] border-l-green-600 dark:border-l-green-500" : "",
);
const verificationClass = $derived(
	isVerified
		? "text-green-600 dark:text-green-500"
		: "text-gray-500 dark:text-white/60",
);

function handleClick() {
	onclick(merchant);
}
</script>

<li class="list-none">
	<button
		onclick={handleClick}
		onmouseenter={() => onmouseenter(merchant)}
		onmouseleave={() => onmouseleave(merchant)}
		class="w-full bg-white px-3 py-3 text-left transition-colors hover:bg-gray-50 dark:bg-dark dark:hover:bg-white/5 {hasBorder
			? 'rounded-lg rounded-l-none'
			: 'rounded-lg'} {borderColor} {isSelected
			? 'bg-link/5 dark:bg-link/10'
			: ''}"
		aria-current={isSelected ? 'true' : undefined}
		aria-describedby={distanceDisplay ? `distance-${merchant.id}` : undefined}
	>
		<div class="flex items-start gap-3">
			<CategoryIconTile icon={merchant.icon} />

			<div class="min-w-0 flex-1">
				<!-- Name: show skeleton while loading, resolved name once enriched, or "unknown" -->
				<div class="flex items-center justify-between gap-1">
					<div class="flex items-center gap-1 min-w-0">
						{#if showSkeleton}
							<!-- No LoadingStatus: inside the row's button, text becomes the button's
							     name, and a status per row would make a live region per row -->
							<span class="sr-only">{$_('aria.loading')}</span>
							<Skeleton as="span" class="block h-4 w-32 rounded" />
						{:else if displayData.name}
							<span
								class="truncate text-sm font-medium {isBoosted
									? 'text-bitcoin'
									: 'text-primary dark:text-white'}"
							>
								{displayData.name}
							</span>
						{:else}
							<span class="truncate text-sm font-medium text-primary dark:text-white"
								>{$_('merchant.unknown')}</span
							>
						{/if}
					</div>
					{#if distanceDisplay}
						<span
							class="shrink-0 text-xs text-gray-400 dark:text-white/40"
							aria-hidden="true"
						>
							{distanceDisplay}
						</span>
						<span id="distance-{merchant.id}" class="sr-only">
							{$_('merchant.distanceAway', { values: { distance: distanceDisplay } })}
						</span>
					{/if}
				</div>

				<!-- Address -->
				{#if enrichedData?.address}
					<p class="mt-0.5 truncate text-xs text-body dark:text-white/70">
						{enrichedData.address}
					</p>
				{:else if showSkeleton}
					<Skeleton as="span" class="mt-0.5 block h-3 w-24 rounded" />
				{/if}

				<!-- Status badges -->
				{#if enrichedData}
					<div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
						{#if isBoosted}
							<BoostBadge />
						{/if}
						<span class="flex items-center gap-1 {verificationClass}">
							<Icon w="12" h="12" icon={isVerified ? 'verified' : 'warning'} type="material" />
							{isVerified ? $_('verification.verified') : $_('verification.outdated')}
						</span>
						{#if enrichedData.opening_hours}
							<OpenStatusPill
								hours={enrichedData.opening_hours}
								lat={enrichedData.lat}
								long={enrichedData.lon}
							/>
						{/if}
						<CommentCount count={enrichedData.comments} />
					</div>
				{:else if showSkeleton}
					<Skeleton as="span" class="mt-1.5 block h-4 w-20 rounded" />
				{/if}
			</div>

			<!-- Chevron -->
			<Icon
				w="16"
				h="16"
				icon="chevron_right"
				type="material"
				class="mt-0.5 shrink-0 text-gray-400 dark:text-white/40"
			/>
		</div>
	</button>
</li>
