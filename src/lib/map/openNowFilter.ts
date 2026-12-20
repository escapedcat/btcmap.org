import type { Coords } from "#lib/openingHoursStatus.js";
import { readOpeningHours } from "#lib/openingHoursStatus.js";
import type { Place } from "#lib/types.js";

// The map's "Open now" filter: keeps the places whose opening hours say they
// are open at this moment, on the visitor's clock (as the open-status pill
// reads them). The pins pipeline runs it over every loaded place, so the
// readings are memoised: about 30,000 places share fewer than 9,000 distinct
// hour strings, and a string is read once and judged once per step.

export type OpenNowState = boolean | "unknown";

// How often "now" moves on: the merchant list store holds one step, so pins,
// list and counts agree, and the memo below holds for a whole step
export const OPEN_NOW_STEP_MS = 5 * 60_000;

// The moment the filter judges against: the start of the current step
export const openNowStep = (now = Date.now()): Date =>
	new Date(Math.floor(now / OPEN_NOW_STEP_MS) * OPEN_NOW_STEP_MS);

// Only sun-time rules depend on where the place is; every other value reads
// the same anywhere, so it is memoised by the string alone
const SUN_RULE = /\b(sunrise|sunset|dawn|dusk)\b/i;

type Reading = ReturnType<typeof readOpeningHours>;
// Parsed hours by memo key, and the last state judged for each
const parsedHours = new Map<string, Reading>();
const judgedStates = new Map<string, { at: number; state: OpenNowState }>();

const memoKey = (hours: string, coords: Coords) =>
	// Two decimals (about 1 km) is far closer than sun times change
	SUN_RULE.test(hours)
		? `${hours}@${coords.lat.toFixed(2)},${coords.lon.toFixed(2)}`
		: hours;

// With coordinates, as the pill reads them: holiday rules then read as
// unknown in both. Without sun times the position changes nothing else, so
// the first place's reading serves every other.
const parse = (hours: string, coords: Coords, key: string): Reading => {
	let reading = parsedHours.get(key);
	if (reading === undefined) {
		reading = readOpeningHours(hours, coords);
		parsedHours.set(key, reading);
	}
	return reading;
};

export const isOpenNow = (
	hours: string | undefined,
	coords: Coords,
	at: Date,
): OpenNowState => {
	if (!hours?.trim()) return "unknown";
	const key = memoKey(hours, coords);
	const time = at.getTime();
	const cached = judgedStates.get(key);
	if (cached?.at === time) return cached.state;

	const reading = parse(hours, coords, key);
	let state: OpenNowState = "unknown";
	if (reading) {
		try {
			state = reading.getState(at);
		} catch {
			state = "unknown";
		}
	}
	judgedStates.set(key, { at: time, state });
	return state;
};

// Parsing is the expensive part: about 9,000 distinct strings take a few
// hundred ms on a laptop, several times that on a phone. Read them all ahead,
// in slices that hand the main thread back between them, so the first pass
// over the pins after switching the filter on only judges.
export const prepareOpenNow = async (
	places: Pick<Place, "opening_hours" | "lat" | "lon">[],
	sliceMs = 25,
): Promise<void> => {
	let sliceStart = performance.now();
	for (const place of places) {
		const hours = place.opening_hours;
		if (!hours?.trim()) continue;
		const coords = { lat: place.lat, lon: place.lon };
		parse(hours, coords, memoKey(hours, coords));
		if (performance.now() - sliceStart > sliceMs) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			sliceStart = performance.now();
		}
	}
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
