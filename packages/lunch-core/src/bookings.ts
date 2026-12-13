import { ended } from "./lunch";
import { seriesFrom } from "./series";
import type { restoreDemo } from "./demo";
import {
  dateKey, DEFAULT_MENSA, DEMO_USER, fitsHours, leaveLobby,
  type Lobby, type Mensa, type LunchHours,
} from "./lunch";

export type Demo = ReturnType<typeof restoreDemo>;
export const attending = (lunch: Lobby) => lunch.members.some(m => m.id === DEMO_USER.id);

export function findByCode(lobbies: Lobby[], code: string) {
  return lobbies.find(lunch => !ended(lunch) && lunch.inviteCode === code.trim().toUpperCase());
}

export function blindPreview(lunch: Lobby, blind = false) {
  return blind && !attending(lunch);
}

export function searchLunches(
  lobbies: Lobby[],
  date: string,
  window: LunchHours,
  query: string,
  mensa: Mensa = DEFAULT_MENSA,
  blind = false,
) {
  const term = query.trim().toLowerCase();
  return lobbies.filter(lunch => lunch.location === mensa && lunch.date === date && !ended(lunch) && lunch.visibility === "public" &&
    fitsHours(lunch, window) &&
    [lunch.title, lunch.description, lunch.category, blindPreview(lunch, blind) ? "" : lunch.host.name, ...lunch.languages, ...(lunch.tags ?? [])]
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
