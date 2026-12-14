import { campusNow, isPresentation, inviteSuffix, roomPath } from "./clock";
import type * as React from "react";
import { attending, type Demo } from "./bookings";
import { ended, type Lobby } from "./lunch";
import type { RoomRequest, RoomReply } from "./room";
import { lunchEnd } from "./chat";
import { isLocalInvite } from "./qr";

export function canRelease(lunch: Lobby) {
  return lunch.waitlist && !lunch.waitlist.offered &&
    lunch.members.some(m => m.id !== lunch.host.id && !m.id.startsWith("guest-"));
}

export const arrivals = ["On my way", "I’m here", "5 min late"];
export const shared = (lunch: Lobby) => lunch.inviteCode.startsWith("LL-R-");

// A confirmed server reset ends that queue. Keep the booking usable on this device.
export function detachRoom(state: Demo, code: string): Demo {
  if (!state.lobbies.some(l => shared(l) && l.inviteCode === code)) return state;
  return { ...state, lobbies: state.lobbies.map(l => l.inviteCode === code ?
    { ...l, inviteCode: "LL-" + code.slice(5), waitlist: undefined, reserved: undefined } : l) };
}

export function mergeRoom(state: Demo, reply: RoomReply): Demo {
  const lunch = {
    ...reply.lunch,
    waitlist: reply.position ? { position: reply.position, offered: !!reply.offered } : undefined,
    reserved: reply.reserved || undefined,
  };
  const local = state.lobbies.find(l => l.id === lunch.id);
  if (reply.cancelled) return {
    ...state, lobbies: state.lobbies.filter(l => l.id !== lunch.id),
    invitations: state.invitations.filter(i => i.lunchId !== lunch.id),
    saved: state.saved.filter(id => id !== lunch.id),
  };
  if (!local) return { ...state, lobbies: [lunch, ...state.lobbies] };
  const next = { ...local, ...lunch, series: local.series };
  if (JSON.stringify(local) === JSON.stringify(next)) return state;
  return { ...state, lobbies: state.lobbies.map(item => item === local ? next : item) };
}

type Hooks = Pick<typeof React, "useState" | "useRef"> & {
  useEffect: (effect: () => void | (() => void), deps: unknown[]) => void;
};
type Action = Omit<RoomRequest, "client">;
export type Rooms = ReturnType<ReturnType<typeof makeUseRooms>>;

// Each renderer supplies its own React runtime. Only the roster and device ID persist.
export function makeUseRooms({ useState, useEffect, useRef }: Hooks, base: string, newId: () => string) {
  return function useRooms(state: Demo, update: React.Dispatch<React.SetStateAction<Demo>>,
    active: Lobby | undefined, notify: (message: string) => void, checkReunions = false) {
    // Refresh open screens as slots end, even when nobody interacts with them.
    const [tick, setTick] = useState(0);
    useEffect(() => {
      if (isPresentation()) return;
      const timer = setTimeout(() => setTick(tick + 1), 60_000 - campusNow() % 60_000);
      return () => clearTimeout(timer);
    }, [tick]);
    const [localId] = useState(newId);
    const device = state.deviceId || localId;
    const [replies, setReplies] = useState<Record<string, RoomReply>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const pending = useRef(new Set<string>());
    const revisions = useRef(new Map<string, number>());
    const activeCode = active && shared(active) ? active.inviteCode : "";
    const reply = replies[activeCode];

    async function run(action: Action, quiet = false) {
      const key = action.code ?? action.lunch?.id ?? "";
      if (pending.current.has(key)) return;
      const revision = (revisions.current.get(key) ?? 0) + 1;
      revisions.current.set(key, revision);
      if (!quiet) {
        pending.current.add(key);
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      try {
        const response = await fetch(base + roomPath(), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...action, client: device }), signal: controller.signal,
        });
        const data: RoomReply & { error?: string; expired?: boolean } = await response.json();
        if (quiet && revisions.current.get(key) !== revision) return;
        if (data.expired && action.code && state.lobbies.some(l => l.inviteCode === key)) {
          update(current => detachRoom(current, key));
          notify("This shared session ended. Your booking stays local and any waitlist has closed.");
          return;
        }
        if (data.error) throw new Error(data.error);
        if (!response.ok || !data.lunch) throw new Error("Demo server unavailable.");
        const code = data.lunch.inviteCode;
        if (quiet && !state.lobbies.some(l => l.inviteCode === code)) return;
        const existing = state.lobbies.find(l => l.id === data.lunch.id);
        if (action.op === "get" && existing && existing.inviteCode !== code && (attending(existing) || shared(existing))) {
          throw new Error("You already have a different booking for this demo lunch.");
        }
        setErrors(old => old[key] ? { ...old, [key]: "" } : old);
        setReplies(old => JSON.stringify(old[code]) === JSON.stringify(data) ? old : { ...old, [code]: data });
        update(current => {
          if (quiet && !current.lobbies.some(l => l.inviteCode === code)) return current;
          const next = mergeRoom(current, data);
          return next.deviceId === device ? next : { ...next, deviceId: device };
        });
        if (data.cancelled && action.op !== "cancel") {
          notify("This lunch was cancelled.");
          return;
        }
        return data;
      } catch (issue) {
        if (quiet && revisions.current.get(key) !== revision) return;
        const message = issue instanceof Error && issue.constructor === Error ? issue.message :
          "Can’t reach LunchLink. Check the demo server and Wi-Fi.";
        setErrors(old => old[key] === message ? old : { ...old, [key]: message });
        if (!quiet) notify(message);
      } finally {
        clearTimeout(timer);
        if (!quiet) pending.current.delete(key);
      }
    }

    const waiting = state.lobbies.filter(l => l.waitlist && !ended(l));
    const offered = waiting.find(l => l.waitlist?.offered);
    const completed = checkReunions ? state.lobbies.filter(l => shared(l) && attending(l) && lunchEnd(l) <= campusNow()) : [];
    const watched = [...new Set([activeCode, ...waiting.map(l => l.inviteCode), ...completed.map(l => l.inviteCode)])].filter(Boolean).join(",");
    useEffect(() => {
      if (!watched || !state.user) return;
      let stopped = false;
      let timer: ReturnType<typeof setTimeout>;
      async function refresh() {
        await Promise.all(watched.split(",").map(code => run({ op: "get", code }, true)));
        if (!stopped) timer = setTimeout(refresh, 2000);
      }
      void refresh();
      return () => { stopped = true; clearTimeout(timer); };
    }, [watched, state.user?.id, device]);

    const origin = reply?.origin && isLocalInvite(base) ? reply.origin : base;
    const url = activeCode && reply ? origin + "/?invite=" + activeCode + inviteSuffix() : "";
    async function connect(lunch: Lobby) {
      return shared(lunch)
        ? run({ op: "get", code: lunch.inviteCode }) : run({ op: "open", lunch });
    }
    async function act(lunch: Lobby, action: Action) {
      const room = shared(lunch) ? lunch : (await connect(lunch))?.lunch;
      if (room) return run({ ...action, code: room.inviteCode });
    }
    async function guestLink(lunch: Lobby) {
      const result = await act(lunch, { op: "guestLink" });
      if (!result?.guestToken) return;
      const host = isLocalInvite(base) && result.origin ? result.origin : base;
      return host + "/?guest=" + result.guestToken + inviteSuffix();
    }
    async function book(next: Demo) {
      // Existing local booking rules validate the entire selection before requesting shared seats.
      for (const lunch of next.lobbies.filter(shared)) {
        const previous = state.lobbies.find(l => l.id === lunch.id);
        if (!previous || !attending(lunch)) continue;
        if (attending(previous)) {
          const friend = lunch.members.find(m => !previous.members.some(p => p.id === m.id));
          if (!friend) continue;
          const result = await run({ op: "acceptFriend", code: lunch.inviteCode, friend });
          if (!result) return false;
          next = mergeRoom(next, result);
          continue;
        }
        const friend = lunch.members.find(m => m.id !== "you" && !previous.members.some(p => p.id === m.id));
        const result = await run({ op: "join", code: lunch.inviteCode, friend });
        if (!result) return false;
        next = mergeRoom(next, result);
      }
      update(next);
      return true;
    }
    async function depart(lunches: Lobby[]) {
      for (const lunch of lunches.filter(shared)) {
        const result = await run({ op: lunch.host.id === "you" ? "cancel" : "leave", code: lunch.inviteCode });
        if (!result) return false;
      }
      return true;
    }
    return { device, guestLink, replies, offered, waiting, run, act, reply, url, connect, book, depart, error: errors[activeCode] };
  };
}
