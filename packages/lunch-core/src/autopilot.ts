import { campusNow } from "./clock";
import { attending, type Demo } from "./bookings";
import { DEMO_USER, fitsHours, recommendLunches, timeEnd, userMensa, type Lobby } from "./lunch";
import { lunchHours } from "./schedule";

export type AutopilotProps = {
  state: Demo;
  onChange: (next: Demo) => void;
  onAccept: (lunch: Lobby) => void;
  onHost: () => void;
};

export const weeklyTargets = [1, 2, 3] as const;
type Settings = {
  enabled: boolean;
  weekly: typeof weeklyTargets[number];
  week: string;
  skipped: string[];
  declined: string[];
  snoozed: boolean;
};
type PilotDemo = Demo & { autopilot?: Settings };
type Change = Partial<Pick<Settings, "enabled" | "weekly" | "snoozed">> & {
  skip?: string;
  decline?: string;
  reset?: boolean;
};

const campus = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function campusTime(now: Date) {
  const values = Object.fromEntries(campus.formatToParts(now).map(p => [p.type, p.value]));
  const today = values.year + "-" + values.month + "-" + values.day;
  const weekday = new Date(today).getUTCDay() || 7;
  return { today, time: values.hour + ":" + values.minute, monday: addDays(today, 1 - weekday) };
}

function addDays(date: string, days: number) {
  const cursor = new Date(date);
  cursor.setUTCDate(cursor.getUTCDate() + days);
  return cursor.toISOString().slice(0, 10);
}

function dayLabel(date: string) {
  return new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
}

function strings(input: unknown) {
  return Array.isArray(input) ? input.filter((id): id is string => typeof id === "string") : [];
}

// Only decisions are persisted. Rebuild the proposals against current openings on every visit.
export function pilotPlan(state: PilotDemo, now = new Date(campusNow())) {
  const saved = state.autopilot;
  const enabled = saved?.enabled === true && !!state.user && !!state.preferences;
  const weekly = saved && weeklyTargets.includes(saved.weekly) ? saved.weekly : 1;
  const { today, time, monday } = campusTime(now);
  const nextMonday = addDays(monday, 7);
  const end = addDays(nextMonday, 7);
  // Yesterday's example in a fresh demo isn't a real booking towards the goal.
  const bookings = state.lobbies.filter(l => l.id !== "demo-past-1" && attending(l));
  const bookedDates = new Set(bookings.map(l => l.date));
  const candidates = enabled && state.preferences
    ? recommendLunches(state.lobbies, state.preferences, DEMO_USER.id, { today, now: now.getTime(), friends: state.friends, variety: state.variety })
      .filter(({ lobby }) => lobby.date < end && (lobby.date > today || lobby.time > time) &&
        !bookedDates.has(lobby.date) && fitsHours(lobby, lunchHours(state, lobby.date)))
    : [];
  const count = (start: string, until: string) => bookings.filter(l => l.date >= start && l.date < until).length;
  const previewNext = !candidates.some(m => m.lobby.date < nextMonday) && candidates.length > 0 &&
    count(monday, nextMonday) < weekly && !(saved?.week === monday && saved.snoozed);
  const week = previewNext ? nextMonday : monday;
  const until = addDays(week, 7);
  const booked = count(week, until);
  const decisions = saved?.week === week ? saved : undefined;
  const settings: Settings = {
    enabled, weekly, week, snoozed: decisions?.snoozed === true,
    skipped: strings(decisions?.skipped), declined: strings(decisions?.declined),
  };
  const declined = settings.declined.filter(date => !bookedDates.has(date));
  const remaining = Math.max(0, weekly - booked - declined.length);
  const available = candidates.filter(({ lobby }) => lobby.date >= week && lobby.date < until &&
    !settings.skipped.includes(lobby.id) && !settings.declined.includes(lobby.date));
  const selected: typeof available = [];
  for (const match of available) {
    if (settings.snoozed || selected.length === remaining) break;
    if (!selected.some(m => m.lobby.date === match.lobby.date)) selected.push(match);
  }
  const picks = selected.map(({ lobby: lunch, sharedLanguages, sharedInterests }) => ({
    lunch,
    when: dayLabel(lunch.date) + " · " + lunch.time + "–" + timeEnd(lunch.time),
    details: [lunch.category, sharedLanguages[0] ?? lunch.languages[0],
      lunch.members.length + " of " + lunch.capacity + " seats taken"].filter(Boolean).join(" · "),
    reason: sharedInterests.length ? "Matches " + sharedInterests.slice(0, 2).join(", ") : undefined,
    canTry: available.some(m => m.lobby.id !== lunch.id &&
      !selected.some(other => other.lobby.id !== lunch.id && other.lobby.date === m.lobby.date)),
  })).sort((a, b) => a.lunch.date.localeCompare(b.lunch.date));
  const status = settings.snoozed ? "Snoozed until " + dayLabel(until)
    : booked >= weekly ? "You’ve reached your weekly goal."
    : !remaining ? "No more suggestions for this week."
    : !picks.length ? "No open tables fit your breaks and preferences this week."
    : undefined;
  return {
    settings, picks, status, showHost: enabled && !settings.snoozed && remaining > 0 && !picks.length,
    snoozeLabel: settings.snoozed ? "Resume" : previewNext ? "Snooze next week" : "Snooze this week",
    heading: (previewNext ? "Next week" : "This week") + " · " + userMensa(state.preferences),
    booked, canReset: settings.skipped.length + settings.declined.length > 0,
  };
}

export function changePilot(state: PilotDemo, change: Change): PilotDemo {
  const { settings } = pilotPlan(state);
  const { skip, decline, reset, ...options } = change;
  return { ...state, autopilot: {
    ...settings, ...options, ...(options.enabled === false && { snoozed: false }),
    skipped: reset ? [] : skip ? [...settings.skipped, skip] : settings.skipped,
    declined: reset ? [] : decline ? [...settings.declined, decline] : settings.declined,
  } };
}

export function pilotSummary(state: PilotDemo): string | undefined {
  if (state.autopilot?.enabled !== true) return;
  const count = pilotPlan(state).picks.length;
  return count ? count === 1 ? "1 pick" : count + " picks" : undefined;
}

export function acceptPilot(state: Demo, proposal: Lobby, onAccept: AutopilotProps["onAccept"]) {
  const pick = pilotPlan(state).picks.find(({ lunch }) => lunch.id === proposal.id && lunch.date === proposal.date &&
    lunch.time === proposal.time && lunch.location === proposal.location);
  if (!pick) return false;
  onAccept(pick.lunch);
  return true;
}
