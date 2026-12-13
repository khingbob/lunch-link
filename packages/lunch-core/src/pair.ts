import { ended } from "./lunch";
import type { Demo } from "./bookings";
import { inviteBlock } from "./invitations";
import { dateKey, getPastLunchMates, joinLobby, type Lobby } from "./lunch";

export function pairFriends({ user, lobbies, friends }: Demo) {
  if (!user) return [];
  return getPastLunchMates(lobbies, user.id).filter(friend => friends.includes(friend.id));
}

export function pairBlock({ user, lobbies }: Demo, lunch: Lobby) {
  if (!user || ended(lunch)) return "This lunch is unavailable.";
  if (lunch.capacity - lunch.members.length < 2) return "You need two open seats to join together.";
  return inviteBlock(lobbies, lunch, user);
}

export function joinPair(state: Demo, lunchId: string, friendId: string, code?: string): Demo {
  const lunch = state.lobbies.find(item => item.id === lunchId);
  if (!state.user || !lunch) throw new Error("This lunch is unavailable.");
  const friend = pairFriends(state).find(item => item.id === friendId);
  if (!friend) throw new Error("Choose someone from your friends.");
  const blocked = pairBlock(state, lunch) ?? inviteBlock(state.lobbies, lunch, friend);
  if (blocked) throw new Error(blocked);

  const joined = joinLobby(joinLobby(lunch, state.user, code), friend, code);
  return {
    ...state,
    lobbies: state.lobbies.map(item => item === lunch ? joined : item),
    invitations: state.invitations.map(invite =>
      invite.lunchId === lunchId && invite.friendId === friendId && invite.status === "pending"
        ? { ...invite, status: "accepted" } : invite),
  };
}
