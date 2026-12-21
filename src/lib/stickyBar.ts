import type { Place } from "#lib/types.js";
import { isRecentlyVerified } from "#lib/verification.js";

export type StickyBarAction = "navigate" | "verify";

// The place page's mobile bottom bar (#1793 follow-up): its main button is
// Navigate on a place verified in the last year, Verify on one that isn't,
// never-verified included. A deleted place gets no bar: there's nothing to
// navigate to or verify.
export const stickyBarAction = (
	place: Pick<Place, "verified_at" | "deleted_at">,
): StickyBarAction | null => {
	if (place.deleted_at) return null;
	return isRecentlyVerified(place.verified_at) ? "navigate" : "verify";
};

// Shown only once the action chips have scrolled off the top, so the bar
// never repeats buttons that are on screen, nor shows above them on load
export const stickyBarShown = (chips: {
	isIntersecting: boolean;
	top: number;
}): boolean => !chips.isIntersecting && chips.top < 0;
