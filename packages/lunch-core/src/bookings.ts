import { seriesFrom } from "./series";
import type { restoreDemo } from "./demo";
import {
  dateKey, DEFAULT_MENSA, DEMO_USER, fitsWindow, leaveLobby,
  type Lobby, type Mensa, type TimeWindow,
} from "./lunch";

export type Demo = ReturnType<typeof restoreDemo>;
export const attending = (lunch: Lobby) => lunch.members.some(m => m.id === DEMO_USER.id);

export function findByCode(lobbies: Lobby[], code: string) {
  return lobbies.find(lunch => lunch.date >= dateKey() && lunch.inviteCode === code.trim().toUpperCase());
}

export function searchLunches(
  lobbies: Lobby[],
  date: string,
  window: TimeWindow | null,
  query: string,
  mensa: Mensa = DEFAULT_MENSA,
) {
  const term = query.trim().toLowerCase();
  return lobbies.filter(lunch => lunch.location === mensa && lunch.date === date && lunch.visibility === "public" &&
    (!window || fitsWindow(lunch, { ...window, date })) &&
    [lunch.title, lunch.description, lunch.category, lunch.host.name, ...lunch.languages, ...(lunch.tags ?? [])]
      .some(value => value.toLowerCase().includes(term)));
}

export function depart(state: Demo, lunch: Lobby, following: boolean): Demo {
  const dates = following ? seriesFrom(state.lobbies, lunch) : [lunch];
  const ids = new Set(dates.filter(attending).map(date => date.id));
  const lobbies = state.lobbies.flatMap(date => {
    if (!ids.has(date.id)) return [date];
    return date.host.id === DEMO_USER.id ? [] : [leaveLobby(date, DEMO_USER.id)];
  });
  return { ...state, lobbies, invitations: state.invitations.filter(i => !ids.has(i.lunchId)) };
}
