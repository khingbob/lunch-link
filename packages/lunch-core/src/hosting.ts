import { ended } from "./lunch";
import {
  dateKey, DEMO_USER, friendlyDate, hasOverlap, LUNCH_TIMES, normalizeLanguages, occupiedTables,
  TABLE_NUMBERS, type Lobby, type NewLobby,
} from "./lunch";
import { seriesDates, type Frequency } from "./series";

export const hostSteps = ["Details", "Time & place", "Group"] as const;

// Give feedback before the final submit. createSeries and updateLobby still validate on save.
export function inspectHostDraft(lobbies: Lobby[], draft: NewLobby, frequency: Frequency, original?: Lobby) {
  const dates = seriesDates(draft.date, frequency);
  const occupied = new Set<number>();
  const members = original?.members.map(member => member.id) ?? [DEMO_USER.id];
  const moved = !original || original.date !== draft.date || original.time !== draft.time;
  let timing = !dates.length || draft.date < dateKey() ? "Choose today or a future date." :
    !LUNCH_TIMES.includes(draft.time) ? "Choose a lunch time or try another date." :
    ended(draft) ? "This lunch has ended. Pick a later time or another day." : "";
  if (!timing) {
    for (const date of dates) {
      const slot = { id: original?.id, time: draft.time, location: draft.location, date };
      for (const number of occupiedTables(lobbies, slot)) occupied.add(number);
      if (!timing && moved && hasOverlap(lobbies, slot, members)) {
        timing = `${friendlyDate(date)} at ${draft.time} overlaps another lunch. Try a different time.`;
      }
    }
  }
  const table = draft.tableNumber;
  if (!timing && table !== undefined) {
    if (!TABLE_NUMBERS.includes(table)) timing = `Choose a table number from 1 to ${TABLE_NUMBERS.length}.`;
    else if (occupied.has(table)) timing = `Table ${table} is in use. Change or remove it.`;
  }
  const name = draft.title.trim();
  const issues = [
    name.length < 5 || name.length > 70 ? "Choose a lunch name with 5 to 70 characters." : "",
    timing,
    normalizeLanguages(draft.languages).length ? "" : "Choose a conversation language.",
  ];
  return { dates, occupied, issues };
}
