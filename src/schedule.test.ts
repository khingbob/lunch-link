import { describe, expect, it } from "vitest";
import { dateKey, DEMO_USER, restoreDemo, suggestedStart } from "./model";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HoursEditor } from "./ScheduleControls";
import { applyHours, groupHours, hoursFor } from "./schedule";
import { seriesFrom, joinSeries } from "./series";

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

  it("starts with quick choices and shows weekly day selection only on request", () => {
    const render = (weeklyFirst: boolean) => renderToStaticMarkup(createElement(HoursEditor, {
      hours, matches: [], date: dateKey(), current: null, onDay() {}, onSave() {}, weeklyFirst,
    }));
    const day = render(false);
    expect(day).toContain("Any time");
    expect(day).toContain("No matching lunches in this break.");
    expect(day).toContain("12:00–13:00");
    expect(day).not.toContain('aria-label="Monday"');
    const week = render(true);
    expect(week).toContain('aria-label="Monday"');
    expect(week).toContain("Mon, Wed");
    expect(week).toContain("Tue, Sun");
  });
});
