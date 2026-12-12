import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LunchAgain } from "./LunchAgain";
import { DEMO_USER, restoreDemo } from "./model";
import { reunionChoices, toggleReunion } from "../packages/lunch-core/src/reunion";

const demo = { ...restoreDemo(null), user: DEMO_USER };
const [sample] = demo.lobbies;
const [sophie, daniel, amina] = sample.members;

describe("Lunch again?", () => {
  it("includes each shared lunch mate once, from the end of lunch in campus time", () => {
    const today = { ...sample, date: "2026-04-14", time: "12:00", members: [DEMO_USER, sophie, amina] };
    const previous = { ...today, date: "2026-04-13", members: [DEMO_USER, sophie] };
    const future = { ...today, date: "2026-04-15", members: [DEMO_USER, daniel] };
    const unrelated = { ...previous, members: [daniel, amina] };
    const state = { ...demo, lobbies: [previous, today, future, unrelated] };
    const before = new Date("2026-04-14T10:44:59Z");
    expect(reunionChoices(state, before).map(row => row.member)).toEqual([sophie]);
    expect(toggleReunion(state, amina.id, before)).toBe(state);
    const ended = reunionChoices(state, new Date("2026-04-14T10:45:00Z"));
    expect(ended.map(row => row.member)).toEqual([sophie, amina]);
    expect(ended.every(row => row.date === today.date)).toBe(true);
  });

  it("keeps picks private, reveals only mutual matches and lets either pick be undone", () => {
    expect(reunionChoices(demo).every(row => !row.matched && !row.selected)).toBe(true);
    const single = toggleReunion(demo, daniel.id);
    expect(reunionChoices(single).some(row => row.matched)).toBe(false);
    const both = toggleReunion(single, sophie.id);
    const restored = restoreDemo(JSON.stringify(both));
    const choices = reunionChoices(restored);
    expect(choices.filter(row => row.selected).map(row => row.member)).toEqual([sophie, daniel]);
    expect(choices.filter(row => row.matched).map(row => row.member)).toEqual([sophie]);
    const undone = toggleReunion(restored, sophie.id);
    expect(reunionChoices(undone)).toEqual(reunionChoices(single));
    expect(reunionChoices(toggleReunion(undone, daniel.id))).toEqual(reunionChoices(demo));
    expect(both.invitations).toBe(demo.invitations);
    expect(both.friends).toBe(demo.friends);
    expect(both.lobbies).toBe(demo.lobbies);
  });

  it("ignores stale or malformed choices and never shows another user's picks", () => {
    const saved = toggleReunion(demo, sophie.id);
    expect(reunionChoices({ ...saved, user: daniel }).every(row => !row.selected && !row.matched)).toBe(true);
    expect(reunionChoices({ ...saved, user: null })).toEqual([]);
    expect(reunionChoices({ ...saved, lobbies: [] })).toEqual([]);
    const broken = restoreDemo(JSON.stringify({ ...saved, reunion: { ownerId: DEMO_USER.id, picks: "sophie" } }));
    expect(reunionChoices(broken).every(row => !row.selected)).toBe(true);
    expect(toggleReunion(demo, DEMO_USER.id)).toBe(demo);
  });
});

it("shows a match only when both people have picked each other", () => {
  const panel = (state: ReturnType<typeof restoreDemo>) =>
    renderToStaticMarkup(createElement(LunchAgain, { state, onChange() {} }));
  expect(panel(demo)).not.toContain("Mutual match");
  const single = toggleReunion(demo, daniel.id);
  expect(panel(single)).toContain('aria-pressed="true"');
  expect(panel(single)).not.toContain("Mutual match");
  expect(panel(toggleReunion(single, sophie.id))).toContain("Mutual match");
  expect(panel({ ...demo, lobbies: [] })).toContain("after your first lunch");
});
