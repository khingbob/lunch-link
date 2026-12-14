import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER, restoreDemo, type Lobby, type Member } from "./model";
import { friendshipGraph, recap } from "../packages/lunch-core/src/recap";
import { Recap, Streak } from "./Recap";

const demo = { ...restoreDemo(null), user: DEMO_USER };
const [sample] = demo.lobbies;
const [sophie, daniel, amina, luca] = sample.members;

function lunch(date: string, ...mates: Member[]): Lobby {
  return { ...sample, id: date, date, time: "12:00", members: [DEMO_USER, ...mates] };
}

function at(now: string, ...lobbies: Lobby[]) {
  return recap({ ...demo, lobbies }, new Date(now));
}

describe("Lunch streak", () => {
  it("counts a week once and only on first encounters, even across a year boundary", () => {
    const { streak } = at("2027-01-05T12:00Z",
      lunch("2027-01-04", sophie, luca), lunch("2026-12-29", amina),
      lunch("2026-12-28", daniel), lunch("2026-12-23", sophie),
    );
    expect(streak).toMatchObject({ current: 3, best: 3, weeks: [false, false, false, true, true, true] });
  });

  it("allows the rest of this week to qualify, then resets at Munich midnight on Monday", () => {
    const history = [lunch("2026-03-16", sophie), lunch("2026-03-23", sophie)];
    expect(at("2026-03-29T21:59Z", ...history).streak.current).toBe(1);
    expect(at("2026-03-29T22:00Z", ...history).streak).toMatchObject({ current: 0, best: 1 });
    expect(at("2026-03-30T12:30Z", ...history, lunch("2026-03-30", amina)).streak.current).toBe(1);
  });

  it("requires a finished group lunch with this user", () => {
    const today = lunch("2026-06-02", sophie);
    const others = { ...lunch("2026-05-28"), members: [sophie, luca] };
    const history = [today, others, lunch("2026-06-01"), lunch("2026-06-03", amina)];
    expect(at("2026-06-02T12:29:59Z", ...history).streak.current).toBe(0);
    expect(at("2026-06-02T12:30Z", ...history).streak.current).toBe(1);
    expect(recap({ ...demo, user: null }).streak.best).toBe(0);
  });

  it("gives a new account a way to start", () => {
    const html = renderToStaticMarkup(createElement(Streak, { state: { ...demo, lobbies: [] } }));
    expect(html).toContain("Lunch streak");
    expect(html).toContain("someone new");
  });
});

describe("Lunch Wrapped", () => {
  it("uses Munich semester boundaries and counts only genuinely new people", () => {
    const history = [
      lunch("2026-03-31", sophie),
      { ...lunch("2026-04-01", sophie, daniel), host: DEMO_USER },
      lunch("2026-09-30", daniel, amina), lunch("2026-10-01", amina, luca),
    ];
    expect(at("2026-09-30T21:59Z", ...history).wrapped).toMatchObject({
      semester: "Summer 2026", lunches: 2, hosted: 1, people: 3, newPeople: 2, topic: sample.category,
    });
    expect(at("2026-09-30T22:00Z", ...history).wrapped).toMatchObject({
      semester: "Winter 2026/27", lunches: 0, slides: [],
    });
    expect(at("2027-01-15T12:00Z", ...history).wrapped).toMatchObject({
      semester: "Winter 2026/27", lunches: 1, people: 2, newPeople: 1, hosted: 0,
    });
  });

  it("uses each lunch once for the top topic and handles ties", () => {
    const food = { ...lunch("2026-04-03", sophie), category: "Food & culture" as const };
    const other = lunch("2026-04-02", sophie, amina);
    const now = "2026-04-10T12:00Z";
    expect(at(now, food, other).wrapped.topic).toBeNull();
    const { wrapped } = at(now, food, other, { ...food, id: "third", date: "2026-04-04" });
    expect(wrapped.topic).toBe(food.category);
    expect(wrapped.slides.map(s => s.value)).toEqual(["3", "2", food.category]);
  });

  it("keeps the story collapsed until requested", () => {
    const html = renderToStaticMarkup(createElement(Recap, { state: demo }));
    expect(html).toContain("Lunch Wrapped");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("Next");
  });
});

describe("Friendship graph", () => {
  it("counts shared lunches across semesters and marks only saved friends", () => {
    const state = {
      ...demo, friends: [daniel.id, luca.id],
      lobbies: [
        lunch("2026-05-04", daniel, amina), lunch("2026-02-14", daniel, sophie),
        lunch("2026-05-05", luca), { ...lunch("2026-05-02"), members: [luca, amina] },
      ],
    };
    const { mates } = recap(state, new Date("2026-05-04T12:30Z"));
    expect(mates.map(m => m.member.id).sort()).toEqual([amina.id, daniel.id, sophie.id].sort());
    expect(mates[0]).toMatchObject({ member: daniel, friend: true, lunches: 2, latest: "2026-05-04" });
    expect(mates.filter(m => !m.friend)).toHaveLength(2);
    expect(friendshipGraph(mates, amina.id)?.selected.member).toBe(amina);
    expect(friendshipGraph(mates, luca.id)?.selected.member).toBe(daniel);
  });

  it("keeps all past lunch mates reachable in groups of six, even with repeated names", () => {
    const guests = Array.from({ length: 14 }, (_, i) => ({ ...sophie, id: "guest-" + i }));
    const { mates } = at("2026-06-02T12:00Z", lunch("2026-06-01", ...guests));
    const first = friendshipGraph(mates, null)!;
    expect(first.nodes).toHaveLength(6);
    const second = friendshipGraph(mates, first.next)!;
    const third = friendshipGraph(mates, second.next)!;
    const shown = [...first.nodes, ...second.nodes, ...third.nodes];
    expect(new Set(shown.map(m => m.member.id)).size).toBe(14);
    expect(friendshipGraph(mates, third.previous)?.nodes).toEqual(second.nodes);
    expect(friendshipGraph([], null)).toBeNull();
  });

  it("does not render names until expanded", () => {
    const html = renderToStaticMarkup(createElement(Recap, { state: demo }));
    expect(html).toContain("Friendship graph");
    expect(html).not.toContain(sophie.name);
  });
});
