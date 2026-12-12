import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER, restoreDemo, type Lobby, type Member } from "./model";
import { recap } from "../packages/lunch-core/src/recap";
import { Recap } from "./Recap";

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
    expect(at("2026-03-30T12:00Z", ...history, lunch("2026-03-30", amina)).streak.current).toBe(1);
  });

  it("requires a finished group lunch with this user", () => {
    const today = lunch("2026-06-02", sophie);
    const others = { ...lunch("2026-05-28"), members: [sophie, luca] };
    const history = [today, others, lunch("2026-06-01"), lunch("2026-06-03", amina)];
    expect(at("2026-06-02T10:44:59Z", ...history).streak.current).toBe(0);
    expect(at("2026-06-02T10:45Z", ...history).streak.current).toBe(1);
    expect(recap({ ...demo, user: null }).streak.best).toBe(0);
  });

  it("gives a new account a way to start", () => {
    const html = renderToStaticMarkup(createElement(Recap, { state: { ...demo, lobbies: [] } }));
    expect(html).toContain("Lunch streak");
    expect(html).toContain("someone new");
  });
});
