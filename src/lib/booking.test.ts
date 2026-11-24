import { describe, expect, it } from "vitest";
import { availableSlots, bookingReference, formatSlot, isBookableDay } from "./booking";
import type { BookingSettings } from "./settings";

const settings: BookingSettings = { slots: ["10:00", "11:30", "13:30", "15:00", "16:30"], closed_weekdays: [0], max_days_ahead: 90 };
const today = "2026-11-24"; // a Tuesday

describe("booking rules", () => {
  it("refuses days in the past", () => {
    expect(isBookableDay("2026-11-23", settings, today)).toBe(false);
  });
  it("refuses Sundays, when the atelier is closed", () => {
    expect(isBookableDay("2026-11-29", settings, today)).toBe(false);
  });
  it("accepts an open weekday", () => {
    expect(isBookableDay("2026-11-28", settings, today)).toBe(true);
  });
  it("refuses days more than 90 days ahead", () => {
    expect(isBookableDay("2027-02-23", settings, today)).toBe(false);
  });
  it("marks a time someone already booked as unavailable", () => {
    const slots = availableSlots("2026-11-28", settings, ["11:30"], new Date("2026-11-24T06:00:00Z"));
    expect(slots.find((s) => s.time === "11:30")?.available).toBe(false);
    expect(slots.find((s) => s.time === "10:00")?.available).toBe(true);
  });
  it("hides today's times that have already started in Addis Ababa", () => {
    // 09:00 UTC is 12:00 in Addis Ababa
    const slots = availableSlots(today, settings, [], new Date("2026-11-24T09:00:00Z"));
    expect(slots.find((s) => s.time === "11:30")?.available).toBe(false);
    expect(slots.find((s) => s.time === "13:30")?.available).toBe(true);
  });
  it("shows Amharic times on the Ethiopian clock", () => {
    expect(formatSlot("10:00", "am")).toBe("ጠዋት 4:00 (10:00)");
  });
  it("builds a short reference from the booking id", () => {
    expect(bookingReference("3fa85f64-5717-4562-b3fc-2c963f66afa6")).toBe("SF-3FA85F");
  });
});
