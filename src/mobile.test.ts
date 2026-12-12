import { expect, it } from "vitest";
import { dateKey, DEMO_USER, joinSeries, restoreDemo, seriesFrom, depart, findByCode, searchLunches } from "./model";

it("keeps private lunches out of search and opens the right invite by code", () => {
  const { lobbies } = restoreDemo(null);
  expect(searchLunches(lobbies, dateKey(), null, "tour")).toEqual([]);
  expect(findByCode(lobbies, " ll-garch7 ")?.visibility).toBe("private");
  expect(findByCode(lobbies, "ll-past1")).toBeUndefined();
  expect(searchLunches(lobbies, dateKey(), { start: "12:15", end: "13:00" }, "HiNdI")
    .map(lunch => lunch.id)).toEqual(["lunch-2"]);
  expect(searchLunches(lobbies, dateKey(), null, "robotics", "Mensa Garching")).toEqual([]);
  expect(searchLunches(lobbies, dateKey(), null, "startups", "Mensa Garching")
    .map(lunch => lunch.id)).toEqual(["lunch-2"]);
  expect(searchLunches(lobbies, dateKey(), null, "", "Mensa Arcisstraße")
    .every(lunch => lunch.location === "Mensa Arcisstraße")).toBe(true);
});

it("leaves later dates and clears their invites without dropping earlier bookings", () => {
  const state = restoreDemo(null);
  const weekly = state.lobbies.find(lunch => lunch.id === "lunch-2")!;
  state.lobbies = joinSeries(state.lobbies, weekly, DEMO_USER, true);
  const dates = seriesFrom(state.lobbies, weekly);
  state.invitations = dates.map(date => ({ friendId: "lina", lunchId: date.id, status: "pending" }));
  const next = depart(state, dates[1], true);
  expect(next.invitations).toEqual(state.invitations.slice(0, 1));
  expect(seriesFrom(next.lobbies, weekly).map(date => date.members.some(m => m.id === DEMO_USER.id)))
    .toEqual([true, false, false, false]);
  const hosted = { ...dates[0], host: DEMO_USER };
  expect(depart({ ...state, lobbies: [hosted] }, hosted, false).lobbies).toEqual([]);
});
