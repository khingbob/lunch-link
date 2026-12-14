import { afterEach, expect, it, vi } from "vitest";
import { calendarFile } from "./calendar";
import { DEMO_USER, restoreDemo, type Lobby } from "./model";
import {
  alarmMinutes, reminderLog, reminderPlans, reminderSettings, watchReminders,
} from "../packages/lunch-core/src/reminders";

const demo = restoreDemo(null);
const lunch: Lobby = {
  ...demo.lobbies[0], date: "2027-01-15", time: "12:00",
  host: DEMO_USER, members: [DEMO_USER],
};
const arcis: Lobby = {
  ...lunch, id: "arcis", location: "Mensa Arcisstraße", time: "13:00",
  meetingSpot: "Foyer stairs", tableNumber: undefined,
};
const reminders = { enabled: true, browser: false, walk: { "Mensa Arcisstraße": 30 }, buffer: 5 };
const state = { ...demo, user: DEMO_USER, lobbies: [arcis, lunch], reminders };
const before = Date.parse("2027-01-15T10:00:00Z");
const due = Date.parse("2027-01-15T10:45:00Z");

afterEach(() => vi.useRealTimers());

it("opts in per device, survives restore and ignores invalid settings", () => {
  expect(reminderSettings(demo).enabled).toBe(false);
  expect(reminderSettings(restoreDemo(JSON.stringify(state)))).toEqual(reminders);
  expect(reminderSettings({ ...state, reminders: {
    enabled: "yes", browser: true, walk: { "Mensa Garching": -1 }, buffer: 200,
  }})).toMatchObject({ enabled: false, walk: {}, buffer: 5 });
});

it("uses the booked Mensa's walk, buffer and Munich time across DST", () => {
  const summer = { ...lunch, date: "2027-06-15", id: "summer" };
  const plans = reminderPlans({ ...state, lobbies: [summer, arcis, lunch] }, before);
  expect(plans.map(p => p.leaveAt)).toEqual([
    due, Date.parse("2027-01-15T11:25:00Z"), Date.parse("2027-06-15T09:45:00Z"),
  ]);
  expect(plans[0].leaveTime).toBe("11:45");
  expect(plans[1].leaveTime).toBe("12:25");
  expect(plans[1].message).not.toContain("Foyer stairs");
  expect(plans[1].message).toContain("Mensa Arcisstraße");
});

it("ignores signed-out, saved, waitlisted and started lunches", () => {
  expect(reminderPlans({ ...state, user: null }, before)).toEqual([]);
  expect(reminderPlans({ ...state, reminders: { ...reminders, enabled: false } }, before)).toEqual([]);
  expect(reminderPlans({ ...state, saved: [lunch.id], lobbies: [
    { ...lunch, members: [] }, { ...arcis, members: [], waitlist: { position: 1, offered: true } },
  ] }, before)).toEqual([]);
  expect(reminderPlans(state, due + 15 * 60_000).map(p => p.lunch.id)).toEqual(["arcis"]);
});

it("fires at leave time, catches up before start and remembers delivery across reloads", () => {
  vi.useFakeTimers().setSystemTime(due - 500);
  let ledger = "";
  const notify = vi.fn();
  const start = () => {
    const claim = reminderLog(() => ledger, value => { ledger = value; });
    return watchReminders(state, plan => {
      if (claim(plan)) notify(plan.lunch.id);
    });
  };
  const first = start();
  vi.advanceTimersByTime(499);
  expect(notify).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(notify).toHaveBeenCalledWith(lunch.id);
  first.stop();
  const reload = start();
  expect(notify).toHaveBeenCalledTimes(1);
  vi.setSystemTime(Date.parse("2027-01-15T11:36:00Z"));
  reload.check();
  expect(notify).toHaveBeenLastCalledWith(arcis.id);
  expect(notify).toHaveBeenCalledTimes(2);
  reload.stop();
  expect(vi.getTimerCount()).toBe(0);
});

it("replaces old timers on edits and drops cancelled or disabled plans", () => {
  vi.useFakeTimers().setSystemTime(due - 1000);
  const notify = vi.fn();
  watchReminders(state, notify).stop();
  const changed = watchReminders({ ...state, lobbies: [{ ...lunch, time: "12:15" }] }, notify);
  vi.advanceTimersByTime(1000);
  expect(notify).not.toHaveBeenCalled();
  vi.advanceTimersByTime(15 * 60_000);
  expect(notify).toHaveBeenCalledOnce();
  changed.stop();
  watchReminders({ ...state, lobbies: [] }, notify).stop();
  watchReminders({ ...state, reminders: { ...reminders, enabled: false } }, notify).stop();
  expect(notify).toHaveBeenCalledOnce();
});

it("embeds each campus lead as a display alarm only when enabled", () => {
  const file = calendarFile(state.lobbies, alarmMinutes(state));
  expect(file.match(/BEGIN:VALARM/g)).toHaveLength(2);
  expect(file).toContain("TRIGGER:-PT15M");
  expect(file).toContain("TRIGGER:-PT35M");
  expect(file).toContain("ACTION:DISPLAY");
  expect(calendarFile(state.lobbies, alarmMinutes(demo))).not.toContain("VALARM");
});

it("still suppresses repeats if storage is unavailable or the walking time changes", () => {
  vi.useFakeTimers().setSystemTime(due);
  const inaccessible = () => { throw new Error("storage blocked"); };
  const claim = reminderLog(inaccessible, inaccessible);
  expect(claim(reminderPlans(state)[0])).toBe(true);
  const updated = { ...state, reminders: { ...reminders, buffer: 10 } };
  expect(claim(reminderPlans(updated)[0])).toBe(false);
  expect(claim(reminderPlans(updated)[1])).toBe(false);
});

it("skips malformed booking dates on restore", () => {
  vi.useFakeTimers().setSystemTime(due);
  const notify = vi.fn();
  const watch = watchReminders({ ...state, lobbies: [{ ...lunch, date: "bad-date" }] }, notify);
  expect(notify).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  watch.stop();
});
