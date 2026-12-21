import { describe, expect, it } from "vitest";

import { stickyBarAction, stickyBarShown } from "./stickyBar";

const recent = () => new Date(Date.now() - 30 * 86_400_000).toISOString();

describe("stickyBarAction", () => {
	it("leads with Navigate on a place verified in the last year", () => {
		expect(stickyBarAction({ verified_at: recent() })).toBe("navigate");
	});

	it("leads with Verify on a place not verified for over a year", () => {
		expect(stickyBarAction({ verified_at: "2024-12-01T00:00:00Z" })).toBe(
			"verify",
		);
	});

	it("leads with Verify on a place never verified", () => {
		expect(stickyBarAction({ verified_at: undefined })).toBe("verify");
	});

	it("shows no bar on a deleted place", () => {
		expect(
			stickyBarAction({ verified_at: recent(), deleted_at: "2026-01-01" }),
		).toBeNull();
	});
});

describe("stickyBarShown", () => {
	it("hides while the action chips are on screen or still below", () => {
		expect(stickyBarShown({ isIntersecting: true, top: 300 })).toBe(false);
		expect(stickyBarShown({ isIntersecting: false, top: 900 })).toBe(false);
	});

	it("shows once the action chips have scrolled off the top", () => {
		expect(stickyBarShown({ isIntersecting: false, top: -120 })).toBe(true);
	});
});
