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
  expect(surprisePick(matches, dateKey(), { start:"12:00", end:"13:00" }, [], "lunch-1")).toBeUndefined();
  expect(surprisePick(matches, dateKey(), null, ["lunch-4"], "lunch-1")).toBeUndefined();
});
