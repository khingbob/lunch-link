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

it.each([["2099-12-18", "11:15"], ["2099-07-17", "10:15"]])(
  "closes the chat and clears messages 15 minutes after the 12:00 start in Munich on %s", (date, utc) => {
    const end = Date.parse(date + "T" + utc + ":00Z");
    let now = end - 1;
    const request = createRooms(() => now);
    const code = request({ op: "open", lunch: { ...lunch, date }, client: host }).lunch.inviteCode;
    const send = () => request({ op: "send", client: host, text: "Hi!", code });
    expect(send().messages).toHaveLength(1);
    now = end;
    expect(request({ op: "get", client: host, code })).toMatchObject({ chatEnded: true, messages: [] });
    expect(() => send()).toThrow(/closed/i);
    now -= 1;
    expect(request({ op: "get", client: host, code }).messages).toEqual([]);
  },
);

it("offers real cancellations FIFO and holds the offered seat until accepted or declined", () => {
  const { request, code } = room({ ...lunch, capacity: 2 });
  const a = "first-in-line";
  const b = "second-in-line";
  const get = (client: string) => request({ op: "get", client, code });
  const wait = (client: string) => request({ op: "wait", client, code });
  expect(() => wait(a)).toThrow(/open/i);
  request({ op: "join", client: other, code });
  expect(() => wait(other)).toThrow(/joined/i);
  expect(wait(a).position).toBe(1);
  expect(wait(a).position).toBe(1);
  expect(wait(b)).toMatchObject({ position: 2, offered: false });
  expect(get(host).position).toBeUndefined();
  expect(() => request({ op: "release", client: a, code })).toThrow(/demo/i);
  request({ op: "leave", client: other, code });
  expect(get(a)).toMatchObject({ position: 1, offered: true });
  expect(get(b)).toMatchObject({ position: 2, offered: false, reserved: true });
  expect(() => request({ op: "join", client: b, code })).toThrow(/reserved/i);
  expect(() => request({ op: "join", client: "new", code })).toThrow(/reserved/i);
  expect(request({ op: "withdraw", client: a, code }).position).toBeUndefined();
  expect(get(b)).toMatchObject({ position: 1, offered: true });
  const reply = request({ op: "join", client: b, code });
  expect(reply.lunch.members.at(-1)).toEqual(DEMO_USER);
  expect(reply.position).toBeUndefined();
});

it("simulates a seat opening and preserves other offers when two seats open", () => {
  const seed = initialState().lobbies[5];
  const { request, code } = room(seed);
  const a = "waiter1", b = "waiter2";
  request({ op: "wait", client: a, code });
  request({ op: "wait", client: b, code });
  expect(request({ op: "release", client: a, code }).offered).toBe(true);
  expect(request({ op: "release", client: b, code }).offered).toBe(true);
  expect(() => request({ op: "join", client: a, code, friend: { ...friend, id: "amy" } })).toThrow(/reserved/i);
  request({ op: "join", client: a, code });
  const joined = request({ op: "join", client: b, code });
  expect(joined.lunch.members).toHaveLength(seed.capacity);
  expect(joined.lunch.host).toEqual(seed.host);
});

it("accepts a fictional friend's response only for attendees and respects held seats", () => {
  const { request, code } = room({ ...lunch, capacity: 2 });
  const accept = (client: string) => request({ op: "acceptFriend", client, code, friend });
  expect(() => accept(other)).toThrow(/join/i);
  request({ op: "join", client: other, code });
  expect(() => accept(host)).toThrow(/full/i);
  request({ op: "wait", client: "first", code });
  request({ op: "leave", client: other, code });
  expect(() => accept(host)).toThrow(/reserved/i);
  request({ op: "withdraw", client: "first", code });
  expect(accept(host).lunch.members).toEqual([DEMO_USER, friend]);
});

it("applies host edits while preserving canonical membership, code and offers", () => {
  const { request, code } = room({ ...lunch, capacity: 2 });
  request({ op: "join", client: other, code });
  request({ op: "wait", client: "first", code });
  const edit = (client: string, capacity: number) => request({
    op: "edit", client, code, lunch: { ...lunch, title: "Meet for pizza", capacity, members: [] },
  });
  expect(() => edit(other, 3)).toThrow(/host/i);
  expect(edit(host, 3).lunch).toMatchObject({ title: "Meet for pizza", inviteCode: code, host: DEMO_USER });
  expect(request({ op: "get", client: "first", code }).offered).toBe(true);
  expect(() => edit(host, 2)).toThrow(/offer/i);
  const remote = request({ op: "get", client: other, code });
  expect(remote.lunch.members.at(-1)).toEqual(DEMO_USER);
  expect(remote.lunch.capacity).toBe(3);
});

it("keeps a shared reunion pick private until both attendees select each other after lunch", () => {
  let now = Date.parse("2099-12-18T10:00:00Z");
  const request = createRooms(() => now);
  const code = request({ op: "open", lunch, client: host }).lunch.inviteCode;
  const second = request({ op: "join", client: other, code }).lunch;
  const get = (client: string) => request({ op: "get", client, code });
  const guestId = get(host).lunch.members[1].id;
  const pick = (client: string, target: string, selected = true) => request({ op: "again", client, code, target, selected });
  expect(() => pick(host, guestId)).toThrow(/after lunch/i);
  now = Date.parse("2099-12-18T13:00:00Z");
  expect(() => pick("outsider", guestId)).toThrow();
  expect(() => pick(other, guestId)).toThrow();
  const baseline = get(other);
  expect(pick(host, guestId).picks).toEqual([guestId]);
  expect(get(other)).toEqual(baseline);
  expect(pick(other, second.host.id).mutual).toEqual([second.host.id]);
  expect(get(host).mutual).toEqual([guestId]);
  expect(get("outsider").mutual).toEqual([]);
  expect(pick(host, guestId, false).mutual).toEqual([]);
  expect(get(other).mutual).toEqual([]);
});

it("only lists explicitly offered public seats until start, respecting stop and venue", () => {
  let now = Date.parse("2099-12-18T10:35:00Z");
  const request = createRooms(() => now);
  const code = request({ op:"open", client:host, lunch }).lunch.inviteCode;
  const nearby = (client = other) => request({ op:"nearby", client, location:lunch.location }).offers;
  expect(nearby()).toEqual([]);
  expect(() => request({ op:"broadcast", selected:true, client:other, code })).toThrow();
  request({ op:"broadcast", selected:true, client:host, code });
  expect(nearby()).toHaveLength(1);
  expect(nearby(host)).toHaveLength(0);
  expect(request({ op:"nearby", client:other, location:"Mensa Martinsried" }).offers).toEqual([]);
  request({ op:"broadcast", selected:false, client:host, code });
  expect(nearby()).toEqual([]);
  request({ op:"broadcast", selected:true, client:host, code });
  now += 26*60_000;
  expect(nearby()).toEqual([]);
  const closed = request({ op:"open", client:host, lunch:{ ...lunch, visibility:"private" } });
  expect(() => request({ op:"broadcast", selected:true, client:host, code:closed.lunch.inviteCode })).toThrow();
});
