import { joinSeries, seriesFrom } from "./series";
import { dateKey, DEMO_USER, hasOverlap, type Lobby, type Member } from "../packages/lunch-core/src/index";

export type FriendInvite = {
  lunchId: string;
  friendId: string;
  status: "pending" | "accepted" | "declined";
};

export function invitationLunch(lobbies: Lobby[], lunchId: string) {
  return lobbies.find((lunch) => lunch.id === lunchId && lunch.date >= dateKey() &&
    lunch.members.some(({ id }) => id === DEMO_USER.id));
}

export function inviteBlock(lobbies: Lobby[], lunch: Lobby, friend: Member) {
  if (lunch.members.some(({ id }) => id === friend.id)) return "Already going";
  if (lunch.members.length >= lunch.capacity) return "Table full";
  if (hasOverlap(lobbies, lunch, [friend.id])) return "Busy at this time";
  return null;
}

function findInvite(invites: FriendInvite[], lunchId: string, friendId: string) {
  return invites.find((item) => item.lunchId === lunchId && item.friendId === friendId);
}

export function sendInvite(lobbies: Lobby[], invites: FriendInvite[], lunch: Lobby, friend: Member): FriendInvite[] {
  const current = invitationLunch(lobbies, lunch.id);
  if (!current) throw new Error("Join an upcoming lunch to invite a friend.");
  if (findInvite(invites, current.id, friend.id)) throw new Error("You already invited this friend.");
  const blocked = inviteBlock(lobbies, current, friend);
  if (blocked) throw new Error(blocked);
  return [...invites, { lunchId: current.id, friendId: friend.id, status: "pending" }];
}

export function respondInvite(
  lobbies: Lobby[], invites: FriendInvite[], invite: FriendInvite, friend: Member, accept: boolean, regular = false,
): { lobbies: Lobby[]; invitations: FriendInvite[] } {
  const lunch = invitationLunch(lobbies, invite.lunchId);
  const pending = findInvite(invites, invite.lunchId, invite.friendId);
  if (!lunch || pending?.status !== "pending" || pending.friendId !== friend.id) {
    throw new Error("This invitation is no longer available.");
  }
  const answered = new Set([lunch.id]);
  if (accept) {
    const blocked = inviteBlock(lobbies, lunch, friend);
    if (blocked) throw new Error(blocked);
    lobbies = joinSeries(lobbies, lunch, friend, regular, lunch.inviteCode);
    if (regular) seriesFrom(lobbies, lunch).forEach(date => answered.add(date.id));
  }
  return {
    lobbies,
    invitations: invites.map((item) =>
      item.friendId === friend.id && answered.has(item.lunchId)
        ? { ...item, status: accept ? "accepted" : "declined" } : item,
    ),
  };
}
