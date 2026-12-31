<script lang="ts">
import { _ } from "#lib/i18n/index.js";
import type { BasemapId } from "#lib/map/basemaps.js";
import type { VerifiedFilterYears } from "#lib/map/verifiedFilter.js";
import { VERIFIED_FILTER_OPTIONS } from "#lib/map/verifiedFilter.js";
import Modal from "$components/Modal.svelte";

type BasemapEntry = { id: BasemapId; label: string };

// Optional sections — /map wires all of them; /communities/map passes only
// the basemap picker, so verified/overlays stay hidden there.
type Props = {
	open?: boolean;
	basemaps: BasemapEntry[];
	currentBasemap?: BasemapId;
	onSelectBasemap: (id: BasemapId) => void;
	currentVerified?: VerifiedFilterYears;
	openNow?: boolean;
	onToggleOpenNow?: ((enabled: boolean) => void | Promise<void>) | null;
	onSelectVerified?:
		| ((years: VerifiedFilterYears) => void | Promise<void>)
		| null;
	heatmapOn?: boolean;
	onToggleHeatmap?: ((enabled: boolean) => void) | null;
	boostActive?: boolean;
	onToggleBoost?: (() => void) | null;
	globeOn?: boolean;
	onToggleGlobe?: (() => void) | null;
};

let {
	open = $bindable(false),
	basemaps,
	currentBasemap = undefined,
	onSelectBasemap,
	currentVerified = null,
	onSelectVerified = null,
	openNow = false,
	onToggleOpenNow = null,
	heatmapOn = false,
	onToggleHeatmap = null,
	boostActive = false,
	onToggleBoost = null,
	globeOn = false,
	onToggleGlobe = null,
}: Props = $props();

let verifiedLoading = $state(false);
let openNowLoading = $state(false);

async function toggleOpenNow() {
	if (!onToggleOpenNow) return;
	// Spinner covers the one-time hours fetch; instant once loaded
	openNowLoading = true;
	try {
		await onToggleOpenNow(!openNow);
	} finally {
		openNowLoading = false;
	}
}

async function selectVerified(years: VerifiedFilterYears) {
	if (!onSelectVerified) return;
	// Spinner covers the one-time on-demand verified-date fetch; instant once loaded.
	verifiedLoading = true;
	try {
		await onSelectVerified(years);
	} finally {
		verifiedLoading = false;
	}
}

const hasOverlays = $derived(!!onToggleHeatmap || !!onToggleBoost);
</script>

<Modal bind:open title={$_("mapControls.layersAndFilters")} titleId="map-tools-title">
	<div class="space-y-6">
		<!-- Basemap -->
		<section>
			<h3
				class="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50"
			>
				{$_("mapControls.basemapTitle")}
			</h3>
			<div role="radiogroup">
				{#each basemaps as bm (bm.id)}
					<label
						class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-body hover:bg-gray-100 dark:text-white dark:hover:bg-white/5"
					>
						<input
							type="radio"
							name="basemap"
							value={bm.id}
							checked={bm.id === currentBasemap}
							onchange={() => onSelectBasemap(bm.id)}
							class="accent-primary"
						/>
						<span>{bm.label}</span>
					</label>
				{/each}
			</div>
		</section>

		<!-- Open now filter -->
		{#if onToggleOpenNow}
			<section>
				<h3
					class="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50"
				>
					{$_("openNowFilter.title")}
				</h3>
				<button
					type="button"
					role="switch"
					aria-checked={openNow}
					aria-busy={openNowLoading}
					disabled={openNowLoading}
					onclick={toggleOpenNow}
					class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-body hover:bg-gray-100 disabled:opacity-50 dark:text-white dark:hover:bg-white/5"
				>
					<span>{$_("openNowFilter.label")}</span>
					<span
						class="relative inline-block h-5 w-9 flex-none rounded-full transition-colors {openNow
							? 'bg-primary'
							: 'bg-gray-300 dark:bg-white/20'}"
					>
						<span
							class="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform {openNow
								? 'translate-x-4'
								: 'translate-x-0'}"
						></span>
					</span>
				</button>
			</section>
		{/if}

		<!-- Verified filter -->
		{#if onSelectVerified}
			<section>
				<h3
					class="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50"
				>
					{$_("mapControls.verifiedFilterTitle")}
				</h3>
				<div role="radiogroup" class:opacity-50={verifiedLoading}>
					{#each VERIFIED_FILTER_OPTIONS as opt (opt.labelKey)}
						<label
							class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-body hover:bg-gray-100 dark:text-white dark:hover:bg-white/5"
						>
							<input
								type="radio"
								name="verified"
								checked={opt.value === currentVerified}
								disabled={verifiedLoading}
								onchange={() => selectVerified(opt.value)}
								class="accent-primary"
							/>
							<span>{$_(opt.labelKey)}</span>
						</label>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Overlays -->
		{#if hasOverlays}
			<section>
				<h3
					class="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50"
				>
					{$_("mapControls.overlaysTitle")}
				</h3>
				{#if onToggleHeatmap}
					<button
						type="button"
						role="switch"
						aria-checked={heatmapOn}
						onclick={() => onToggleHeatmap?.(!heatmapOn)}
						class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-body hover:bg-gray-100 dark:text-white dark:hover:bg-white/5"
					>
						<span>{$_("mapControls.heatmap")}</span>
						<span
							class="relative inline-block h-5 w-9 flex-none rounded-full transition-colors {heatmapOn
								? 'bg-primary'
								: 'bg-gray-300 dark:bg-white/20'}"
						>
							<span
								class="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform {heatmapOn
									? 'translate-x-4'
									: 'translate-x-0'}"
							></span>
						</span>
					</button>
				{/if}
				{#if onToggleBoost}
					<button
						type="button"
						role="switch"
						aria-checked={boostActive}
						onclick={() => onToggleBoost?.()}
						class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-body hover:bg-gray-100 dark:text-white dark:hover:bg-white/5"
					>
						<span>{$_("mapControls.boostedOnly")}</span>
						<span
							class="relative inline-block h-5 w-9 flex-none rounded-full transition-colors {boostActive
								? 'bg-primary'
								: 'bg-gray-300 dark:bg-white/20'}"
						>
							<span
								class="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform {boostActive
									? 'translate-x-4'
									: 'translate-x-0'}"
							></span>
						</span>
					</button>
				{/if}
			</section>
		{/if}

		<!-- View / projection -->
		{#if onToggleGlobe}
			<section>
				<h3
					class="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50"
				>
					{$_("mapControls.viewTitle")}
				</h3>
				<button
					type="button"
					role="switch"
					aria-checked={globeOn}
					onclick={() => onToggleGlobe?.()}
					class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-body hover:bg-gray-100 dark:text-white dark:hover:bg-white/5"
				>
					<span>{$_("mapControls.worldView")}</span>
					<span
						class="relative inline-block h-5 w-9 flex-none rounded-full transition-colors {globeOn
							? 'bg-primary'
							: 'bg-gray-300 dark:bg-white/20'}"
					>
						<span
							class="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform {globeOn
								? 'translate-x-4'
								: 'translate-x-0'}"
						></span>
					</span>
				</button>
			</section>
		{/if}
	</div>
</Modal>
