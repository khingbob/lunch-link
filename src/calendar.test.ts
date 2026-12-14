import { expect, it } from "vitest";
import { initialState } from "./model";
import { calendarFile } from "./calendar";

it("exports only the requested dates with their meeting places, times and escaped titles", () => {
  const [a, b, c] = initialState().lobbies;
  const text = calendarFile([{ ...a, title: "Lunch, tea; coffee" }, c]);
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(text).toContain(`UID:${a.id}@lunchlink.local`);
  expect(text).not.toContain(`UID:${b.id}@lunchlink.local`);
  expect(text).toContain(`UID:${c.id}@lunchlink.local`);
  expect(text).toContain("SUMMARY:Lunch\\, tea\\; coffee");
  expect(text).not.toContain("Table");
  expect(text).toContain("T131500");
  expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
  for (const line of text.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});

it("names the Mensa and points people to the group chat to agree where to meet", () => {
  const text = calendarFile([{ ...initialState().lobbies[0], tableNumber: undefined }]).replace(/\r\n /g, "");
  expect(text).toContain("LOCATION:Mensa Garching - Boltzmannstraße 19");
  expect(text).toContain("group chat");
  expect(text).not.toContain("undefined");
});

it("leaves the meeting place out of the calendar", () => {
  const text = calendarFile([{ ...initialState().lobbies[0], meetingSpot: "Courtyard" }]).replace(/\r\n /g, "");
  expect(text).not.toContain("Courtyard");
  expect(text).not.toContain("Meet by");
});

it("exports the selected Mensa address for non-Garching lunches", () => {
  const text = calendarFile([{
    ...initialState().lobbies[0],
    location: "Mensa Arcisstraße",
    meetingSpot: "Foyer stairs",
    tableNumber: undefined,
  }]).replace(/\r\n /g, "");
  expect(text).toContain("LOCATION:Mensa Arcisstraße - Arcisstraße 17");
  expect(text).not.toContain("Foyer stairs");
  expect(text).not.toContain("Boltzmannstrasse 19");
});
