import { expect, it } from "vitest";
import { createRooms } from "../server/rooms";
import { DEMO_USER, initialState, type Lobby } from "./model";

const lunch: Lobby = {
  ...initialState().lobbies[0], host: DEMO_USER, members: [DEMO_USER], capacity: 3,
  title: "Lunch break", date: "2099-12-18", time: "12:00", location: "Mensa Garching",
  visibility: "private", meetingSpot: "Windows", tableNumber: 8,
};

function setup(now = Date.now) {
  const request = createRooms(now);
  const code = request({ op: "open", lunch, client: "host" }).lunch.inviteCode;
  const issue = (client = "host") => request({ op: "guestLink", code, client }).guestToken!;
  const roster = () => request({ op: "get", code, client: "host" });
  return { request, code, issue, roster };
}

it("limits issuing links to attendees and keeps the room code and roster out of previews", () => {
  const { request, code, issue, roster } = setup();
  expect(() => issue("stranger")).toThrow(/join/i);
  request({ op: "join", client: "attendee", code });
  request({ op: "send", client: "host", code, text: "Private chat" });
  const token = issue("attendee");
  expect(token).toMatch(/^[a-zA-Z0-9_-]{20,}$/);
  expect(issue()).not.toBe(token);
  expect(roster().guestToken).toBeUndefined();
  expect(request({ op: "guestPreview", token, client: "visitor" })).toEqual({
    status: "available",
    lunch: { title: "Lunch break", date: "2099-12-18", time: "12:00", location: "Mensa Garching" },
  });
  expect(() => request({ op: "guestPreview", token: code, client: "visitor" })).toThrow(/unavailable/i);
});

it("consumes a link only after a valid join and restores the same seat on refresh or retry", () => {
  const { request, issue, roster } = setup();
  const token = issue();
  const join = (client: string, name: string) => request({ op: "guestJoin", token, client, name });
  for (const invalid of ["  ", "x".repeat(41)]) expect(() => join("first", invalid)).toThrow(/name/i);
  const confirmed = join("first", "  Renée  ");
  expect(confirmed).toMatchObject({
    status: "joined", name: "Renée", lunch: { meetingSpot: "Windows", tableNumber: 8 },
  });
  expect(confirmed.lunch).not.toHaveProperty("inviteCode");
  expect(request({ op: "guestPreview", token, client: "first" })).toEqual(confirmed);
  expect(join("first", "Changed")).toEqual(confirmed);
  expect(() => join("second", "Sam")).toThrow(/used/i);
  expect(() => request({ op: "guestLeave", token, client: "second" })).toThrow(/used/i);
  expect(roster().lunch.members).toEqual([DEMO_USER, expect.objectContaining({ name: "Renée" })]);
});

it("releases the seat to the queue on departure without reactivating the link", () => {
  const { request, issue, code, roster } = setup();
  const token = issue();
  request({ op: "guestJoin", token, client: "visitor", name: "Sam" });
  request({ op: "join", client: "another", code });
  request({ op: "wait", client: "waiting", code });
  expect(request({ op: "guestLeave", token, client: "visitor" }).status).toBe("left");
  expect(roster().lunch.members).toHaveLength(2);
  expect(request({ op: "get", client: "waiting", code }).offered).toBe(true);
  for (const client of ["visitor", "other"]) {
    expect(() => request({ op: "guestJoin", token, client, name: "Sam" })).toThrow(/used/i);
  }
});

it("checks seat availability at redemption and protects outstanding waitlist offers", () => {
  const { request, issue, code } = setup();
  const token = issue();
  const join = () => request({ op: "guestJoin", token, client: "waiting", name: "Sam" });
  request({ op: "join", client: "other", code });
  request({ op: "join", client: "last", code });
  expect(() => issue()).toThrow(/full/i);
  expect(() => join()).toThrow(/full/i);
  request({ op: "wait", client: "waiting", code });
  request({ op: "leave", client: "last", code });
  expect(() => issue()).toThrow(/waitlist/i);
  expect(() => join()).toThrow(/waitlist/i);
  request({ op: "withdraw", client: "waiting", code });
  expect(join().status).toBe("joined");
});

it("closes invitations on cancellation or at the end of lunch", () => {
  // Lunches last until the Mensa closes: 14:00 on Fridays in Munich.
  const end = Date.parse("2099-12-18T13:00:00Z");
  let now = end - 1;
  const { issue, request, code } = setup(() => now);
  const token = issue();
  const join = () => request({ op: "guestJoin", token, client: "visitor", name: "Sam" });
  now = end;
  expect(() => issue()).toThrow(/ended/i);
  expect(() => join()).toThrow(/ended/i);
  now = end - 1;
  request({ op: "cancel", client: "host", code });
  expect(() => join()).toThrow(/cancel/i);
  expect(() => request({ op: "guestPreview", token, client: "visitor" })).toThrow(/cancel/i);
});

it("reopens a guest booking with browser storage and keeps a second browser out", async () => {
  const { guestClient } = await import("./GuestPage");
  function browser() {
    const data = new Map<string, string>();
    return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) };
  }
  const { request, issue } = setup();
  const token = issue();
  const storage = browser();
  request({ op: "guestJoin", token, name: "Sam", client: guestClient(storage) });
  expect(request({ op: "guestPreview", token, client: guestClient(storage) }).name).toBe("Sam");
  expect(() => request({ op: "guestPreview", token, client: guestClient(browser()) })).toThrow(/used/i);
});

it("prevents one browser from claiming two links for the same date", () => {
  const { request, issue } = setup();
  const join = () => request({ op: "guestJoin", token: issue(), client: "visitor", name: "Sam" });
  expect(join().status).toBe("joined");
  expect(() => join()).toThrow(/already joined/i);
});
