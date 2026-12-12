import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BringFriend } from "./BringFriend";
import { describe, expect, it } from "vitest";
import { dateKey, DEMO_USER, restoreDemo, type Demo, type Lobby } from "./model";
import { joinPair, pairFriends } from "../packages/lunch-core/src/pair";

const demo = restoreDemo(null);
const past = demo.lobbies.find(l => l.id === "demo-past-1")!;
const lina = past.members.find(m => m.id === "lina")!;
const lunch: Lobby = {
  ...demo.lobbies[1], id: "pair", date: dateKey(), time: "12:00", capacity: 3,
  visibility: "public", members: [demo.lobbies[1].host], series: { id: "pair", frequency: "weekly" },
};
const later = { ...lunch, id: "next", date: dateKey(7) };
const state: Demo = { ...demo, user: DEMO_USER, lobbies: [lunch, later, past], friends: [lina.id] };

describe("bring a friend", () => {
  it("takes the final two seats on just the selected date and resolves only the matching invitation", () => {
    const pending = { lunchId: lunch.id, friendId: lina.id, status: "pending" } as const;
    const invitations = [pending, { ...pending, lunchId: later.id }, { ...pending, friendId: "other" }];
    const next = joinPair({ ...state, invitations }, lunch.id, lina.id);
    expect(next.lobbies[0].members).toEqual([lunch.host, DEMO_USER, lina]);
    expect(next.lobbies.slice(1)).toEqual([later, past]);
    expect(next.invitations).toEqual([{ ...pending, status: "accepted" }, ...invitations.slice(1)]);
    expect(lunch.members).toEqual([lunch.host]);
    expect(pending.status).toBe("pending");
  });

  it("keeps both seats after reloading the weekly demo and leaves later dates open", () => {
    const joined = joinPair({ ...demo, user: DEMO_USER, friends: [lina.id] }, "lunch-2", lina.id);
    const reloaded = restoreDemo(JSON.stringify(joined));
    const dates = reloaded.lobbies.filter(l => l.series?.id === "lunch-2");
    expect(dates.map(l => l.members.filter(m => [DEMO_USER.id, lina.id].includes(m.id))))
      .toEqual([[DEMO_USER, lina], [], [], []]);
  });

  it("only offers known friends and refuses a removed friend or a signed-out user", () => {
    expect(pairFriends(state)).toEqual([lina]);
    expect(() => joinPair({ ...state, friends: [] }, lunch.id, lina.id)).toThrow(/friend/i);
    expect(() => joinPair({ ...state, user: null }, lunch.id, lina.id)).toThrow();
    expect(() => joinPair({ ...state, friends: ["you"] }, lunch.id, "you")).toThrow();
  });

  it("rejects a missing or past lunch, a single seat and anyone already attending", () => {
    for (const current of [
      { ...lunch, id: "different" }, { ...lunch, date: dateKey(-1) }, { ...lunch, capacity: 2 },
      ...[lina, DEMO_USER].map(m => ({ ...lunch, capacity: 4, members: [lunch.host, m] })),
    ]) {
      const before = [...current.members];
      expect(() => joinPair({ ...state, lobbies: [current, past] }, lunch.id, lina.id)).toThrow();
      expect(current.members).toEqual(before);
    }
  });

  it.each([lina, DEMO_USER])("checks $name’s bookings across venues before adding either person", member => {
    const other: Lobby = { ...lunch, id: "elsewhere", location: "Mensa Martinsried", time: "12:30", members: [member] };
    const busy = { ...state, lobbies: [...state.lobbies, other] };
    expect(() => joinPair(busy, lunch.id, lina.id)).toThrow(/overlap|busy/i);
    expect(busy.lobbies[0].members).toEqual([lunch.host]);
  });

  it("requires the selected private date’s code for both guests", () => {
    const privateState: Demo = { ...state, lobbies: [{ ...lunch, visibility: "private" }, past] };
    for (const code of [undefined, "LL-WRONG"]) {
      expect(() => joinPair(privateState, lunch.id, lina.id, code)).toThrow(/code/i);
      expect(privateState.lobbies[0].members).toEqual([lunch.host]);
    }
    const joined = joinPair(privateState, lunch.id, lina.id, " " + lunch.inviteCode.toLowerCase());
    expect(joined.lobbies[0].members).toEqual([lunch.host, DEMO_USER, lina]);
  });
});

it("shows a compact friend option, with guidance if no friends or only one seat remain", () => {
  function preview(friends: string[], capacity = 3) {
    const current = { ...lunch, capacity };
    return renderToStaticMarkup(createElement(BringFriend, {
      state: { ...state, friends, lobbies: [current, past] }, lunch: current, onJoined() {},
    }));
  }
  expect(preview([])).toContain("Add a past lunch mate in Friends");
  expect(preview([lina.id])).toContain("Bring a friend");
  expect(preview([lina.id])).toContain("Join with Lina");
  expect(preview([lina.id], 2)).toContain("two open seats");
  expect(preview([lina.id], 2)).not.toContain("Join with Lina");
});
