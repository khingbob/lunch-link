import { afterEach, describe, expect, it, vi } from "vitest";
import { callRooms, offlineRooms, resetOfflineRooms } from "../packages/lunch-core/src/roomClient";
import { crowdLunches } from "../packages/lunch-core/src/crowd";
import { DEMO_USER, ended } from "../packages/lunch-core/src/lunch";
import type { GuestReply, RoomReply } from "../packages/lunch-core/src/room";

describe("offline rooms", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); resetOfflineRooms(); });

  it("answers from this device with a sample chat when the server returns a web page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html></html>", { headers: { "content-type": "text/html" } })));
    const base = crowdLunches().find(l => !ended(l) && l.members.length >= 2 && l.members.length < l.capacity)!;
    vi.useFakeTimers({ now: Date.parse(base.date + "T06:00:00Z"), toFake: ["Date"] });
    const lunch = { ...base, members: [...base.members, DEMO_USER] };
    const opened = await callRooms<RoomReply>("", { op: "open", lunch, client: "me" });
    expect(offlineRooms()).toBe(true);
    expect(opened.ok).toBe(true);
    expect(opened.data.messages.length).toBeGreaterThan(1);
    const code = opened.data.lunch.inviteCode;
    const sent = await callRooms<RoomReply>("", { op: "send", code, text: "Hi!", client: "me" });
    expect(sent.data.messages.at(-1)).toMatchObject({ name: "You", text: "Hi!" });
    vi.setSystemTime(Date.now() + 10_000);
    const later = await callRooms<RoomReply>("", { op: "get", code, client: "me" });
    expect(later.data.messages.at(-1)?.name).not.toBe("You");
  });

  it("opens a stand-in lunch for a guest link from another device", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    const reply = await callRooms<GuestReply>("", { op: "guestPreview", token: "abc", client: "guest" });
    expect(reply.ok).toBe(true);
    expect(reply.data.status).toBe("available");
  });
});
