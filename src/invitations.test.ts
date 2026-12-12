import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { InviteFriends, FriendInbox } from "./FriendInvites";
import { describe, expect, it } from "vitest";
import { dateKey, DEMO_USER, initialState, type Lobby } from "../packages/lunch-core/src/index";
import { respondInvite, sendInvite, type FriendInvite } from "./invitations";

const [sample] = initialState().lobbies;
const [sophie, daniel] = sample.members;
const lunch: Lobby = {
  ...sample, id: "hosted", host: DEMO_USER, members: [DEMO_USER], capacity: 2, visibility: "private",
};
const pending: FriendInvite = { lunchId: lunch.id, friendId: sophie.id, status: "pending" };

describe("friend invitations", () => {
  it("allows a guest to invite a friend to a public lunch without taking the seat", () => {
    const joined: Lobby = { ...lunch, host: daniel, members: [daniel, DEMO_USER], capacity: 3, visibility: "public" };
    expect(sendInvite([joined], [], joined, sophie)).toEqual([pending]);
    expect(joined.members).toEqual([daniel, DEMO_USER]);
  });

  it("rejects duplicate invitations to the same date, even after a decline", () => {
    for (const status of ["pending", "declined"] as const) {
      expect(() => sendInvite([lunch], [{ ...pending, status }], lunch, sophie)).toThrow(/already invited/i);
    }
    const next = { ...lunch, id: "next", date: dateKey(7) };
    expect(sendInvite([lunch, next], [pending], next, sophie)).toContainEqual({ ...pending, lunchId: "next" });
  });

  it("requires a current booking for the sender and an available seat for their friend", () => {
    const left = { ...lunch, host: daniel, members: [daniel] };
    expect(() => sendInvite([left], [], lunch, sophie)).toThrow(/join/i);
    expect(() => sendInvite([lunch], [], lunch, DEMO_USER)).toThrow(/already/i);
    expect(() => sendInvite([lunch, sample], [], lunch, sophie)).toThrow(/overlap|busy/i);
    expect(() => sendInvite([{ ...lunch, members: [DEMO_USER, daniel] }], [], lunch, sophie)).toThrow(/full/i);
  });

  it("accepts a private invite only for the recipient and records their response once", () => {
    expect(() => respondInvite([lunch], [], pending, sophie, true)).toThrow();
    expect(() => respondInvite([lunch], [pending], pending, daniel, true)).toThrow();
    const { lobbies, invitations } = respondInvite([lunch], [pending], pending, sophie, true);
    expect(lobbies[0].members).toEqual([DEMO_USER, sophie]);
    expect(invitations).toEqual([{ ...pending, status: "accepted" }]);
    expect(() => respondInvite(lobbies, invitations, pending, sophie, false)).toThrow();
    expect(lunch.members).toEqual([DEMO_USER]);
  });

  it("checks capacity and schedule again when the recipient responds", () => {
    const extra = sendInvite([lunch], [pending], lunch, daniel);
    const { lobbies, invitations } = respondInvite([lunch], extra, pending, sophie, true);
    const other = invitations.find((item) => item.friendId === daniel.id)!;
    expect(other.status).toBe("pending");
    expect(() => respondInvite(lobbies, invitations, other, daniel, true)).toThrow(/full/i);
    expect(() => respondInvite([lunch, sample], [pending], pending, sophie, true)).toThrow(/busy|overlap/i);
    const declined = respondInvite(lobbies, invitations, other, daniel, false);
    expect(declined.invitations).toContainEqual({ ...other, status: "declined" });
    expect(declined.lobbies).toEqual(lobbies);
  });

  it("lets a friend accept all dates or just one and updates related pending invites", () => {
    const first: Lobby = { ...lunch, series: { id: lunch.id, frequency: "weekly" } };
    const next = { ...first, date: dateKey(7), id: "another", inviteCode: "LL-OTHER" };
    const invites = [pending, { ...pending, lunchId: next.id }];
    const once = respondInvite([first, next], invites, pending, sophie, true);
    expect(once.lobbies[1].members).not.toContain(sophie);
    const all = respondInvite([first, next], invites, pending, sophie, true, true);
    expect(all.lobbies.every(l => l.members.includes(sophie))).toBe(true);
    expect(all.invitations.map(i => i.status)).toEqual(["accepted", "accepted"]);
    const full = { ...next, members: [DEMO_USER, daniel] };
    expect(() => respondInvite([first, full], invites, pending, sophie, true, true)).toThrow(/full/i);
    expect(first.members).toHaveLength(1);
  });

  it("expires invites when the lunch is cancelled, in the past, or the sender leaves", () => {
    for (const lobbies of [[], [{ ...lunch, date: dateKey(-1) }], [{ ...lunch, host: daniel, members: [daniel] }]]) {
      expect(() => respondInvite(lobbies, [pending], pending, sophie, true)).toThrow();
    }
  });
});

describe("friend invite controls", () => {
  const props = { friends: [sophie], lobbies: [lunch], invites: [pending] };

  it("only offers to invite friends who are free and have no existing invitation", () => {
    const controls = (invites: FriendInvite[], lobbies = [lunch]) =>
      renderToStaticMarkup(createElement(InviteFriends, { ...props, lunch, invites, lobbies, onInvite() {} }));
    expect(controls([])).toContain("Invite Sophie");
    expect(controls([pending])).not.toContain("Invite Sophie");
    expect(controls([], [lunch, sample])).not.toContain("Invite Sophie");
  });

  it("offers a local preview with the current table and hides replies after cancellation", () => {
    const inbox = (lobbies: Lobby[]) =>
      renderToStaticMarkup(createElement(FriendInbox, { ...props, lobbies, onRespond() {} }));
    const preview = inbox([{ ...lunch, tableNumber: 16 }]);
    expect(preview).toContain("Table 16");
    expect(preview).toContain("Accept as Sophie");
    expect(preview).not.toContain(lunch.inviteCode);
    expect(inbox([])).toBe("");
  });

  it("still lets a friend decline if another guest took the last seat", () => {
    const lobbies = [{ ...lunch, members: [DEMO_USER, daniel] }];
    const preview = renderToStaticMarkup(createElement(FriendInbox, { ...props, lobbies, onRespond() {} }));
    expect(preview).not.toContain("Accept as Sophie");
    expect(preview).toContain("Decline as Sophie");
  });
});
