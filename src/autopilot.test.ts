import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DEMO_USER, joinSeries, restoreDemo, type Demo, type Lobby } from "./model";
import { acceptPilot, changePilot, pilotPlan, pilotSummary } from "../packages/lunch-core/src/autopilot";
import { Autopilot } from "./Autopilot";

const monday = "2026-07-06";
const tuesday = "2026-07-07";
const wednesday = "2026-07-08";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-07-06T08:00:00Z"));
});
afterEach(() => { vi.useRealTimers(); });

function demo(): Demo {
  return {
    ...restoreDemo(null), user: DEMO_USER,
    preferences: { languages: ["English"], topics: [], interests: ["Side projects"] },
  };
}

function enabled(state = demo()) {
  return changePilot(state, { enabled: true, weekly: 3 });
}

it("starts off and only prepares ranked picks, with an explicit opt-in that survives restore", () => {
  const state = demo();
  expect(pilotSummary(state)).toBeUndefined();
  expect(pilotPlan(state).picks).toEqual([]);
  const active = restoreDemo(JSON.stringify(enabled(state)));
  const before = structuredClone(active);
  expect(pilotSummary(active)).toBe("3 picks");
  const picks = pilotPlan(active).picks;
  expect(picks.map(p => p.lunch.date)).toEqual([monday, tuesday, wednesday]);
  expect(picks[0].lunch.id).toBe("lunch-2");
  expect(active).toEqual(before);
  expect(pilotPlan(changePilot(active, { weekly: 1 })).picks).toHaveLength(1);
  expect(pilotSummary(changePilot(active, { enabled: false }))).toBeUndefined();
  expect(pilotSummary({ ...active, user: null })).toBeUndefined();
  const invalid = restoreDemo(JSON.stringify({ ...state, autopilot: { enabled: "yes", weekly: 33 } }));
  expect(pilotSummary(invalid)).toBeUndefined();
});

it("respects weekly hours, date exceptions and imported free windows in priority order", () => {
  const state = enabled();
  state.weeklyHours[1] = { start: "12:00", end: "12:45" };
  state.dayBreaks[tuesday] = { date: tuesday, start: "13:00", end: "13:45" };
  state.timetable[wednesday] = [];
  // A lunch fits when it starts inside the break, since lunches have no fixed end.
  expect(pilotPlan(state).picks.map(p => p.lunch.time)).toEqual(["12:15", "13:00"]);
  state.timetable[tuesday] = [{ date: tuesday, start: "11:45", end: "12:30" }];
  expect(pilotPlan(state).picks.map(p => p.lunch.time)).toEqual(["12:15", "11:45"]);
});

it("excludes inaccessible, full, reserved, waitlisted and incompatible tables", () => {
  const state = enabled();
  const source = state.lobbies[0];
  const excluded: Partial<Lobby>[] = [
    { visibility: "private" }, { capacity: source.members.length }, { reserved: true },
    { waitlist: { position: 1, offered: true } }, { location: "Mensa Martinsried" },
    { languages: ["German"] }, { date: "2026-07-05" }, { date: "2026-07-20" },
  ];
  state.lobbies = excluded.map((patch, i) => ({ ...source, ...patch, id: String(i) }));
  expect(pilotPlan(state).picks).toEqual([]);
});

it("counts actual bookings across campuses toward the goal and avoids double lunches", () => {
  const state = enabled();
  const booked = state.lobbies.find(l => l.id === "arcis-1")!;
  state.lobbies = joinSeries(state.lobbies, booked, DEMO_USER, false);
  expect(pilotPlan(state).picks.map(p => p.lunch.date)).toEqual([tuesday, wednesday]);
  expect(pilotSummary(changePilot(state, { weekly: 1 }))).toBeUndefined();
});

it("rechecks the exact proposal at acceptance, including Munich summer time", () => {
  const state = enabled();
  const { lunch } = pilotPlan(state).picks[0];
  const join = vi.fn();
  expect(acceptPilot(state, lunch, join)).toBe(true);
  expect(join).toHaveBeenCalledWith(lunch);
  expect(acceptPilot({ ...state, timetable: { [monday]: [] } }, lunch, join)).toBe(false);
  vi.setSystemTime(new Date("2026-07-06T10:15:00Z"));
  expect(acceptPilot(state, lunch, join)).toBe(false);
  expect(join).toHaveBeenCalledTimes(1);
  expect(pilotPlan(state).picks[0].lunch.time).toBe("12:30");
});

it("replaces a pick without reordering other days, persists declines and resets next week", () => {
  const state = enabled();
  const [first, ...others] = pilotPlan(state).picks;
  const next = changePilot(state, { skip: first.lunch.id });
  const [replacement, ...kept] = pilotPlan(next).picks;
  expect(replacement.lunch.id).not.toBe(first.lunch.id);
  expect(kept).toEqual(others);
  const fewer = changePilot(next, { decline: replacement.lunch.date });
  expect(pilotSummary(restoreDemo(JSON.stringify(fewer)))).toBe("2 picks");
  const paused = changePilot(fewer, { snoozed: true });
  expect(pilotSummary(paused)).toBeUndefined();
  expect(pilotSummary(changePilot(paused, { snoozed: false }))).toBe("2 picks");
  vi.setSystemTime(new Date("2026-07-13T08:00:00Z"));
  expect(pilotPlan(paused).picks[0].lunch.date).toBe("2026-07-13");
});

it("declines the day without displacing another pending suggestion", () => {
  const two = changePilot(enabled(), { weekly: 2 });
  const [first, second] = pilotPlan(two).picks;
  const reduced = changePilot(two, { decline: first.lunch.date });
  expect(pilotPlan(reduced).picks.map(p => p.lunch.id)).toEqual([second.lunch.id]);
  expect(pilotPlan(changePilot(reduced, { reset: true })).picks).toEqual([first, second]);
});

it("looks ahead to next week when this week has no future matches", () => {
  const state = enabled();
  vi.setSystemTime(new Date("2026-07-12T16:00:00Z"));
  expect(pilotPlan(state).picks.map(p => p.lunch.date)).toEqual(["2026-07-13"]);
});

it("renders anonymous proposals or a hosting fallback without initiating a booking", () => {
  const onAccept = vi.fn();
  function preview(state: Demo) {
    return renderToStaticMarkup(createElement(Autopilot, { state, onChange: vi.fn(), onAccept, onHost: vi.fn() }));
  }
  expect(preview(demo())).toContain("Turn on Autopilot");
  const active = enabled();
  const markup = preview(active);
  expect(markup).toContain("12:15");
  expect(markup).not.toContain("12:15–");
  expect(markup).toContain("Tech &amp; ideas");
  expect(markup).toContain("Accept");
  expect(markup).toContain("Try another");
  for (const { name } of active.lobbies[1].members) expect(markup).not.toContain(name);
  const empty = preview({ ...active, lobbies: [] });
  expect(empty).toContain("Host a lunch");
  expect(empty).not.toContain("Accept");
  expect(onAccept).not.toHaveBeenCalled();
});
