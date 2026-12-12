import { LUNCH_ENDS, LUNCH_TIMES, validWindow, type TimeWindow } from "./lunch";

export const BREAK_MARKS = [...LUNCH_TIMES, ...LUNCH_ENDS.slice(-3)] as const;
export const MIN_BREAK_STEPS = 3;

export function breakSlot(time: string): number {
  return BREAK_MARKS.indexOf(time as (typeof BREAK_MARKS)[number]);
}

export function adjustBreakWindow(
  current: Pick<TimeWindow, "start" | "end">,
  nextStartSlot: number,
  nextEndSlot: number,
  activeThumb?: 0 | 1,
): Pick<TimeWindow, "start" | "end"> {
  const maxStart = BREAK_MARKS.length - 1 - MIN_BREAK_STEPS;
  let start = Math.max(0, Math.min(maxStart, Math.round(nextStartSlot)));
  let end = Math.max(MIN_BREAK_STEPS, Math.min(BREAK_MARKS.length - 1, Math.round(nextEndSlot)));
  if (end - start < MIN_BREAK_STEPS) {
    if (activeThumb === 1) {
      start = Math.max(0, end - MIN_BREAK_STEPS);
      end = Math.max(end, start + MIN_BREAK_STEPS);
    } else {
      end = Math.min(BREAK_MARKS.length - 1, start + MIN_BREAK_STEPS);
      start = Math.min(start, end - MIN_BREAK_STEPS);
    }
  }
  const window = { start: BREAK_MARKS[start], end: BREAK_MARKS[end] };
  return validWindow(window) ? window : { start: current.start, end: current.end };
}

export function stepBreakBound(
  current: Pick<TimeWindow, "start" | "end">,
  bound: "start" | "end",
  deltaSteps: -1 | 1,
): Pick<TimeWindow, "start" | "end"> {
  const start = breakSlot(current.start);
  const end = breakSlot(current.end);
  if (start < 0 || end < 0) return current;
  return bound === "start"
    ? adjustBreakWindow(current, start + deltaSteps, end, 0)
    : adjustBreakWindow(current, start, end + deltaSteps, 1);
}

export type WeeklyHours = Partial<Record<number, Pick<TimeWindow, "start" | "end">>>;
export const weekdays = [1, 2, 3, 4, 5, 6, 0];

export function restoreHours(raw?: WeeklyHours): WeeklyHours {
  const clean: WeeklyHours = {};
  for (const day of weekdays) {
    const window = raw?.[day];
    if (window && validWindow(window)) clean[day] = { start: window.start, end: window.end };
  }
  return clean;
}

export function hoursFor(date: string, hours: WeeklyHours): TimeWindow | null {
  const window = hours[new Date(date + "T12:00:00").getDay()];
  return window ? { ...window, date } : null;
}

export function groupHours(hours: WeeklyHours) {
  const groups: { days: number[]; window: TimeWindow }[] = [];
  for (const day of weekdays) {
    const window = hours[day];
    if (!window) continue;
    const match = groups.find(group => group.window.start === window.start && group.window.end === window.end);
    if (match) match.days.push(day);
    else groups.push({ days: [day], window });
  }
  return groups;
}

export function applyHours(hours: WeeklyHours, days: number[], window: TimeWindow | null): WeeklyHours {
  const next = { ...hours };
  for (const day of days) {
    if (window) next[day] = { start: window.start, end: window.end };
    else delete next[day];
  }
  return next;
}
