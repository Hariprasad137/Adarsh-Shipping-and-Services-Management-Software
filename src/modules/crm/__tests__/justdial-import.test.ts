import { describe, expect, it } from "vitest";
import {
  generateLeadKey,
  parseJustdialEnquiryDate,
} from "../crm-lead-conversion.service";
import { isJustdialBadgeText, isJustdialDateTimeText, isJustdialNoiseText } from "../justdial-import.service";
import { parseIntervalMs } from "../lead-source.service";

describe("Justdial enquiry dates", () => {
  it("parses Justdial's yearless date using the current year", () => {
    const parsed = parseJustdialEnquiryDate(
      "27 Jul, 09:23 AM",
      new Date("2026-07-27T12:00:00+05:30"),
    );

    expect(parsed).not.toBeNull();
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(6);
    expect(parsed?.getDate()).toBe(27);
    expect(parsed?.getHours()).toBe(9);
    expect(parsed?.getMinutes()).toBe(23);
  });

  it("uses the previous year for a future-looking December date in January", () => {
    const parsed = parseJustdialEnquiryDate(
      "31 Dec, 11:45 PM",
      new Date("2026-01-01T10:00:00+05:30"),
    );

    expect(parsed?.getFullYear()).toBe(2025);
  });

  it("accepts ISO timestamps and rejects unrecognized text", () => {
    expect(
      parseJustdialEnquiryDate("2026-07-27T04:00:00.000Z")?.toISOString(),
    ).toBe("2026-07-27T04:00:00.000Z");
    expect(parseJustdialEnquiryDate("not a date")).toBeNull();
  });

  it("uses the corrected calendar date in duplicate keys", () => {
    expect(
      generateLeadKey(
        "+91 98765 43210",
        "Example",
        "Cargo",
        "27 Jul, 09:23 AM",
      ),
    ).toContain("_2026-07-27");
  });
});

describe("Justdial badge exclusion", () => {
  it("rejects known badge/status pill text", () => {
    expect(isJustdialBadgeText("HOT ENQUIRY")).toBe(true);
    expect(isJustdialBadgeText("Read")).toBe(true);
    expect(isJustdialBadgeText("New")).toBe(true);
  });

  it("rejects a card's own dynamic badge text even if not in the static set", () => {
    expect(isJustdialBadgeText("Priority Buyer", ["Priority Buyer"])).toBe(true);
  });

  it("accepts a real customer name", () => {
    expect(isJustdialBadgeText("Azam Khan", ["New", "Hot Enquiry"])).toBe(false);
  });
});

describe("Justdial relative-timestamp exclusion", () => {
  it("rejects the card's relative enquiry timestamp header", () => {
    expect(isJustdialDateTimeText("Yesterday, 03:05 pm")).toBe(true);
    expect(isJustdialDateTimeText("Today, 12:31 am")).toBe(true);
    expect(isJustdialDateTimeText("27 Jul, 09:23 AM")).toBe(true);
    expect(isJustdialDateTimeText("11:58 am")).toBe(true);
  });

  it("accepts a real customer name", () => {
    expect(isJustdialDateTimeText("Azam Khan")).toBe(false);
    expect(isJustdialDateTimeText("Poornima V")).toBe(false);
  });
});

describe("Justdial promo-banner exclusion", () => {
  it("rejects the 'BE THE 1st TO RESPOND' CTA banner (confirmed real card)", () => {
    expect(isJustdialNoiseText("BE THE 1st TO RESPOND")).toBe(true);
    expect(isJustdialNoiseText("be the 2nd to respond")).toBe(true);
  });

  it("accepts a real customer name", () => {
    expect(isJustdialNoiseText("Chandan")).toBe(false);
  });
});

describe("Justdial scheduled sync interval", () => {
  it("maps known interval strings to milliseconds", () => {
    expect(parseIntervalMs("5m")).toBe(5 * 60_000);
    expect(parseIntervalMs("15m")).toBe(15 * 60_000);
    expect(parseIntervalMs("30m")).toBe(30 * 60_000);
    expect(parseIntervalMs("1h")).toBe(60 * 60_000);
  });

  it("falls back to 1h for an unrecognized value", () => {
    expect(parseIntervalMs("bogus")).toBe(60 * 60_000);
  });
});
