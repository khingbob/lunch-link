import { expect, it } from "vitest";
import { toQR } from "toqr";
import { inviteQRLayout, isLocalInvite } from "../packages/lunch-core/src/qr";

const url = "http://192.168.1.23:5173/?invite=LL-GARCH7";

it("renders every encoded module and leaves a four-module quiet zone", () => {
  const modules = toQR(url);
  const width = Math.sqrt(modules.length);
  const { size, runs } = inviteQRLayout(url, toQR)!;
  expect(size).toBe(width + 8);

  const rendered = new Uint8Array(size * size);
  for (const { x, y, length } of runs) {
    rendered.fill(1, y * size + x, y * size + x + length);
  }
  const expected = new Uint8Array(size * size);
  for (let row = 0; row < width; row++) {
    expected.set(modules.subarray(row * width, (row + 1) * width), (row + 4) * size + 4);
  }
  expect(rendered).toEqual(expected);
});

it("keeps the plain link available if it exceeds QR capacity", () => {
  expect(inviteQRLayout(url + "a".repeat(3000), toQR)).toBeNull();
});

it("warns about device-only addresses and accepts the LAN host", () => {
  for (const host of ["localhost", "127.0.0.1", "127.0.0.2", "[::1]", "0.0.0.0"]) {
    expect(isLocalInvite(`http://${host}:5173/?invite=LL-GARCH7`)).toBe(true);
  }
  expect(isLocalInvite(url)).toBe(false);
});

import { mergeRoom } from "../packages/lunch-core/src/useRooms";
import { restoreDemo, DEMO_USER } from "./model";
it("preserves the local series, keeps transient chat out of storage and drops cancelled dates", () => {
  const demo = restoreDemo(null);
  const local = demo.lobbies.find(l => l.series)!;
  const lunch = { ...local, series: undefined, inviteCode: "LL-R-123", members: [...local.members, DEMO_USER] };
  const reply = { lunch, messages: [{text:"private message",at:0,name:"Test"}], statuses: {} };
  const next = mergeRoom(demo,reply);
  expect(next.lobbies.find(l => l.id === lunch.id)).toMatchObject({ ...lunch, series: local.series });
  expect(JSON.stringify(next)).not.toContain("private message");
  expect(mergeRoom(next,reply)).toBe(next);
  expect(mergeRoom(next,{ ...reply, cancelled: true }).lobbies.some(l => l.id === lunch.id)).toBe(false);
});

it("restores pending queues and holds seats out of normal recommendations until accepted", () => {
  const demo = restoreDemo(null);
  const lunch = { ...demo.lobbies[0], inviteCode: "LL-R-123" };
  const reply = { lunch, messages: [], statuses: {}, position: 1, offered: true };
  const pending = restoreDemo(JSON.stringify(mergeRoom(demo,reply)));
  expect(pending.lobbies.find(l => l.id === lunch.id)?.waitlist).toEqual({ position:1, offered:true });
  const joined = mergeRoom(pending, { lunch:{...lunch,members:[...lunch.members,DEMO_USER]}, messages:[],statuses:{} });
  expect(joined.lobbies.find(l => l.id === lunch.id)?.waitlist).toBeUndefined();
});

import { detachRoom } from "../packages/lunch-core/src/useRooms";
it("preserves local bookings and clears dead queues when a demo room expires", () => {
  const demo = restoreDemo(null);
  const local = demo.lobbies[0];
  const code = "LL-R-1234567890";
  const lunch = { ...local, inviteCode: code };
  const joined = mergeRoom(demo, { lunch: { ...lunch, members: [...lunch.members, DEMO_USER] }, messages: [], statuses: {} });
  expect(detachRoom(joined, code).lobbies[0].members).toContain(DEMO_USER);
  const waiting = mergeRoom(demo, { lunch, messages: [], statuses: {}, position: 1, reserved: true });
  const offline = detachRoom(waiting, code);
  expect(offline.lobbies[0].waitlist).toBeUndefined();
  expect(offline.lobbies[0].reserved).toBeUndefined();
  expect(offline.lobbies[0].inviteCode).not.toMatch(/^LL-R-/);
  expect(detachRoom(offline, code)).toBe(offline);
});
