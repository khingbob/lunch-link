import { expect, it } from "vitest";
import { initialState } from "./model";
import { calendarFile } from "./calendar";

it("exports only the requested dates with individual tables, times and escaped titles", () => {
  const [a, b, c] = initialState().lobbies;
  const text = calendarFile([{ ...a, title: "Lunch, tea; coffee" }, c]);
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(text).toContain(`UID:${a.id}@lunchlink.local`);
  expect(text).not.toContain(`UID:${b.id}@lunchlink.local`);
  expect(text).toContain(`UID:${c.id}@lunchlink.local`);
  expect(text).toContain("SUMMARY:Lunch\\, tea\\; coffee");
  expect(text).toContain(`Table ${a.tableNumber}`);
  expect(text).toContain(`Table ${c.tableNumber}`);
  expect(text).toContain("T131500");
  expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
  for (const line of text.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});

it("gives a meeting point when the host skips the table", () => {
  const text = calendarFile([{ ...initialState().lobbies[0], tableNumber: undefined }]);
  expect(text).toContain("LOCATION:Mensa Garching - 1. OG - Main stairs");
  expect(text).not.toContain("undefined");
});

it("puts the selected meeting place before the optional table in the calendar", () => {
  const text = calendarFile([{ ...initialState().lobbies[0], meetingSpot: "Courtyard" }]).replace(/\r\n /g, "");
  expect(text).toContain("Courtyard · Table 10");
  expect(text).toContain("nearest corner of the courtyard");
  expect(text).not.toContain("Meet by the main stairs");
});

it("exports the selected Mensa address and meeting spot for non-Garching lunches", () => {
  const text = calendarFile([{
    ...initialState().lobbies[0],
    location: "Mensa Arcisstraße",
    meetingSpot: "Foyer stairs",
    tableNumber: undefined,
  }]).replace(/\r\n /g, "");
  expect(text).toContain("LOCATION:Mensa Arcisstraße - Foyer - Foyer stairs - Arcisstraße 17");
  expect(text).not.toContain("Boltzmannstrasse 19");
});
