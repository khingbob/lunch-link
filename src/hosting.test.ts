import { expect, it } from "vitest";
import { createLobby, dateKey, DEMO_USER, joinLobby, type NewLobby } from "./model";
import { inspectHostDraft } from "../packages/lunch-core/src/hosting";

const draft: NewLobby = {
  title: "Coffee after class", description: "", languages: ["English"], category: "Campus life",
  date: dateKey(), time: "12:00", capacity: 4, visibility: "public",
};
const guest = { id: "guest", name: "Sam", avatar: 47 };

it("keeps a table optional and flags issues on the step where they can be corrected", () => {
  expect(inspectHostDraft([], draft, "once").issues).toEqual(["", "", ""]);
  const bad = { ...draft, title: "   hey   ", date: "", languages: [] };
  const [details, timing, group] = inspectHostDraft([], bad, "once").issues;
  expect(details).toMatch(/name/i);
  expect(timing).toMatch(/date/i);
  expect(group).toMatch(/language/i);
  expect(inspectHostDraft([], { ...draft, time: "" }, "once").issues[1]).toMatch(/time/i);
  expect(inspectHostDraft([], { ...draft, tableNumber: 0 }, "once").issues[1]).toMatch(/number/i);
});

it("checks all recurring dates before moving past time and place", () => {
  const later = { ...draft, date: dateKey(21), tableNumber: 24 };
  const taken = createLobby(later, guest);
  const weekly = inspectHostDraft([taken], { ...draft, tableNumber: 24 }, "weekly");
  expect(weekly.dates).toHaveLength(4);
  expect(weekly.occupied).toContain(24);
  expect(weekly.issues[1]).toMatch(/table/i);
  expect(inspectHostDraft([taken], draft, "weekly").issues[1]).toBe("");
  expect(inspectHostDraft([createLobby(later, DEMO_USER)], draft, "weekly").issues[1]).toMatch(/overlap/i);
});

it("lets hosts keep their table and detects guest conflicts when editing", () => {
  const original = joinLobby(createLobby({ ...draft, tableNumber: 9 }, DEMO_USER), guest);
  const next = createLobby({ ...draft, time: "13:00" }, guest);
  expect(inspectHostDraft([original, next], original, "once", original).issues[1]).toBe("");
  const moved = { ...original, time: "12:30" };
  expect(inspectHostDraft([original, next], moved, "once", original).issues[1]).toMatch(/overlap/i);
});
