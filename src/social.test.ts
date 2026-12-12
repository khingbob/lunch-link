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
