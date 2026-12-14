import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HoursEditor } from "./ScheduleControls";
import {
  dateKey, DEMO_USER, fitsHours, lunchDates, lunchHours, lunchRound, matchesOn, recommendLunches,
  restoreDemo, searchLunches, suggestedStart, surprisePick, withDayBreak, withTimetable,
} from "./model";
import { rouletteGroups } from "../packages/lunch-core/src/roulette";

import { describe, expect, it } from "vitest";
import { parseTimetable } from "../packages/lunch-core/src/timetable";

const date = "2026-03-23"; // Monday before the switch to summer time
const events = (...rows: string[]) => [
  "BEGIN:VCALENDAR", ...rows.map(row => "BEGIN:VEVENT\n" + row + "\nEND:VEVENT"), "END:VCALENDAR",
].join("\n");
const noon = "DTSTART;TZID=Europe/Berlin:20260323T120000\nDTEND;TZID=Europe/Berlin:20260323T123000";

describe("timetable import", () => {
  it("finds all 45+ minute gaps on the lunch grid, combining overlapping classes", () => {
    const schedule = parseTimetable(events(noon,
      "DTSTART:20260323T115900\nDTEND:20260323T124001",
      "DTSTART:20260323T133000\nDURATION:PT2H",
      "DTSTART:20260324T070000\nDURATION:PT2H"), date);
    expect(schedule).toEqual({
      [date]: [{ date, start: "11:00", end: "11:45" }, { date, start: "12:45", end: "13:30" }],
      "2026-03-24": [{ date: "2026-03-24", start: "11:00", end: "14:00" }],
    });
  });

  it("marks all-day and multi-day events busy with exclusive ends, skipping free and cancelled events", () => {
    expect(parseTimetable(events("DTSTART;VALUE=DATE:20260322\nDTEND;VALUE=DATE:20260325",
      "DTSTART;VALUE=DATE:20260325", "STATUS:CANCELLED\nDTSTART:20260326",
      "TRANSP:TRANSPARENT\nDTSTART:20260327", "DTSTART:20260328T105000\nDTEND:20260328T132000"), date))
      .toEqual({ [date]: [], "2026-03-24": [], "2026-03-25": [], "2026-03-28": [] });
  });

  it("unfolds weekly rules, counts skipped dates and honours rescheduled and cancelled instances", () => {
    const schedule = parseTimetable(events(
      noon + "\nUID:course\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE;\r\n COUNT=6\nEXDATE:20260325T120000",
      "UID:course\nRECURRENCE-ID:20260330T120000\nSTATUS:CANCELLED",
      "UID:course\nRECURRENCE-ID:20260401T120000\nDTSTART:20260402T110000\nDURATION:PT1H",
    ), date);
    expect(Object.keys(schedule)).toEqual([date, "2026-04-02", "2026-04-06", "2026-04-08"]);
    expect(schedule["2026-04-02"]).toEqual([{ date: "2026-04-02", start: "12:00", end: "14:00" }]);
  });

  it("converts UTC occurrences in Munich even when summer time begins mid-series", () => {
    const schedule = parseTimetable(events(
      "DTSTART:20260323T100000Z\nDTEND:20260323T110000Z\nRRULE:FREQ=WEEKLY;UNTIL=20260330T100000Z",
    ), date);
    expect(Object.keys(schedule)).toEqual([date, "2026-03-30"]);
    expect(schedule[date][0].start).toBe("12:00");
    expect(schedule["2026-03-30"].map(w => w.start)).toEqual(["11:00", "13:00"]);
  });

  it("keeps local time across DST, supports fortnightly classes and limits the preview to four weeks", () => {
    const schedule = parseTimetable(events(noon + "\nRRULE:FREQ=WEEKLY;INTERVAL=2"), date);
    expect(Object.keys(schedule)).toEqual([date, "2026-04-06"]);
    expect(schedule["2026-04-06"][0].end).toBe("12:00");
    expect(Object.keys(parseTimetable(events("DTSTART:20000101\nRRULE:FREQ=DAILY"), date))).toHaveLength(28);
  });

  it("supports Sunday week starts, make-up classes and date-only exclusions", () => {
    const schedule = parseTimetable(events(noon +
      "\nRRULE:FREQ=WEEKLY;WKST=SU;INTERVAL=2;BYDAY=MO,SU;COUNT=4" +
      "\nEXDATE;VALUE=DATE:20260406\nRDATE:20260407T120000"), date);
    expect(Object.keys(schedule)).toEqual([date, "2026-04-05", "2026-04-07", "2026-04-19"]);
  });

  it("rejects malformed, oversized and unsupported calendars without returning partial schedules", () => {
    for (const bad of ["no data", "x".repeat(2_100_000), events("DTSTART:20260230"),
      events(noon, noon + "\nRRULE:FREQ=MONTHLY"), events(noon.replaceAll("Europe/Berlin", "Asia/Tokyo")),
      events(noon + "\nRRULE:FREQ=DAILY;INTERVAL=0"),
      events(noon + "\nRRULE:FREQ=WEEKLY;BYDAY=MO,MO"), events(noon + "\nRRULE:FREQ=DAILY;COUNT"), events("DTSTART:20260323T120000")]) {
      expect(() => parseTimetable(bad, date)).toThrow();
    }
  });
});

describe("saved timetable", () => {
  const today = dateKey();
  const next = dateKey(11);
  const split = [{ date: today, start: "11:00", end: "11:45" }, { date: today, start: "13:15", end: "14:00" }];
  const demo = {
    ...restoreDemo(null), user: DEMO_USER, preferences: { languages: [], topics: [] },
  };
  const manual = { date: today, start: "12:00", end: "13:00" };

  it("preserves manual breaks under imports, exposes future dates and strips course details on reload", () => {
    const original = withDayBreak(demo, today, manual);
    const imported = withTimetable(original, {
      [today]: split.map(w => ({ ...w, title: "Private class" })), [next]: [],
    });
    expect(JSON.stringify(imported)).not.toContain("Private class");
    const reloaded = restoreDemo(JSON.stringify(imported));
    expect(lunchDates(reloaded.timetable, today)).toContain(next);
    expect(lunchHours(reloaded, today)).toEqual(split);
    expect(lunchHours(reloaded, next)).toEqual([]);
    expect(lunchHours(withTimetable(reloaded, null), today)).toEqual(manual);
    expect(withDayBreak(reloaded, today, null).timetable).toEqual({ [next]: [] });
    expect(restoreDemo(JSON.stringify({ ...original, timetable: {
      [dateKey(-1)]: [], [today]: [null], [next]: [{ start: "11:00", end: "11:30" }], bad: [],
    } })).timetable).toEqual({});
  });

  it("checks each split window independently across matches, search, Roulette and hosting", () => {
    const lobbies = ["11:00", "11:15", "12:00", "13:15"].map(time =>
      ({ ...demo.lobbies[0], id: time, date: today, time, members: [] }));
    const matches = recommendLunches(lobbies, demo.preferences, DEMO_USER.id);
    // A lunch fits when it starts inside a free window.
    const available = ["11:00", "11:15", "13:15"];
    expect(matchesOn(matches, today, split).map(m => m.lobby.time)).toEqual(available);
    expect(searchLunches(lobbies, today, split, "").map(l => l.time)).toEqual(available);
    expect(lunchRound(matches, today, split, ["11:00", "11:15"]).pick?.lobby.time).toBe("13:15");
    expect(suggestedStart([], today, split)).toBe("11:00");
    expect(suggestedStart([{ ...lobbies[0], members: [DEMO_USER] }], today, split)).toBeUndefined();
    const groups = rouletteGroups(demo, today, split);
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.every(group => fitsHours(group, split))).toBe(true);
  });

  it("keeps daily overrides separate from weekly hours and timetable management", () => {
    const render = (weeklyFirst: boolean) => renderToStaticMarkup(createElement(HoursEditor, {
      hours: {}, matches: [], date: today, current: manual, onDay() {}, onSave() {}, onSettings() {}, weeklyFirst,
      timetable: { saved: { [today]: split }, onApply() {} },
    }));
    const quick = render(false);
    expect(quick).toContain("Schedule settings");
    expect(quick).toContain("11:00–11:45 · 13:15–14:00");
    expect(quick).toContain("Use manual hours for this day");
    expect(quick).not.toContain("Import timetable");
    expect(quick).not.toContain("Clear timetable");
    expect(quick).not.toContain("Repeat weekly");
    expect(quick).not.toContain("Days of the week");
    const schedule = render(true);
    expect(schedule).toContain("Import timetable");
    expect(schedule).toContain("Clear timetable");
    expect(schedule).toContain("Days of the week");
    expect(schedule).not.toContain("Use manual hours for this day");
  });

  it("never treats a fully busy date as unrestricted", () => {
    const matches = recommendLunches(demo.lobbies, demo.preferences, DEMO_USER.id);
    expect(matchesOn(matches, today, [])).toEqual([]);
    expect(searchLunches(demo.lobbies, today, [], "")).toEqual([]);
    expect(surprisePick(matches, today, [], [])).toBeUndefined();
    expect(rouletteGroups(demo, today, [])).toEqual([]);
    expect(suggestedStart([], today, [])).toBeUndefined();
  });
});
