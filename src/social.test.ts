import { expect, it } from "vitest";
import { createLobby, dateKey, DEMO_USER, restoreDemo, updateLobby } from "./model";

it("keeps the host's first-timer choice through creation, reload and edit", () => {
  const demo = restoreDemo(null);
  expect(demo.lobbies[0].newcomers).toBe(true);
  const input = { ...demo.lobbies[0], tableNumber: undefined, newcomers: true };
  const lunch = createLobby(input, DEMO_USER);
  const restored = restoreDemo(JSON.stringify({ ...demo, lobbies: [lunch] })).lobbies[0];
  expect(restored.newcomers).toBe(true);
  expect(updateLobby(restored, { ...input, newcomers: false }, DEMO_USER).newcomers).toBe(false);
});

import { recommendLunches, matchReason } from "./model";
it("prioritizes the requested mood while retaining schedule and language constraints", () => {
  const state = restoreDemo(null);
  const picks = recommendLunches(state.lobbies, { languages: ["English"], topics: [], mood: "Networking" }, DEMO_USER.id);
  expect(picks[0].lobby.mood).toBe("Networking");
  expect(matchReason(picks[0])).toContain("Networking");
  expect(picks.every(m => m.sharedLanguages.includes("English"))).toBe(true);
});

import { surprisePick } from "./model";
it("offers an unfamiliar topic without relaxing availability, venue or language", () => {
  const { lobbies } = restoreDemo(null);
  const matches = recommendLunches(lobbies, { languages: ["English"], topics: ["Tech & ideas"] }, DEMO_USER.id);
  const first = surprisePick(matches, dateKey(), null, [], "lunch-1", () => 0);
  expect(first?.lobby.id).toBe("lunch-4");
  expect(surprisePick(matches, dateKey(), { start:"13:30", end:"14:00" }, [], "lunch-1")).toBeUndefined();
  expect(surprisePick(matches, dateKey(), null, ["lunch-4"], "lunch-1")).toBeUndefined();
});

import { lastMinute } from "./model";
it("shows starts in the next 15 minutes on campus, including boundaries and excluding past times", () => {
  const { lobbies } = restoreDemo(null);
  const match = recommendLunches(lobbies, { languages: [], topics: [] }, DEMO_USER.id)[0];
  const options = ["12:15", "12:16", "11:59", "12:00"].map(time =>
    ({ ...match, lobby: { ...match.lobby, date: "2026-07-14", time } }));
  expect(lastMinute(options, new Date("2026-07-14T10:00:00Z")).map(l => l.time)).toEqual(["12:00","12:15"]);
  expect(lastMinute(options, new Date("2026-07-14T10:00:01Z")).map(l => l.time)).toEqual(["12:15"]);
  expect(lastMinute(options, new Date("2026-07-15T10:00:00Z"))).toEqual([]);
});

import { searchLunches, blindPreview } from "./model";
it("keeps the host out of blind previews, search and recommendation explanations until booking", () => {
  const demo = restoreDemo(null);
  const picks = recommendLunches(demo.lobbies, { languages: [], topics: [] }, DEMO_USER.id, { friends: ["sophie"] });
  const pick = picks.find(m => m.lobby.id === "lunch-1")!;
  expect(matchReason(pick, true)).not.toContain("Sophie");
  expect(blindPreview(pick.lobby, true)).toBe(true);
  expect(blindPreview({...pick.lobby, members:[...pick.lobby.members, DEMO_USER]}, true)).toBe(false);
  expect(searchLunches([pick.lobby], dateKey(), null, "Sophie", undefined, true)).toEqual([]);
  expect(restoreDemo(JSON.stringify({...demo, blind: true})).blind).toBe(true);
});

import { lunchStart } from "../packages/lunch-core/src/lunch";
import { nextOpenDay } from "./model";
import { hungryChoice, watchUntil } from "../packages/lunch-core/src/hungry";
it("matches immediate starts, respects class breaks and shows a future fallback without booking", () => {
  const state = restoreDemo(null);
  const matches = recommendLunches(state.lobbies, { languages: [], topics: [] }, DEMO_USER.id);
  const today = state.lobbies[0].date;
  const now = lunchStart(state.lobbies[0]) - 10 * 60_000;
  const until = watchUntil(30,now);
  expect(hungryChoice(state, matches, now, until).lunch?.time).toBe("12:00");
  expect(hungryChoice(state, matches, now, until).immediate).toBe(true);
  state.timetable[today] = [];
  expect(hungryChoice(state, matches, now, until).lunch?.date).toBe(nextOpenDay(today));
  expect(hungryChoice(state, matches, now, until).immediate).toBe(false);
  expect(watchUntil(0,now)).toBe(0);
});

it("changes the balance of familiar faces and fresh topics without dropping eligible lunches", () => {
  const state = restoreDemo(null);
  const known = state.lobbies.find(l => l.id === "lunch-1")!;
  const topic = state.lobbies.find(l => l.id === "lunch-2")!;
  const newFace = { id: "new", name: "New", avatar: 11 };
  const group = { ...topic, members: [newFace], host: newFace };
  const fresh = { ...group, category: "Arts & music" as const, id: "fresh", mood: "Quiet lunch" as const };
  const lunches = [...state.lobbies.filter(l => l.date < dateKey()), known, group, fresh];
  const preferences = { languages: ["English"], topics: [topic.category] };
  const order = (variety?: "Familiar" | "Balanced" | "Adventurous", quiet = false) =>
    recommendLunches(lunches, { ...preferences, mood: quiet ? "Quiet lunch" : undefined },
      DEMO_USER.id, { friends: ["sophie"], variety }).map(m => m.lobby.id);
  expect(order()).toEqual(order("Balanced"));
  expect(order()[0]).toBe(group.id);
  expect(order("Familiar")[0]).toBe(known.id);
  expect(order("Adventurous")[0]).toBe(fresh.id);
  expect(order("Familiar", true)[0]).toBe(fresh.id);
  expect(order("Adventurous").sort()).toEqual(order().sort());
  expect(restoreDemo(JSON.stringify({ ...state, variety: "Familiar" })).variety).toBe("Familiar");
});
