import type * as React from "react";
import { attending, type Demo } from "./bookings";
import type { Lobby } from "./lunch";
import type { RoomRequest, RoomReply } from "./room";
import { isLocalInvite } from "./qr";

export const arrivals = ["On my way", "I’m here", "5 min late"];
export const shared = (lunch: Lobby) => lunch.inviteCode.startsWith("LL-R-");

export function mergeRoom(state: Demo, reply: RoomReply): Demo {
  const { lunch } = reply;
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
    active: Lobby | undefined, notify: (message: string) => void) {
    const [device] = useState(() => state.deviceId || newId());
    const [replies, setReplies] = useState<Record<string, RoomReply>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const pending = useRef(new Set<string>());
    const activeCode = active && shared(active) ? active.inviteCode : "";
    const reply = replies[activeCode];

    async function run(action: Action, quiet = false) {
      const key = action.code ?? action.lunch?.id ?? "";
      if (quiet && pending.current.has(key)) return;
      if (!quiet) {
        if (pending.current.has(key)) return;
        pending.current.add(key);
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      try {
        const response = await fetch(base + "/api/rooms", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...action, client: device }), signal: controller.signal,
        });
        const data: RoomReply & { error?: string } = await response.json();
        if (quiet && pending.current.has(key)) return;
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
        const message = issue instanceof Error && issue.constructor === Error ? issue.message :
          "Can’t reach LunchLink. Check the demo server and Wi-Fi.";
        setErrors(old => old[key] === message ? old : { ...old, [key]: message });
        if (!quiet) notify(message);
      } finally {
        clearTimeout(timer);
        if (!quiet) pending.current.delete(key);
      }
    }

    useEffect(() => {
      if (!activeCode) return;
      let stopped = false;
      let timer: ReturnType<typeof setTimeout>;
      async function refresh() {
        await run({ op: "get", code: activeCode }, true);
        if (!stopped) timer = setTimeout(refresh, 2000);
      }
      void refresh();
      return () => { stopped = true; clearTimeout(timer); };
    }, [activeCode]);

    const origin = reply?.origin && isLocalInvite(base) ? reply.origin : base;
    const url = activeCode && reply ? origin + "/?invite=" + activeCode : "";
    async function connect(lunch: Lobby) {
      return shared(lunch) && !errors[lunch.inviteCode]?.startsWith("Invite unavailable")
        ? run({ op: "get", code: lunch.inviteCode }) : run({ op: "open", lunch });
    }
    async function act(lunch: Lobby, action: Action) {
      const room = shared(lunch) ? lunch : (await connect(lunch))?.lunch;
      if (room) return run({ ...action, code: room.inviteCode });
    }
    async function book(next: Demo) {
      // Existing local booking rules validate the entire selection before requesting shared seats.
      for (const lunch of next.lobbies.filter(shared)) {
        const previous = state.lobbies.find(l => l.id === lunch.id);
        if (!previous || attending(previous) || !attending(lunch)) continue;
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
    return { run, act, reply, url, connect, book, depart, error: errors[activeCode] };
  };
}
