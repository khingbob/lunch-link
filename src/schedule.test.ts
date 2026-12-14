import { describe, expect, it } from "vitest";
import {
  dateKey, DEMO_USER, restoreDemo, suggestedStart, applyHours, groupHours, hoursFor,
  activeBreak, withDayBreak, withWeeklyBreaks, seriesFrom, joinSeries, recommendLunches, BREAK_MARKS, adjustBreakWindow, stepBreakBound,
} from "./model";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HoursEditor } from "./ScheduleControls";

describe("saved lunch hours", () => {
  const hours = { 1: { start: "12:15", end: "13:15" }, 2: { start: "11:00", end: "12:00" } };
  it("uses the local weekday on both sides of daylight saving time", () => {
    for (const date of ["2026-03-23", "2026-03-30"]) {
      expect(hoursFor(date, hours)).toEqual({ date, ...hours[1] });
      expect(suggestedStart([], date, hoursFor(date, hours))).toBe("12:15");
    }
    expect(hoursFor("2026-03-31", hours)).toMatchObject(hours[2]);
    expect(hoursFor("2026-04-01", hours)).toBeNull();
  });
  it("preserves valid hours, discards broken ranges and keeps a one-day change separate", () => {
    const availability = { date: dateKey(), start: "11:00", end: "11:45" };
    const state = restoreDemo(JSON.stringify({
      ...restoreDemo(null), availability,
      weeklyHours: { ...hours, 3: { start: "12:00", end: "12:30" }, 4: null, 9: hours[1] },
    }));
    expect(state.weeklyHours).toEqual(hours);
    expect(state.availability).toEqual(availability);
    expect(restoreDemo(null).weeklyHours).toEqual({});
  });
});
it("offers a weekly demo lunch and retains exactly the dates chosen on reload", () => {
  const demo = restoreDemo(null);
  const first = demo.lobbies.find(({ id }) => id === "lunch-2")!;
  expect(seriesFrom(demo.lobbies, first).map(({date}) => date)).toEqual([0,7,14,21].map(dateKey));
  for (const regular of [true, false]) {
    const lobbies = joinSeries(demo.lobbies, first, DEMO_USER, regular);
    const restored = restoreDemo(JSON.stringify({ ...demo, lobbies }));
    expect(seriesFrom(restored.lobbies, first).filter(l => l.members.some(m => m.id === DEMO_USER.id)))
      .toHaveLength(regular ? 4 : 1);
  }
});

describe("lunch time editor", () => {
  const noon = { start: "12:00", end: "13:00" };
  const late = { start: "12:45", end: "13:30" };
  const hours = { 1: noon, 2: late, 3: { ...noon }, 0: late };

  it("groups matching breaks in Monday-first order", () => {
    expect(groupHours(hours)).toEqual([
      { days: [1, 3], window: noon },
      { days: [2, 0], window: late },
    ]);
  });

  it("changes just the selected days and keeps the original week intact", () => {
    expect(applyHours(hours, [2, 5], { ...noon, date: dateKey() }))
      .toEqual({ 1: noon, 2: noon, 3: noon, 5: noon, 0: late });
    expect(applyHours(hours, [1, 3], null)).toEqual({ 2: late, 0: late });
    expect(hours).toEqual({ 1: noon, 2: late, 3: noon, 0: late });
  });

  it("offers two labelled, keyboard-accessible handles and keeps weekly settings optional", () => {
    const render = (weeklyFirst: boolean) => renderToStaticMarkup(createElement(HoursEditor, {
      hours, matches: [], date: dateKey(), current: null, onDay() {}, onSave() {}, weeklyFirst,
    }));
    const day = render(false);
    expect(day.match(/type="range"/g)).toHaveLength(2);
    expect(day).toContain('aria-label="Free from"');
    expect(day).toContain('aria-label="Finish by"');
    expect(day).toContain('aria-valuetext="11:00"');
    expect(day).toContain('aria-valuetext="14:00"');
    expect(day).not.toContain("<select");
    expect(day).toContain("Any time");
    expect(day).toContain("No matching lunches in this break.");
    expect(day).toContain("12:00–13:00");
    expect(day).not.toContain('aria-label="Monday"');
    const week = render(true);
    expect(week).toContain('aria-label="Monday"');
    expect(week).toContain("Mon, Wed");
    expect(week).toContain("Tue, Sun");
  });

  it("clamps break bounds to valid 45+ minute windows and preserves break when toggling repeat", () => {
    expect(BREAK_MARKS[0]).toBe("11:00");
    expect(BREAK_MARKS.at(-1)).toBe("14:00");
    expect(adjustBreakWindow({ start: "12:00", end: "13:00" }, 8, 9, 0)).toEqual({ start: "13:00", end: "13:45" });
    expect(adjustBreakWindow({ start: "12:00", end: "13:00" }, 4, 5, 1)).toEqual({ start: "11:30", end: "12:15" });
    expect(stepBreakBound({ start: "11:00", end: "11:45" }, "start", -1)).toEqual({ start: "11:00", end: "11:45" });
    expect(stepBreakBound({ start: "12:00", end: "12:45" }, "end", 1)).toEqual({ start: "12:00", end: "13:00" });

    const { lobbies } = restoreDemo(null);
    const matches = recommendLunches(lobbies, { languages: [], topics: [] }, DEMO_USER.id);
    const markup = renderToStaticMarkup(createElement(HoursEditor, {
      hours, matches, date: dateKey(), current: { start: "12:15", end: "13:00" }, onDay() {}, onSave() {},
    }));
    expect(markup).toContain('aria-label="Free from"');
    expect(markup).toContain('aria-label="Finish by"');
    expect(markup).toContain('aria-valuetext="12:15"');
    expect(markup).toContain('aria-valuetext="13:00"');
    expect(markup).toMatch(/\d+ (lunch fits|lunches fit) your preferences and schedule\./);
  });
});

it("retains one-off breaks across dates and reloads until that weekday is edited", () => {
  const today = dateKey();
  const tomorrow = dateKey(1);
  const weekday = new Date(today + "T12:00:00").getDay();
  const noon = { start: "12:00", end: "13:00" };
  const week = applyHours({}, [weekday], noon);
  const demo = { ...restoreDemo(null), weeklyHours: week };
  const edited = withDayBreak(withDayBreak(demo, today, null), tomorrow, noon);
  const restored = restoreDemo(JSON.stringify(edited));
  expect(activeBreak(restored, today)).toBeNull();
  expect(activeBreak(restored, tomorrow)).toMatchObject(noon);
  const unrelated = withWeeklyBreaks(restored, week, [(weekday + 3) % 7]);
  expect(activeBreak(unrelated, today)).toBeNull();
  expect(activeBreak(withWeeklyBreaks(unrelated, week, [weekday]), today)).toMatchObject(noon);
});
