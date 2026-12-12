import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LunchDNA } from "./LunchDNA";
import { lunchDNA } from "../packages/lunch-core/src/dna";
import { dateKey, DEMO_USER, joinLobby, restoreDemo, type Demo } from "./model";

const state: Demo = {
  ...restoreDemo(null), user: DEMO_USER,
  preferences: { interests: ["Side projects", "Swimming"], topics: ["Tech & ideas"], languages: ["english", "French"] },
};
const sample = state.lobbies.find(lunch => lunch.id === "lunch-2")!;
const lunch = joinLobby(sample, DEMO_USER);
const [daniel, amina, luca] = lunch.members;

describe("Lunch DNA", () => {
  it("only opens for a signed-in attendee", () => {
    expect(lunchDNA(state, sample)).toBeNull();
    expect(lunchDNA({ ...state, user: null }, lunch)).toBeNull();
  });

  it("matches the viewer's preferences against this table, independently of discovery filters", () => {
    const full = { ...lunch, capacity: lunch.members.length };
    expect(lunchDNA(state, full)).toMatchObject({
      topics: ["Side projects", "Tech & ideas"], languages: ["English"], familiar: ["Daniel"],
    });
  });

  it("counts past lunch mates once and never uses this lunch or another future booking as history", () => {
    const old = { ...lunch, id: "old", members: [DEMO_USER, amina], date: dateKey(-4) };
    const recent = { ...old, id: "recent", date: dateKey(-3) };
    const past = { ...lunch, date: dateKey(-2) };
    const next = { ...lunch, id: "next", date: dateKey(1) };
    expect(lunchDNA({ ...state, lobbies: [old, recent, past, next] }, past)?.familiar).toEqual(["Amina"]);
  });

  it("offers a clue for an actual pair of fictional students, excluding guests who leave", () => {
    const pair = { ...lunch, members: [DEMO_USER, daniel, amina] };
    const secret = lunchDNA(state, pair)?.secret;
    expect(secret?.interest).toBe("Photography");
    expect(secret?.names).toEqual(["Daniel", "Amina"]);
    expect(secret?.clue).toBeTruthy();
    expect(lunchDNA(state, { ...pair, members: [DEMO_USER, daniel] })?.secret).toBeUndefined();
  });

  it("never assigns fictional interests by name or infers them from a table's tags", () => {
    const guest = { ...amina, id: "guest-123" };
    const mixed = { ...lunch, members: [DEMO_USER, daniel, guest], tags: ["Photography"] };
    expect(lunchDNA({ ...state, preferences: null }, mixed)).toMatchObject({ topics: [], languages: [] });
    expect(lunchDNA(state, mixed)?.secret).toBeUndefined();
  });

  it("never counts the same person twice in a restored roster", () => {
    const duplicate = { ...lunch, members: [DEMO_USER, daniel, daniel] };
    const dna = lunchDNA(state, duplicate);
    expect(dna?.familiar).toEqual(["Daniel"]);
    expect(dna?.secret).toBeUndefined();
  });

  it("chooses a different clue when the lunch topic would give the answer away", () => {
    const hobbyLunch = { ...lunch, tags: ["Photography"] };
    const secret = lunchDNA(state, hobbyLunch)?.secret;
    expect(secret?.interest).toBe("Bouldering & climbing");
  });

  it("can match a saved interest with one fictional profile", () => {
    const viewer = { ...state, preferences: { interests: ["Photography"], languages: [], topics: [] } };
    expect(lunchDNA(viewer, { ...lunch, members: [DEMO_USER, daniel, luca] })?.secret?.names)
      .toEqual(["You", "Daniel"]);
  });
});

describe("Lunch DNA panel", () => {
  it("keeps the answer hidden and labels fictional clues", () => {
    const html = renderToStaticMarkup(createElement(LunchDNA, { state, lunch }));
    expect(html).toContain("Side projects");
    expect(html).toContain("English");
    expect(html).toContain("Daniel");
    expect(html).toContain("Reveal");
    expect(html).toMatch(/fictional/i);
    expect(html).not.toContain("Photography");
  });

  it("omits the panel from previews and the game when nobody shares an interest", () => {
    expect(renderToStaticMarkup(createElement(LunchDNA, { state, lunch: sample }))).toBe("");
    const solo = { ...lunch, host: DEMO_USER, members: [DEMO_USER] };
    const html = renderToStaticMarkup(createElement(LunchDNA, { state, lunch: solo }));
    expect(html).not.toContain("Reveal");
    expect(html).not.toContain("Daniel");
  });
});
