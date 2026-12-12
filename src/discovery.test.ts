import { describe, expect, it } from "vitest";
import { dateKey, DEMO_USER, initialState, joinLobby, recommendLunches } from "./model";
import { lunchRound, matchReason } from "./discovery";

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
  it("keeps unavailable, private, booked and overlapping lunches out of the round", () => {
    const lobbies = [...state.lobbies];
    lobbies[0] = joinLobby(lobbies[0], DEMO_USER);
    const available = recommendLunches(lobbies, preferences, user);
    expect(lunchRound(available, today, null, []).total).toBe(1);
    expect(lunchRound(available, today, null, []).pick?.lobby.time).toBe("13:00");
  });
});
