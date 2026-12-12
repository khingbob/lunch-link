import { describe, expect, it } from "vitest";
import {
  dateKey, DEMO_USER, initialState, joinLobby, recommendLunches, lunchRound, matchReason,
  matchesOn, browseOrder,
} from "./model";

const today = dateKey();
const user = DEMO_USER.id;
const state = initialState();
const preferences = { languages: [], topics: [] };
const matches = recommendLunches(state.lobbies, preferences, user);
describe("one lunch at a time", () => {
  it("offers three distinct ranked choices, then search, with undo on the last pass", () => {
    const passed: string[] = [];
    for (let i = 0; i < 3; i++) {
      const round = lunchRound(matches, today, null, passed);
      expect(round.pick).toEqual(matches[i]);
      expect(round.total).toBe(3);
      passed.push(round.pick!.lobby.id);
    }
    expect(lunchRound(matches, today, null, passed).pick).toBeUndefined();
    expect(lunchRound(matches, today, null, passed.slice(0, -1)).pick).toEqual(matches[2]);
    expect(lunchRound(matches, today, null, []).pick).toEqual(matches[0]);
  });
  it("stops early if the only lunch in a break was passed", () => {
    const time = { start: "12:15", end: "13:00", date: today };
    const round = lunchRound(matches, today, time, []);
    expect(round.total).toBe(1);
    expect(round.pick?.lobby.time).toBe("12:15");
    expect(lunchRound(matches, today, time, [round.pick!.lobby.id]).pick).toBeUndefined();
    expect(lunchRound(matches, dateKey(1), null, []).total).toBe(0);
  });
  it("uses shared interests, friends and languages and explains the choice", () => {
    const ranked = recommendLunches(state.lobbies, { languages: ["Hindi"], topics: ["Tech & ideas"] }, user, { friends: ["daniel"] });
    const first = lunchRound(ranked, today, null, []).pick!;
    expect(first.lobby.id).toBe("lunch-2");
    expect(matchReason(first)).toContain("Daniel");
    expect(matchReason(first)).toContain("Tech & ideas");
    expect(matchReason({ ...first, friendsAtTable: [], pastLunchMates: [], topicMatch: false })).toContain("Hindi");
  });
  it("explains specific matched interests ahead of broad topics", () => {
    const ranked = recommendLunches(state.lobbies, {
      languages: ["English"],
      topics: [],
      interests: ["AI & machine learning"],
    }, user);
    expect(ranked[0].lobby.id).toBe("lunch-2");
    expect(matchReason(ranked[0])).toContain("AI & machine learning");
  });
  it("keeps unavailable, private, booked and overlapping lunches out of the round", () => {
    const lobbies = [...state.lobbies];
    lobbies[0] = joinLobby(lobbies[0], DEMO_USER);
    const available = recommendLunches(lobbies, preferences, user);
    expect(lunchRound(available, today, null, []).total).toBe(1);
    expect(lunchRound(available, today, null, []).pick?.lobby.time).toBe("13:00");
  });
});

it("previews only lunches that fit the whole break", () => {
  expect(matchesOn(matches, today, { start: "11:30", end: "12:30" })).toHaveLength(0);
  expect(matchesOn(matches, today, { start: "12:00", end: "13:00" })).toHaveLength(2);
  expect(matchesOn(matches, dateKey(2), null)).toHaveLength(0);
});

it("shows new open tables first in search while keeping passed lunches findable", () => {
  const publicLunches = state.lobbies.filter(l => l.date === today && l.visibility === "public");
  const passed = matches.slice(0, 3).map(m => m.lobby.id);
  const results = browseOrder(publicLunches, matches, passed);
  expect(results[0]).toBe(matches[3].lobby);
  expect(results.slice(0, 2).every(l => !passed.includes(l.id))).toBe(true);
  expect(results).toHaveLength(publicLunches.length);
  expect(publicLunches[0].id).toBe("lunch-1");
});
