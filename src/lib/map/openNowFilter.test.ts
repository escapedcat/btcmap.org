import { describe, expect, it } from "vitest";

import {
	applyOpenNowFilter,
	isOpenNow,
	OPEN_NOW_STEP_MS,
	openNowAt,
} from "#lib/map/openNowFilter.js";

// Hamburg, for the sun-time rules
const COORDS = { lat: 53.5584, lon: 10.0124 };

// Local times: the filter reads hours on the visitor's clock, as the pill does
const SAT_14 = new Date(2026, 11, 19, 14, 0);
const SAT_23 = new Date(2026, 11, 19, 23, 0);

describe("isOpenNow", () => {
	it("is open inside the hours and closed outside them", () => {
		expect(isOpenNow("Mo-Sa 09:00-21:00", COORDS, SAT_14)).toBe(true);
		expect(isOpenNow("Mo-Sa 09:00-21:00", COORDS, SAT_23)).toBe(false);
	});

	it("is closed on a day the hours leave out", () => {
		expect(isOpenNow("Mo-Fr 09:00-18:00", COORDS, SAT_14)).toBe(false);
	});

	it("doesn't know without hours", () => {
		expect(isOpenNow(undefined, COORDS, SAT_14)).toBe("unknown");
		expect(isOpenNow("  ", COORDS, SAT_14)).toBe("unknown");
	});

	it("doesn't know hours it can't read", () => {
		expect(isOpenNow("whenever we feel like it", COORDS, SAT_14)).toBe(
			"unknown",
		);
	});

	it("doesn't know hours with public holiday rules", () => {
		// Holidays need a country the library isn't given (readOpeningHours)
		expect(isOpenNow("Mo-Sa 09:00-21:00; PH off", COORDS, SAT_14)).toBe(
			"unknown",
		);
	});

	it("reads sun-time rules at the place's position", () => {
		expect(isOpenNow("sunrise-sunset", COORDS, SAT_14)).toBe(true);
		expect(isOpenNow("sunrise-sunset", COORDS, SAT_23)).toBe(false);
	});

	it("follows the clock from one step to the next", () => {
		const hours = "Sa 14:00-14:10";
		expect(isOpenNow(hours, COORDS, new Date(2026, 11, 19, 13, 55))).toBe(
			false,
		);
		expect(isOpenNow(hours, COORDS, new Date(2026, 11, 19, 14, 5))).toBe(true);
		expect(isOpenNow(hours, COORDS, new Date(2026, 11, 19, 14, 15))).toBe(
			false,
		);
	});
});

describe("openNowAt", () => {
	it("is null while the filter is off", () => {
		expect(openNowAt(false, SAT_14.getTime())).toBeNull();
	});

	it("rounds the time down to its step, so every caller agrees", () => {
		const a = openNowAt(true, SAT_14.getTime() + 1_000);
		const b = openNowAt(true, SAT_14.getTime() + OPEN_NOW_STEP_MS - 1);
		expect(a?.getTime()).toBe(b?.getTime());
		expect(
			openNowAt(true, SAT_14.getTime() + OPEN_NOW_STEP_MS)?.getTime(),
		).toBe((a?.getTime() ?? 0) + OPEN_NOW_STEP_MS);
	});
});

describe("applyOpenNowFilter", () => {
	const place = (id: number, opening_hours?: string) => ({
		id,
		opening_hours,
		...COORDS,
	});

	it("keeps open places and counts the ones without hours", () => {
		const result = applyOpenNowFilter(
			[
				place(1, "Mo-Sa 09:00-21:00"),
				place(2, "Mo-Fr 09:00-18:00"),
				place(3),
				place(4, "nonsense"),
			],
			SAT_14,
		);
		expect(result.matched.map((p) => p.id)).toEqual([1]);
		expect(result.unknown).toBe(2);
	});
});
