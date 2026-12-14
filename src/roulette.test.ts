import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Roulette } from "./Roulette";
import { expect, it } from "vitest";
import { dateKey, DEMO_USER, openDay, restoreDemo, type Demo } from "./model";
import { confirmRoulette, rouletteGroups, roulettePick } from "../packages/lunch-core/src/roulette";

const date = openDay(1);
const hours = { start: "12:00", end: "12:45", date };
function demo(languages = ["English"]): Demo {
  return {
    ...restoreDemo(null), user: DEMO_USER,
    preferences: { languages, topics: [], interests: ["Side projects"], mensa: "Mensa Arcisstraße" },
  };
}

it("offers distinct trios at the selected Mensa and prioritises shared interests", () => {
  const state = demo();
  const before = structuredClone(state);
  const groups = rouletteGroups(state, date, hours);
  expect(groups.length).toBeGreaterThan(1);
  expect(new Set(groups.map(group => group.students.map(s => s.member.id).sort().join("/"))).size).toBe(groups.length);
  expect(groups[0].shared).toContain("Side projects");
  for (const group of groups) {
    expect(group).toMatchObject({ date, location: "Mensa Arcisstraße" });
    expect(group.time >= "12:00" && group.time < "12:45").toBe(true);
    for (const student of group.students) expect(student.start <= group.time && group.time < student.end).toBe(true);
    expect(new Set(group.students.map(s => s.member.id)).size).toBe(2);
  }
  expect(state).toEqual(before);
});

it("requires a single language and a start inside every participant's break", () => {
  const groups = rouletteGroups(demo(["German", "English"]), date, { start: "13:15", end: "14:00" });
  expect(groups.length).toBeGreaterThan(0);
  for (const group of groups) {
    expect(["English", "German"]).toContain(group.language);
    for (const student of group.students) {
      expect(student.languages).toContain(group.language);
      expect(student.start <= "13:15").toBe(true);
      expect(student.end).toBe("14:00");
    }
  }
  expect(rouletteGroups(demo([]), date, null).length).toBeGreaterThan(0);
  expect(rouletteGroups(demo(["Welsh"]), date, null)).toEqual([]);
  expect(rouletteGroups(demo(), date, { ...hours, start: "13:30", end: "14:00" })).toEqual([]);
  expect(rouletteGroups(demo(), dateKey(-1), null)).toEqual([]);
});

it("offers nothing on a day the student already has lunch, at any campus", () => {
  const state = demo();
  const booking = { ...state.lobbies[0], date, time: "11:00", members: [DEMO_USER] };
  state.lobbies.push(booking);
  expect(rouletteGroups(state, date, hours)).toEqual([]);
  booking.date = openDay(2);
  expect(rouletteGroups(state, date, hours).length).toBeGreaterThan(0);
});

it("excludes busy students and rechecks the preview before confirmation", () => {
  const state = demo();
  const match = rouletteGroups(state, date, hours)[0];
  const busy = match.students[0].member;
  state.lobbies.push({ ...state.lobbies[0], date, time: "12:15", members: [busy] });
  const remaining = rouletteGroups(state, date, hours);
  expect(remaining.length).toBeGreaterThan(0);
  expect(remaining.flatMap(g => g.students.map(s => s.member.id))).not.toContain(busy.id);
  expect(() => confirmRoulette(state, match)).toThrow(/already have a lunch/);
});

it("confirms the preview as a private lunch with only the displayed members", () => {
  const state = demo();
  const match = rouletteGroups(state, date, null)[0];
  const lunch = confirmRoulette(state, match);
  expect(lunch).toMatchObject({
    date, time: match.time, capacity: 3, visibility: "private", location: "Mensa Arcisstraße",
    languages: [match.language], meetingSpot: "Main entrance",
  });
  expect(lunch.members).toEqual([...match.students.map(s => s.member), DEMO_USER]);
  expect(lunch.host.id).not.toBe(DEMO_USER.id);
  expect(confirmRoulette(state, match).id).not.toBe(lunch.id);
  expect(restoreDemo(JSON.stringify({ ...state, lobbies: [lunch] })).lobbies).toContainEqual(lunch);
});

it("starts from tied best matches and rerolls without repeats until all groups have been seen", () => {
  const groups = rouletteGroups(demo(), date, hours);
  expect(roulettePick(groups, 0, 0)).not.toEqual(roulettePick(groups, 0.99, 0));
  expect(roulettePick(groups, 0.99, 0)?.shared).toEqual(["Side projects"]);
  const cycle = groups.map((_, turn) => roulettePick(groups, 0.99, turn));
  expect(new Set(cycle).size).toBe(groups.length);
  expect(roulettePick(groups, 0.99, groups.length)).toEqual(cycle[0]);
  expect(roulettePick([], 0, 0)).toBeUndefined();
});

it("previews the plan before joining and hides booking actions without a match", () => {
  function preview(state: Demo) {
    return renderToStaticMarkup(createElement(Roulette, {
      state, date, hours, onConfirm: () => { throw new Error("Booked during preview"); }, onCancel: () => {},
    }));
  }
  const plan = preview(demo());
  expect(plan).toMatch(/12:(00|15|30)/);
  expect(plan).not.toMatch(/12:\d\d–/);
  expect(plan).toContain("Mensa Arcisstraße");
  expect(plan).toContain("Reroll");
  expect(plan).toContain("Confirm lunch");
  const noMatch = preview(demo(["Welsh"]));
  expect(noMatch).toContain("No group");
  expect(noMatch).toContain("English, French, German, Spanish");
  expect(preview(demo(["Spanish"]))).not.toContain("Reroll");
  expect(noMatch).not.toContain("Confirm lunch");
});
