import { expect, it } from "vitest";
import { createRooms } from "../server/rooms";
import { DEMO_USER, initialState, type Lobby } from "./model";

const lunch: Lobby = {
  ...initialState().lobbies[0], host: DEMO_USER, members: [DEMO_USER], capacity: 3,
  date: "2099-12-18", time: "12:00", series: { id: "series", frequency: "weekly" },
};
const host = "device-host";
const other = "device-other";
const friend = { id: "leo", name: "Leo", avatar: 14 };

function room(snapshot = lunch) {
  const request = createRooms();
  const opened = request({ op: "open", lunch: snapshot, client: host });
  const code = opened.lunch.inviteCode;
  return { request, opened, code };
}

it("shares one date and personalizes the same roster for each device", () => {
  const { request, opened, code } = room();
  expect(code).toMatch(/^LL-R-[A-F0-9]{10}$/);
  expect(opened.lunch).toMatchObject({ host: DEMO_USER, members: [DEMO_USER], id: lunch.id });
  expect(opened.lunch.series).toBeUndefined();
  const visitor = request({ op: "get", code: code.toLowerCase(), client: other });
  expect(visitor.lunch.host.id).not.toBe(DEMO_USER.id);
  const joined = request({ op: "join", code, client: other });
  expect(joined.lunch.members).toEqual([visitor.lunch.host, DEMO_USER]);
  const roster = request({ op: "get", code, client: host });
  expect(roster.lunch.members[0]).toEqual(DEMO_USER);
  expect(roster.lunch.members[1].name).not.toBe(visitor.lunch.host.name);
  expect(JSON.stringify([roster, joined])).not.toContain("device-");
  expect(request({ op: "join", code, client: other })).toEqual(joined);
  expect(request({ op: "open", client: host, lunch }).lunch.inviteCode).not.toBe(code);
});

it("accepts both seats together or neither and protects host-only actions", () => {
  const { request, code } = room();
  expect(() => request({ op: "join", client: other, code, friend: DEMO_USER })).toThrow();
  request({ op: "join", client: other, code, friend });
  expect(() => request({ op: "join", client: "third", code })).toThrow(/full/i);
  request({ op: "leave", client: other, code });
  expect(() => request({ op: "join", client: "third", code, friend: { ...friend, id: "amy" } })).toThrow(/full/i);
  expect(request({ op: "get", code, client: host }).lunch.members).toEqual([DEMO_USER, friend]);
  expect(() => request({ op: "cancel", client: other, code })).toThrow(/host/i);
  expect(() => request({ op: "leave", client: host, code })).toThrow(/host/i);
  request({ op: "cancel", client: host, code });
  expect(request({ op: "get", client: other, code }).cancelled).toBe(true);
  expect(() => request({ op: "join", client: other, code })).toThrow(/cancel/i);
});

it("creates rooms for unjoined guests without conferring membership or host rights", () => {
  const { request, code, opened } = room({ ...lunch, host: friend, members: [friend] });
  expect(opened.lunch.members).toEqual([friend]);
  expect(() => request({ op: "cancel", code, client: host })).toThrow(/host/);
  expect(() => request({ op: "get", code: "missing", client: host })).toThrow(/invite/i);
  expect(() => room({ ...lunch, members: [] })).toThrow();
});

it("shows live arrivals only to attendees, translating local IDs and clearing on departure", () => {
  const { request, code } = room();
  const post = (status: string) => request({ op: "arrival", code, client: other, status });
  expect(() => post("I’m here")).toThrow(/join/i);
  request({ op: "join", code, client: other });
  expect(() => post("unknown")).toThrow(/status/i);
  expect(post("On my way").statuses).toEqual({ you: "On my way" });
  post("5 min late");
  const remote = request({ op: "get", code, client: host });
  expect(remote.statuses).toEqual({ [remote.lunch.members[1].id]: "5 min late" });
  expect(request({ op: "get", code, client: "outside" }).statuses).toEqual({});
  expect(post("").statuses).toEqual({});
  post("I’m here");
  request({ op: "leave", code, client: other });
  expect(request({ op: "get", code, client: host }).statuses).toEqual({});
});

it("keeps bounded, temporary messages private to attendees while lunch is active", () => {
  const { request, code } = room();
  const send = (text: string) => request({ op: "send", text, client: other, code });
  expect(() => send("hi")).toThrow(/join/i);
  request({ op: "join", client: other, code });
  expect(() => send("  ")).toThrow(/message/i);
  expect(() => send("a".repeat(501))).toThrow(/message/i);
  expect(send("  hello  ").messages).toEqual([{ name: "You", text: "hello", at: expect.any(Number) }]);
  const remote = request({ op: "get", client: host, code });
  expect(remote.messages[0].name).toBe(remote.lunch.members[1].name);
  expect(request({ op: "get", client: "outside", code }).messages).toEqual([]);
  expect(request({ op: "leave", client: other, code }).messages).toEqual([]);
  expect(request({ op: "cancel", client: host, code }).messages).toEqual([]);
});

it.each([["2099-12-18", "11:45"], ["2099-07-18", "10:45"]])(
  "expires messages exactly at 12:45 in Munich on %s", (date, utc) => {
    const end = Date.parse(date + "T" + utc + ":00Z");
    let now = end - 1;
    const request = createRooms(() => now);
    const code = request({ op: "open", lunch: { ...lunch, date }, client: host }).lunch.inviteCode;
    const send = () => request({ op: "send", client: host, text: "Hi!", code });
    expect(send().messages).toHaveLength(1);
    now = end;
    expect(request({ op: "get", client: host, code })).toMatchObject({ chatEnded: true, messages: [] });
    expect(() => send()).toThrow(/ended/i);
    now -= 1;
    expect(request({ op: "get", client: host, code }).messages).toEqual([]);
  },
);
