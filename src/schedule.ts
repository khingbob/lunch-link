import { validWindow, type TimeWindow } from "../packages/lunch-core/src/index";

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
