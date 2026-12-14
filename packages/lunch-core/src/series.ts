import {
  assertNoOverlap, assertTableFree, createLobby, friendlyDate, isOpenDay, joinLobby,
  type Lobby, type Member, type NewLobby,
} from "./lunch";

export type Frequency = "once" | NonNullable<Lobby["series"]>["frequency"];

const intervalDays = { daily: 1, weekly: 7, fortnightly: 14 };

export function seriesDates(date: string, frequency: Frequency): string[] {
  // Treat the date as a calendar day. Daylight saving changes must not shift lunch dates.
  const cursor = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(cursor.getTime()) || cursor.toISOString().slice(0, 10) !== date) return [];
  // The Mensa is closed at weekends, so a series never lands on one.
  if (!isOpenDay(date)) return [];
  if (frequency === "once") return [date];
  const step = intervalDays[frequency];
  return Array.from({ length: 28 / step }, () => {
    const current = cursor.toISOString().slice(0, 10);
    cursor.setUTCDate(cursor.getUTCDate() + step);
    return current;
  }).filter(isOpenDay);
}

export function createSeries(lobbies: Lobby[], input: NewLobby, host: Member, frequency: Frequency, generateHex?: (bytes: number) => string): Lobby[] {
  const dates = seriesDates(input.date, frequency);
  if (!dates.length) throw new Error(isOpenDay(input.date) ? "Choose a valid date." : "The Mensa is closed at weekends. Choose a weekday.");
  const created = dates.map((date) => {
    const lunch = createLobby({ ...input, date }, host, generateHex);
    try {
      assertTableFree(lobbies, lunch);
      assertNoOverlap(lobbies, lunch, [host.id]);
    } catch (error) {
      throw datedError(lunch, error);
    }
    return lunch;
  });
  if (frequency !== "once") {
    for (const lunch of created) lunch.series = { id: created[0].id, frequency };
  }
  return created;
}

export function seriesFrom(lobbies: Lobby[], selected: Lobby): Lobby[] {
  const seriesId = selected.series?.id;
  if (!seriesId) return [selected];
  const start = selected.date + selected.time;
  return lobbies.filter((lunch) => lunch.series?.id === seriesId && lunch.date + lunch.time >= start)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export function joinSeries(
  lobbies: Lobby[], selected: Lobby, member: Member, regular: boolean, code?: string,
): Lobby[] {
  const first = lobbies.find((lunch) => lunch.id === selected.id);
  if (!first) throw new Error("This lunch is no longer available.");
  const dates = regular ? seriesFrom(lobbies, first) : [first];
  const updates = new Map<string, Lobby>();
  for (const lunch of dates) {
    if (lunch.members.some(({ id }) => id === member.id)) continue;
    try {
      assertNoOverlap(lobbies, lunch, [member.id]);
      // Each date keeps its own link. Only admission to the selected private date
      // extends that invitation to later private dates in the same series.
      const invitation = lunch === first ? code : first.visibility === "private" ? lunch.inviteCode : undefined;
      updates.set(lunch.id, joinLobby(lunch, member, invitation));
    } catch (error) {
      throw datedError(lunch, error);
    }
  }
  return lobbies.map((lunch) => updates.get(lunch.id) ?? lunch);
}

function datedError(lunch: Lobby, error: unknown) {
  return error instanceof Error ? new Error(`${friendlyDate(lunch.date)} · ${error.message}`) : error;
}
