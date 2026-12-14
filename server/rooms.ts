/// <reference types="node" />
import { presentationNow } from "../packages/lunch-core/src/clock";
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
import type { Connect } from "vite";
import {
  createLobby, DEMO_USER, joinLobby, leaveLobby, updateLobby, type Lobby, type Member, type NewLobby,
} from "../packages/lunch-core/src/lunch";
import { chatEnd, lunchEnd } from "../packages/lunch-core/src/chat";
import { lunchStart } from "../packages/lunch-core/src/lunch";
import type { GuestRequest, GuestReply, RoomRequest, RoomReply } from "../packages/lunch-core/src/room";

type Room = {
  lunch: Lobby;
  guests: Map<string, Member>;
  links: Map<string, { client?: string; member?: Member }>;
  cancelled: boolean;
  statuses: Map<string, string>;
  messages: RoomReply["messages"];
  endsAt: number;
  queue: string[];
  broadcaster?: string;
  picks: Map<string, Set<string>>;
};

function member(value: Member): Member {
  if (!value || typeof value.id !== "string" || !value.id || typeof value.name !== "string" ||
      !Number.isInteger(value.avatar)) throw new Error("Invalid lunch member.");
  return { id: value.id, name: value.name, avatar: value.avatar };
}

function addGuest(room: Room, client: string) {
  const guest = { id: "guest-" + randomBytes(10).toString("hex"), name: "Alex " + (room.guests.size + 1), avatar: DEMO_USER.avatar };
  room.guests.set(client, guest);
  return guest;
}

// Whitelist the details that hosts can share or edit for a single occurrence.
function details(input: Lobby): NewLobby {
  const { title, description, category, languages, tags, mood, newcomers, capacity, date, time,
    location, tableNumber, meetingSpot, visibility } = input;
  return { title, description, category, languages, tags, mood, newcomers,
    capacity, date, time, location, tableNumber, meetingSpot, visibility };
}

function openRoom(input: Lobby, code: string, client: string, at: number): Room {
  if (!input || typeof input.id !== "string" || !input.id || !Array.isArray(input.members) ||
      input.members.length > input.capacity) throw new Error("Invalid lunch.");
  const members = input.members.map(member);
  const host = members.find(m => m.id === input.host?.id);
  if (!host || new Set(members.map(m => m.id)).size !== members.length) throw new Error("Invalid lunch roster.");
  const lunch = createLobby(details(input), host);
  const room: Room = {
    lunch, guests: new Map(), links: new Map(), cancelled: false, statuses: new Map(),
    messages: [], endsAt: lunchEnd(lunch), queue: [], picks: new Map(),
  };
  lunch.id = input.id;
  lunch.inviteCode = code;
  lunch.members = members.map(m => m.id === DEMO_USER.id ? addGuest(room, client) : m);
  lunch.host = lunch.members[members.indexOf(host)];
  // Demo lunches hosted by fictional students start with a short planning thread.
  if (input.id.startsWith("crowd-")) {
    const others = lunch.members.filter(m => m.id !== DEMO_USER.id && !m.id.startsWith("guest-"));
    const spot = (input.meetingSpot ?? "entrance").toLowerCase();
    const lines = [
      `Hi all! I’ll be by the ${spot} a few minutes before ${input.time}.`,
      "Sounds good. I’ll grab a tray and come find you.",
      "Running from a lecture, might be 5 minutes late. Save me a seat!",
    ];
    others.slice(0, 3).forEach((m, index) =>
      room.messages.push({ name: m.name, text: lines[index], at: at - (90 - index * 25) * 60_000 }));
  }
  return room;
}

function seats(room: Room, client?: string) {
  const free = room.lunch.capacity - room.lunch.members.length;
  const position = client ? room.queue.indexOf(client) + 1 : 0;
  const offered = position > 0 && position <= free;
  const available = Math.max(0, free - room.queue.length) + Number(offered);
  return { position: position || undefined, offered, reserved: free > 0 && !available, available };
}

// A Plus One link never reserves a seat or inherits a regular device’s waitlist offer.
function checkGuestSeat(room: Room) {
  if (room.lunch.members.length >= room.lunch.capacity) throw new Error("This table is full.");
  if (!seats(room).available) throw new Error("Seats are reserved for the waitlist.");
}

function guestRequest(rooms: Map<string, Room>, input: GuestRequest, at: number): GuestReply {
  const { token, client, op } = input;
  const room = [...rooms.values()].find(room => room.links.has(token));
  if (!room) throw new Error("Invite unavailable. Ask for a new link.");
  if (room.cancelled) throw new Error("This lunch was cancelled.");
  if (at >= room.endsAt) throw new Error("This lunch has ended.");
  const link = room.links.get(token)!;
  const { title, date, time, location, meetingSpot, tableNumber } = room.lunch;
  const lunch = { title, date, time, location };
  if (link.client && (link.client !== client || (!link.member && op === "guestJoin"))) {
    throw new Error("This link has already been used.");
  }
  if (op === "guestLeave") {
    if (!link.client) throw new Error("Join before leaving this lunch.");
    if (link.member) room.lunch = leaveLobby(room.lunch, link.member.id);
    delete link.member;
  } else if (op === "guestJoin" && !link.client) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name || name.length > 40) throw new Error("Enter a name of up to 40 characters.");
    if ([...room.links.values()].some(other => other.client === client && other.member)) {
      throw new Error("You already joined this lunch. Open your original link.");
    }
    checkGuestSeat(room);
    const member = { id: "guest-" + randomBytes(10).toString("hex"), name, avatar: DEMO_USER.avatar };
    room.lunch = joinLobby(room.lunch, member, room.lunch.inviteCode, at);
    link.client = client;
    link.member = member;
  }
  if (link.member) {
    return { status: "joined", name: link.member.name, lunch: { ...lunch, meetingSpot, tableNumber } };
  }
  if (link.client) return { status: "left", lunch };
  const { reserved, available } = seats(room);
  return { status: available ? "available" : reserved ? "reserved" : "full", lunch };
}

// One in-memory store per demo server. Device identifiers never appear in the public roster.
export function createRooms(now = Date.now) {
  const rooms = new Map<string, Room>();
  type Nearby = { op: "nearby"; client: string; location: string };
  function request(input: RoomRequest): RoomReply;
  function request(input: GuestRequest): GuestReply;
  function request(input: Nearby): { offers: Lobby[] };
  function request(input: RoomRequest | GuestRequest | Nearby): RoomReply | GuestReply | { offers: Lobby[] } {
    const { client, op } = input;
    if (typeof client !== "string" || !client.trim()) throw new Error("Choose a demo profile.");
    if (input.op === "nearby") {
      const offers: Lobby[] = [];
      for (const room of rooms.values()) {
        const startsIn = lunchStart(room.lunch) - now();
        if (!room.broadcaster || room.cancelled || room.lunch.visibility !== "public" ||
            room.lunch.location !== input.location || startsIn < 0 || startsIn > 3600_000 ||
            !seats(room).available || room.lunch.members.some(m => m.id === room.guests.get(client)?.id)) continue;
        offers.push(room.lunch);
      }
      return { offers };
    }
    if ("token" in input) {
      if (op !== "guestPreview" && op !== "guestJoin" && op !== "guestLeave") throw new Error("Unknown guest action.");
      return guestRequest(rooms, input, now());
    }
    let guestToken: string | undefined;
    let code = input.code?.trim().toUpperCase() ?? "";
    if (op === "open" && input.lunch) {
      do { code = "LL-R-" + randomBytes(5).toString("hex").toUpperCase(); } while (rooms.has(code));
      const created = openRoom(input.lunch, code, client, now());
      if (rooms.size >= 500) rooms.delete(rooms.keys().next().value!);
      rooms.set(code, created);
    }
    const room = rooms.get(code);
    if (!room) throw new Error("Invite unavailable. Ask for a new code.");
    const { lunch } = room;
    const at = now();
    // The lunch is over when the Mensa closes. The chat closes 15 minutes after the start.
    let over = at >= room.endsAt || room.cancelled;
    let chatClosed = over || at >= chatEnd(lunch);
    if (chatClosed) room.messages.length = 0;
    let guest = room.guests.get(client);
    const joined = lunch.members.some(m => m.id === guest?.id);
    if (room.cancelled && op !== "get") throw new Error("This lunch was cancelled.");

    if (over && ["join", "acceptFriend", "wait", "arrival"].includes(op)) throw new Error("This lunch has ended.");
    switch (op) {
      case "open":
      case "get":
        break;
      case "broadcast": {
        const startsIn = lunchStart(lunch) - at;
        if (!joined || !guest || lunch.visibility !== "public" || startsIn < 0 || startsIn > 3600_000)
          throw new Error("Offer public seats in the hour before lunch.");
        if (input.selected) checkGuestSeat(room);
        room.broadcaster = input.selected ? guest.id : undefined;
        break;
      }
      case "guestLink":
        if (!joined) throw new Error("Join this lunch before inviting a guest.");
        if (over) throw new Error("This lunch has ended.");
        checkGuestSeat(room);
        guestToken = randomBytes(18).toString("hex");
        room.links.set(guestToken, {});
        break;
      case "edit": {
        if (!guest || !input.lunch || input.lunch.id !== lunch.id) throw new Error("Only the host can edit this lunch.");
        const updated = updateLobby(lunch, details(input.lunch), guest);
        if (updated.capacity < Math.min(lunch.capacity, lunch.members.length + room.queue.length)) {
          throw new Error("Keep enough seats for outstanding offers.");
        }
        room.broadcaster = undefined;
        room.lunch = updated;
        room.endsAt = lunchEnd(updated);
        over = at >= room.endsAt;
        chatClosed = over || at >= chatEnd(updated);
        if (chatClosed) room.messages.length = 0;
        break;
      }
      case "acceptFriend":
      case "join": {
        if (op === "join" && joined) break;
        if (op === "acceptFriend" && (!joined || !input.friend)) throw new Error("Join before inviting a friend.");
        const friend = input.friend && member(input.friend);
        if (friend && (friend.id === DEMO_USER.id || friend.id.startsWith("guest-") ||
            lunch.members.some(m => m.id === friend.id))) throw new Error("Choose another friend.");
        const needed = !joined && friend ? 2 : 1;
        if (lunch.members.length + needed > lunch.capacity) throw new Error("This table is full.");
        if (seats(room, client).available < needed) throw new Error("Seats are reserved for the waitlist.");
        guest ??= addGuest(room, client);
        const next = joinLobby(lunch, guest, code, at);
        room.lunch = friend ? joinLobby(next, friend, code, at) : next;
        room.queue = room.queue.filter(id => id !== client);
        break;
      }
      case "wait":
        if (joined) throw new Error("You already joined this lunch.");
        if (!room.queue.includes(client)) {
          if (seats(room, client).available) throw new Error("There is an open seat. Join directly.");
          room.queue.push(client);
        }
        break;
      case "withdraw":
        room.queue = room.queue.filter(id => id !== client);
        break;
      case "release": {
        const sample = lunch.members.find(m => m.id !== lunch.host.id && !m.id.startsWith("guest-"));
        if (!room.queue.includes(client) || seats(room, client).offered || !sample) {
          throw new Error("No demo cancellation available.");
        }
        room.lunch = leaveLobby(lunch, sample.id);
        break;
      }
      case "leave":
        if (guest) {
          room.lunch = leaveLobby(lunch, guest.id);
          if (room.broadcaster === guest.id) room.broadcaster = undefined;
          room.statuses.delete(guest.id);
          room.picks.delete(guest.id);
          for (const choices of room.picks.values()) choices.delete(guest.id);
        }
        break;
      case "arrival":
        if (!joined || !guest) throw new Error("Join this lunch to share your arrival.");
        if (input.status === "") room.statuses.delete(guest.id);
        else if (input.status && ["I’m here", "On my way", "5 min late"].includes(input.status)) {
          room.statuses.set(guest.id, input.status);
        } else throw new Error("Choose an arrival status.");
        break;
      case "again": {
        if (!over) throw new Error("Choose who to meet again after lunch.");
        const { target, selected } = input;
        if (!joined || !guest || !target || target === guest.id || typeof selected !== "boolean" ||
          !target.startsWith("guest-") || !lunch.members.some(m => m.id === target)) {
          throw new Error("Choose another attendee.");
        }
        const choices = room.picks.get(guest.id) ?? new Set<string>();
        if (selected) choices.add(target);
        else choices.delete(target);
        room.picks.set(guest.id, choices);
        break;
      }
      case "send": {
        if (!joined || !guest) throw new Error("Join this lunch to send a message.");
        if (chatClosed) throw new Error("The group chat closed 15 minutes after the start.");
        const text = input.text?.trim();
        if (!text || text.length > 500) throw new Error("Write a message up to 500 characters.");
        room.messages.push({ name: guest.name, text, at });
        if (room.messages.length > 100) room.messages.shift();
        break;
      }
      case "cancel":
        if (lunch.host.id !== guest?.id) throw new Error("Only the host can cancel lunch.");
        room.cancelled = true;
        room.statuses.clear();
        room.picks.clear();
        room.queue.length = 0;
        room.messages.length = 0;
        break;
      default:
        throw new Error("Unknown room action.");
    }

    const local = (m: Member) => m.id === guest?.id ? DEMO_USER : m;
    const attending = !room.cancelled && room.lunch.members.some(m => m.id === guest?.id);
    const statuses = attending ? Object.fromEntries([...room.statuses].map(([id, status]) =>
      [id === guest?.id ? DEMO_USER.id : id, status])) : {};
    const picks = attending && over && guest ? [...(room.picks.get(guest.id) ?? [])] : [];
    const mutual = picks.filter(id => guest && room.picks.get(id)?.has(guest.id));
    const { position, offered, reserved } = seats(room, client);
    return {
      position, offered, reserved, picks, mutual, guestToken, broadcasting: !!room.broadcaster,
      lunch: { ...room.lunch, host: local(room.lunch.host), members: room.lunch.members.map(local) },
      cancelled: room.cancelled, statuses, chatEnded: chatClosed || room.cancelled,
      messages: attending ? room.messages.map(m => m.name === guest?.name ? { ...m, name: "You" } : m) : [],
    };
  }
  return request;
}

function lanOrigin(port?: number) {
  const interfaces = Object.entries(networkInterfaces()).sort(([a], [b]) =>
    Number(b.startsWith("en")) - Number(a.startsWith("en")));
  const lan = interfaces.flatMap(([, addresses]) => addresses ?? [])
    .find(addr => addr.family === "IPv4" && !addr.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(addr.address));
  return lan && port ? "http://" + lan.address + ":" + port : undefined;
}

export function roomMiddleware(): Connect.NextHandleFunction {
  const live = createRooms();
  const presentation = createRooms(presentationNow);
  return async (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/rooms") return next();
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) {
        throw new Error("Send a JSON request.");
      }
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32_768) throw new Error("Lunch details too long.");
        chunks.push(chunk);
      }
      const request = new URL(req.url!, "http://localhost").searchParams.get("demo") === "1" ? presentation : live;
      const reply = request(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      res.end(JSON.stringify("status" in reply ? reply : { ...reply, origin: lanOrigin(req.socket.localPort) }));
    } catch (error) {
      res.statusCode = 400;
      const message = error instanceof Error && error.constructor === Error ? error.message : "Invalid room request.";
      res.end(JSON.stringify({ error: message, expired: message.startsWith("Invite unavailable.") }));
    }
  };
}
