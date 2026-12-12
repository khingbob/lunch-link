/// <reference types="node" />
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
import type { Connect } from "vite";
import {
  createLobby, DEMO_USER, joinLobby, leaveLobby, timeEnd, type Lobby, type Member,
} from "../packages/lunch-core/src/lunch";
import type { RoomRequest, RoomReply } from "../packages/lunch-core/src/room";

type Room = {
  lunch: Lobby;
  guests: Map<string, Member>;
  cancelled: boolean;
  statuses: Map<string, string>;
  messages: RoomReply["messages"];
  endsAt: number;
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

// All Mensa slots are at midday, safely outside the DST transition hour.
const munichHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
function lunchEnd(lunch: Lobby) {
  const utcNoon = Date.parse(lunch.date + "T12:00Z");
  const offset = Number(munichHour.format(utcNoon)) - 12;
  return Date.parse(lunch.date + "T" + timeEnd(lunch.time) + "Z") - offset * 3_600_000;
}

function openRoom(input: Lobby, code: string, client: string): Room {
  if (!input || typeof input.id !== "string" || !input.id || !Array.isArray(input.members) ||
      input.members.length > input.capacity) throw new Error("Invalid lunch.");
  const members = input.members.map(member);
  const host = members.find(m => m.id === input.host?.id);
  if (!host || new Set(members.map(m => m.id)).size !== members.length) throw new Error("Invalid lunch roster.");
  // Only share the selected date and the fields needed by its participants.
  const { title, description, category, languages, tags, mood, newcomers, capacity, date, time,
    location, tableNumber, meetingSpot, visibility } = input;
  const lunch = createLobby({ title, description, category, languages, tags, mood, newcomers,
    capacity, date, time, location, tableNumber, meetingSpot, visibility }, host);
  const room: Room = {
    lunch, guests: new Map(), cancelled: false, statuses: new Map(),
    messages: [], endsAt: lunchEnd(lunch),
  };
  lunch.id = input.id;
  lunch.inviteCode = code;
  lunch.members = members.map(m => m.id === DEMO_USER.id ? addGuest(room, client) : m);
  lunch.host = lunch.members[members.indexOf(host)];
  return room;
}

// One in-memory store per demo server. Device identifiers never appear in the public roster.
export function createRooms(now = Date.now) {
  const rooms = new Map<string, Room>();
  return function request(input: RoomRequest): RoomReply {
    const { client, op } = input;
    if (typeof client !== "string" || !client.trim()) throw new Error("Choose a demo profile.");
    let code = input.code?.trim().toUpperCase() ?? "";
    if (op === "open" && input.lunch) {
      do { code = "LL-R-" + randomBytes(5).toString("hex").toUpperCase(); } while (rooms.has(code));
      const created = openRoom(input.lunch, code, client);
      if (rooms.size >= 500) rooms.delete(rooms.keys().next().value!);
      rooms.set(code, created);
    }
    const room = rooms.get(code);
    if (!room) throw new Error("Invite unavailable. Ask for a new code.");
    const { lunch } = room;
    const at = now();
    const chatEnded = at >= room.endsAt || room.cancelled;
    if (chatEnded) room.messages.length = 0;
    let guest = room.guests.get(client);
    const joined = lunch.members.some(m => m.id === guest?.id);
    if (room.cancelled && op !== "get") throw new Error("This lunch was cancelled.");

    switch (op) {
      case "open":
      case "get":
        break;
      case "join": {
        if (joined) break;
        const friend = input.friend && member(input.friend);
        if (friend && (friend.id === DEMO_USER.id || friend.id.startsWith("guest-") ||
            lunch.members.some(m => m.id === friend.id))) throw new Error("Choose another friend.");
        if (lunch.members.length + (friend ? 2 : 1) > lunch.capacity) throw new Error("This table is full.");
        guest ??= addGuest(room, client);
        const next = joinLobby(lunch, guest, code);
        room.lunch = friend ? joinLobby(next, friend, code) : next;
        break;
      }
      case "leave":
        if (guest) {
          room.lunch = leaveLobby(lunch, guest.id);
          room.statuses.delete(guest.id);
        }
        break;
      case "arrival":
        if (!joined || !guest) throw new Error("Join this lunch to share your arrival.");
        if (input.status === "") room.statuses.delete(guest.id);
        else if (input.status && ["I’m here", "On my way", "5 min late"].includes(input.status)) {
          room.statuses.set(guest.id, input.status);
        } else throw new Error("Choose an arrival status.");
        break;
      case "send": {
        if (!joined || !guest) throw new Error("Join this lunch to send a message.");
        if (chatEnded) throw new Error("Lunch has ended. The group chat is closed.");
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
        room.messages.length = 0;
        break;
      default:
        throw new Error("Unknown room action.");
    }

    const local = (m: Member) => m.id === guest?.id ? DEMO_USER : m;
    const attending = !room.cancelled && room.lunch.members.some(m => m.id === guest?.id);
    const statuses = attending ? Object.fromEntries([...room.statuses].map(([id, status]) =>
      [id === guest?.id ? DEMO_USER.id : id, status])) : {};
    return {
      lunch: { ...room.lunch, host: local(room.lunch.host), members: room.lunch.members.map(local) },
      cancelled: room.cancelled, statuses, chatEnded: chatEnded || room.cancelled,
      messages: attending ? room.messages.map(m => m.name === guest?.name ? { ...m, name: "You" } : m) : [],
    };
  };
}

function lanOrigin(port?: number) {
  const interfaces = Object.entries(networkInterfaces()).sort(([a], [b]) =>
    Number(b.startsWith("en")) - Number(a.startsWith("en")));
  const lan = interfaces.flatMap(([, addresses]) => addresses ?? [])
    .find(addr => addr.family === "IPv4" && !addr.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(addr.address));
  return lan && port ? "http://" + lan.address + ":" + port : undefined;
}

export function roomMiddleware(): Connect.NextHandleFunction {
  const request = createRooms();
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
      const reply = request(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      res.end(JSON.stringify({ ...reply, origin: lanOrigin(req.socket.localPort) }));
    } catch (error) {
      res.statusCode = 400;
      const message = error instanceof Error && error.constructor === Error ? error.message : "Invalid room request.";
      res.end(JSON.stringify({ error: message }));
    }
  };
}
