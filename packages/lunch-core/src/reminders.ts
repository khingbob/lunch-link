import { campusNow } from "./clock";
import { attending, type Demo } from "./bookings";
import { lunchEnd } from "./chat";
import { friendlyDate, LUNCH_MINUTES, MENSAS, meetingPoint, type Lobby, type Mensa } from "./lunch";

export type ReminderSettings = {
  enabled: boolean;
  browser: boolean;
  walk: Partial<Record<Mensa, number>>;
  buffer: number;
};
type ReminderState = Demo & { reminders?: unknown };
export type ReminderProps = { state: Demo; onChange: (next: Demo) => void };
export type WatchProps = { state: Demo; onOpen: (lunch: Lobby) => void };

export const defaultWalk = 10;
export const walkOptions = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
export const bufferOptions = [0, 5, 10, 15, 20];

export function reminderSettings(state: ReminderState): ReminderSettings {
  const saved = state.reminders as Partial<ReminderSettings> | undefined;
  const walk: ReminderSettings["walk"] = {};
  for (const { name } of MENSAS) {
    const value = saved?.walk?.[name];
    if (value !== undefined && walkOptions.includes(value)) walk[name] = value;
  }
  const buffer = saved?.buffer ?? 5;
  return {
    enabled: saved?.enabled === true, browser: saved?.browser === true,
    walk, buffer: bufferOptions.includes(buffer) ? buffer : 5,
  };
}

export function alarmMinutes(state: ReminderState) {
  const { enabled, walk, buffer } = reminderSettings(state);
  return (lunch: Lobby) => enabled ? (walk[lunch.location] ?? defaultWalk) + buffer : undefined;
}

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function reminderPlans(state: ReminderState, now = campusNow()) {
  const minutes = alarmMinutes(state);
  if (!state.user) return [];
  return state.lobbies.flatMap(lunch => {
    const lead = minutes(lunch);
    if (!lead || !attending(lunch) || lunch.waitlist) return [];
    if (!Number.isFinite(Date.parse(lunch.date + "T12:00Z"))) return [];
    const start = lunchEnd(lunch) - LUNCH_MINUTES * 60_000;
    if (!Number.isFinite(start) || start <= now) return [];
    const leaveAt = start - lead * 60_000;
    return [{
      key: JSON.stringify([lunch.id, lunch.date, lunch.time]),
      lunch, start, leaveAt, leaveTime: clock.format(leaveAt),
      message: `${lunch.location} · ${meetingPoint(lunch)} · ${lunch.time} · ${lunch.title}`,
    }];
  }).sort((a, b) => a.leaveAt - b.leaveAt);
}
type Plan = ReturnType<typeof reminderPlans>[number];

export function reminderPreview(plan?: Plan) {
  if (!plan) return "Join a lunch to see when to leave.";
  const when = plan.leaveAt <= campusNow() ? "Leave now" : `${friendlyDate(plan.lunch.date)} · Leave at ${plan.leaveTime}`;
  return `${when} for ${plan.lunch.location} · Lunch at ${plan.lunch.time}`;
}

// Keep a separate delivery log so notifications never overwrite a booking update.
// Changing the walk after an alert must not alert twice for the same lunch.
export function reminderLog(read: () => string | null, write: (data: string) => void) {
  const memory = new Map<string, number>();
  return (plan: Plan) => {
    const now = campusNow();
    if (now < plan.leaveAt || now >= plan.start) return false;
    try {
      const saved = JSON.parse(read() || "{}");
      for (const [key, start] of Object.entries(saved)) {
        if (typeof start === "number" && start > now) memory.set(key, start);
      }
    } catch { /* Continue in memory if persistence is unavailable. */ }
    for (const [key, start] of memory) if (start <= now) memory.delete(key);
    if (memory.has(plan.key)) return false;
    memory.set(plan.key, plan.start);
    try { write(JSON.stringify(Object.fromEntries(memory))); }
    catch { /* The in-memory delivery log still covers this session. */ }
    return true;
  };
}

// Recreate this watcher when a booking or preference changes. Also check on
// resume because backgrounded tabs and apps may suspend their timers.
export function watchReminders(state: ReminderState, notify: (plan: Plan) => void) {
  let timer: ReturnType<typeof setTimeout>;
  function stop() { clearTimeout(timer); }
  function check() {
    stop();
    const now = campusNow();
    for (const plan of reminderPlans(state, now)) {
      if (plan.leaveAt > now) {
        timer = setTimeout(check, Math.min(plan.leaveAt - now, 2_147_483_647));
        break;
      }
      notify(plan);
    }
  }
  check();
  return { check, stop };
}
