import type { Coords } from "#lib/openingHoursStatus.js";
import { readOpeningHours } from "#lib/openingHoursStatus.js";
import type { Place } from "#lib/types.js";

// The map's "Open now" filter: keeps the places whose opening hours say they
// are open at this moment, on the visitor's clock (as the open-status pill
// reads them). The pins pipeline runs it over every loaded place, so the
// readings are memoised: about 30,000 places share fewer than 9,000 distinct
// hour strings, and a string is read once and judged once per step.

export type OpenNowState = boolean | "unknown";

// How often "now" moves on: every caller rounds to the same step, so pins,
// list and counts agree, and the memo below holds for a whole step
export const OPEN_NOW_STEP_MS = 5 * 60_000;

// The moment the filter judges against, or null while it is off
export const openNowAt = (enabled: boolean, now = Date.now()): Date | null =>
	enabled
		? new Date(Math.floor(now / OPEN_NOW_STEP_MS) * OPEN_NOW_STEP_MS)
		: null;

// Only sun-time rules depend on where the place is; every other value reads
// the same anywhere, so it is memoised by the string alone
const SUN_RULE = /\b(sunrise|sunset|dawn|dusk)\b/;

type Reading = ReturnType<typeof readOpeningHours>;
const readings = new Map<string, Reading>();
const judged = new Map<string, { at: number; state: OpenNowState }>();

export const isOpenNow = (
	hours: string | undefined,
	coords: Coords,
	at: Date,
): OpenNowState => {
	if (!hours?.trim()) return "unknown";
	const sunBound = SUN_RULE.test(hours);
	// Two decimals (about 1 km) is far closer than sun times change
	const key = sunBound
		? `${hours}@${coords.lat.toFixed(2)},${coords.lon.toFixed(2)}`
		: hours;
	const time = at.getTime();
	const cached = judged.get(key);
	if (cached?.at === time) return cached.state;

	let reading = readings.get(key);
	if (reading === undefined) {
		// With coordinates, as the pill reads them: holiday rules then read as
		// unknown in both. Without sun times the position changes nothing
		// else, so the first place's reading serves every other.
		reading = readOpeningHours(hours, coords);
		readings.set(key, reading);
	}
	let state: OpenNowState = "unknown";
	if (reading) {
		try {
			state = reading.getState(at);
		} catch {
			state = "unknown";
		}
	}
	judged.set(key, { at: time, state });
	return state;
};

// The pipeline's pass, shaped like applyPaymentMethodFilter: the places open
// at `at`, and how many it dropped for having no hours it could read (the
// panel says so when nothing is left, rather than "nothing here")
export const applyOpenNowFilter = <
	T extends Pick<Place, "opening_hours" | "lat" | "lon">,
>(
	places: T[],
	at: Date,
): { matched: T[]; unknown: number } => {
	const matched: T[] = [];
	let unknown = 0;
	for (const place of places) {
		const state = isOpenNow(
			place.opening_hours,
			{ lat: place.lat, lon: place.lon },
			at,
		);
		if (state === true) matched.push(place);
		else if (state === "unknown") unknown++;
	}
	return { matched, unknown };
};
