import type { Lobby, Member } from "./lunch";

export type RoomRequest = {
  op: "open" | "get" | "join" | "leave" | "cancel" | "arrival" | "send" | "wait" | "withdraw" | "release" | "acceptFriend" | "edit" | "again" | "guestLink" | "broadcast";
  target?: string;
  selected?: boolean;
  client: string;
  code?: string;
  lunch?: Lobby;
  friend?: Member;
  status?: string;
  text?: string;
};

export type RoomReply = {
  lunch: Lobby;
  origin?: string;
  guestToken?: string;
  broadcasting?: boolean;
  statuses: Record<string, string>;
  messages: { name: string; text: string; at: number }[];
  position?: number;
  offered?: boolean;
  reserved?: boolean;
  cancelled?: boolean;
  chatEnded?: boolean;
  picks?: string[];
  mutual?: string[];
};

export type GuestRequest = {
  op: "guestPreview" | "guestJoin" | "guestLeave";
  token: string;
  client: string;
  name?: string;
};

export type GuestReply = {
  lunch: Pick<Lobby, "title" | "date" | "time" | "location" | "meetingSpot" | "tableNumber">;
  status: "available" | "full" | "reserved" | "joined" | "left";
  name?: string;
};
