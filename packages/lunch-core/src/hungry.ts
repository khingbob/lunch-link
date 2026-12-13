import { campusNow, roomPath } from "./clock";
import type * as React from "react";
import type { Rooms } from "./useRooms";
import type { Demo } from "./bookings";
import { lunchEnd } from "./chat";
import type { Match } from "./discovery";
import { fitsHours, LUNCH_MINUTES, recommendLunches, userMensa, type Lobby } from "./lunch";
import { lunchHours } from "./schedule";

export function watchUntil(minutes: number, now = campusNow()) {
  return [15, 30, 60].includes(minutes) ? now + minutes * 60_000 : 0;
}
const start = (lunch: Lobby) => lunchEnd(lunch) - LUNCH_MINUTES * 60_000;
export function canOffer(lunch: Lobby, now = campusNow()) {
  return lunch.visibility === "public" && start(lunch) >= now && start(lunch) <= now + 3600_000;
}

// Prefer a live invitation. Fall back to the earliest compatible campus table.
export function hungryChoice(state: Demo, matches: Match[], now: number, until: number, offers: Lobby[] = []) {
  const cutoff = until > now ? until : watchUntil(15, now);
  const eligible = (l: Lobby) => start(l) >= now && fitsHours(l, lunchHours(state, l.date));
  const live = offers.filter(l => eligible(l) && start(l) <= cutoff &&
    !state.lobbies.some(existing => existing.id === l.id && existing.inviteCode.startsWith("LL-R-") &&
      existing.inviteCode !== l.inviteCode));
  if (state.user && state.preferences && live.length) {
    const best = recommendLunches([...state.lobbies, ...live], state.preferences, state.user.id,
      { now, friends: state.friends }).find(m => live.includes(m.lobby));
    if (best) return { lunch: best.lobby, immediate: true, live: true };
  }
  const lunch = matches.map(m => m.lobby).filter(eligible).sort((a,b) => start(a)-start(b))[0];
  return { lunch, immediate: !!lunch && start(lunch) <= cutoff, live: false };
}

type Hooks = Pick<typeof React, "useState"> & {
  useEffect: (effect: () => void | (() => void), deps: unknown[]) => void;
};

export function makeUseHungry({ useEffect, useState }: Hooks, base: string) {
  return function useHungry(state: Demo, matches: Match[], rooms: Rooms, open: boolean,
    onOpen: (lunch: Lobby) => void, notify: (title: string) => void) {
    const [now, setNow] = useState(campusNow);
    const [until, setUntil] = useState(0);
    const [offers, setOffers] = useState<Lobby[]>([]);
    const [offline, setOffline] = useState(false);
    const location = userMensa(state.preferences);
    const active = until > now && !!state.user;
    useEffect(() => { setUntil(0); setOffers([]); }, [location, state.user?.id]);
    const client = rooms.device;
    const watching = (open || active) && !!state.user;
    useEffect(() => {
      if (!watching) return;
      let stopped = false;
      const controller = new AbortController();
      let refreshing = false;
      async function refresh() {
        setNow(campusNow());
        if (refreshing) return;
        refreshing = true;
        try {
          const response = await fetch(base + roomPath(), {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ op: "nearby", location, client }), signal: controller.signal,
          });
          const data = await response.json();
          if (!Array.isArray(data.offers)) throw Error();
          if (!stopped) { setOffers(data.offers); setOffline(false); }
        } catch {
          if (!stopped) { setOffline(true); setOffers([]); }
        } finally { refreshing = false; }
      }
      void refresh();
      const timer = setInterval(refresh, 5000);
      return () => { stopped = true; clearInterval(timer); controller.abort(); };
    }, [watching, location, client]);

    const choice = hungryChoice(state, matches, watching ? campusNow() : now, until, watching ? offers : []);
    const code = choice.live ? choice.lunch?.inviteCode : undefined;
    useEffect(() => {
      if (code && active && !open) notify(choice.lunch!.title);
    }, [code, active]);
    function watch(minutes: number) {
      setNow(campusNow());
      setUntil(watchUntil(minutes));
    }
    async function review() {
      const current = hungryChoice(state, matches, campusNow(), until, offers);
      if (!current.lunch || current.lunch.inviteCode !== choice.lunch?.inviteCode) { setNow(campusNow()); return; }
      const lunch = current.live
        ? (await rooms.run({ op: "get", code: current.lunch.inviteCode }))?.lunch : current.lunch;
      if (lunch) { watch(0); onOpen(lunch); }
    }
    const label = choice.live ? "An open invitation" : choice.immediate ? "Starting soon" : "Next available lunch";
    return { ...choice, label, active, offline, watch, review, remaining: Math.ceil((until - now) / 60000) };
  };
}
