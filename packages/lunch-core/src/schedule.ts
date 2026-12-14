import type { TimetableBreaks } from "./timetable";
import { dateKey, isOpenDay, LUNCH_ENDS, LUNCH_TIMES, openDay, validWindow, type LunchHours, type TimeWindow } from "./lunch";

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

export type DayBreaks = Record<string, TimeWindow | null>;
type Schedule = { timetable: TimetableBreaks; dayBreaks: DayBreaks; weeklyHours: WeeklyHours; availability: TimeWindow | null };

export function restoreDayBreaks(raw: DayBreaks | undefined, legacy: TimeWindow | null): DayBreaks {
  const today = dateKey();
  const result: DayBreaks = {};
  if (legacy?.date === today) result[today] = legacy.start === "11:00" && legacy.end === "14:00" ? null : legacy;
  for (const [date, value] of Object.entries(raw ?? {})) {
    if (date < today || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (value === null || validWindow(value)) result[date] = value && { start: value.start, end: value.end, date };
  }
  return result;
}

export function activeBreak(schedule: Pick<Schedule, "dayBreaks" | "weeklyHours">, date: string) {
  return date in schedule.dayBreaks ? schedule.dayBreaks[date] : hoursFor(date, schedule.weeklyHours);
}

export function restoreTimetable(raw: TimetableBreaks | undefined): TimetableBreaks {
  const clean: TimetableBreaks = {};
  const today = dateKey();
  for (const [date, windows] of Object.entries(raw ?? {})) {
    if (date < today || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const parsed = new Date(date);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) continue;
    if (!Array.isArray(windows) || !windows.every(w => w && validWindow(w))) continue;
    clean[date] = windows.map(({ start, end }) => ({ date, start, end }));
  }
  return clean;
}

// Keep hand-edited hours underneath imports so clearing the timetable is reversible.
export function withTimetable<T extends Schedule>(state: T, changes: TimetableBreaks | null) {
  const timetable: TimetableBreaks = changes ? restoreTimetable({ ...state.timetable, ...changes }) : {};
  return { ...state, timetable };
}

export function lunchHours(schedule: Schedule, date: string): LunchHours {
  return schedule.timetable[date] ?? activeBreak(schedule, date);
}

export function hoursLabel(hours: LunchHours): string {
  if (!hours) return "Any time";
  if (Array.isArray(hours)) {
    if (!hours.length) return "No break";
    if (hours.length > 1) return hours.length + " breaks";
    return hoursLabel(hours[0]);
  }
  return hours.start + "–" + hours.end;
}

export function lunchDates(timetable: TimetableBreaks, selected: string) {
  // One week of Mensa days, plus any chosen or timetabled weekday.
  const week = [0, 1, 2, 3, 4].map(openDay);
  return [...new Set([...week, selected, ...Object.keys(timetable)])].filter(isOpenDay).sort();
}

export function withDayBreak<T extends Schedule>(state: T, date: string, value: TimeWindow | null) {
  const dayBreaks = { ...state.dayBreaks, [date]: value && { ...value, date } };
  const timetable = { ...state.timetable };
  delete timetable[date];
  return { ...state, timetable, dayBreaks, availability: dayBreaks[dateKey()] ?? null };
}

export function withWeeklyBreaks<T extends Schedule>(state: T, weeklyHours: WeeklyHours, applied: number[]) {
  const dayBreaks = { ...state.dayBreaks };
  for (const date of Object.keys(dayBreaks)) {
    if (applied.includes(new Date(date + "T12:00:00").getDay())) delete dayBreaks[date];
  }
  return { ...state, weeklyHours, dayBreaks, availability: dayBreaks[dateKey()] ?? null };
}
