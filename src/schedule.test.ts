import { describe, expect, it } from "vitest";
import { dateKey, DEMO_USER, restoreDemo, suggestedStart } from "./model";
import { hoursFor } from "./schedule";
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
