import { type TimeWindow } from "./lunch";
import { BREAK_MARKS, MIN_BREAK_STEPS } from "./schedule";

export type TimetableBreaks = Record<string, TimeWindow[]>;
export type TimetableOptions = {
  saved: TimetableBreaks;
  onApply: (breaks: TimetableBreaks | null) => void;
};

export const MAX_TIMETABLE_SIZE = 2_000_000;
const hour = 3_600_000;
const day = 24 * hour;
const week = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const invalid = "Check your .ics export. Every class needs valid start and end times.";
const unsupported = "Export individual classes or use daily or weekly repeats.";
type Field = { name: string; params: string; value: string };
type Stamp = { time: number; utc: boolean; allDay: boolean };

// Store wall-clock values on a UTC grid so the device time zone never shifts a class.
function stamp({ params, value }: Field): Stamp {
  const match = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value);
  if (!match) throw new Error(invalid);
  const [, y, m, d, h = "00", min = "00", s = "00", z] = match;
  const time = Date.UTC(+y, +m - 1, +d, +h, +min, +s);
  const normalized = new Date(time).toISOString().replace(/[-:]/g, "").slice(0, 15);
  if (normalized !== y + m + d + "T" + h + min + s) throw new Error(invalid);
  const zone = /;TZID="?([^";]+)/i.exec(params)?.[1]?.toUpperCase();
  if (zone && !["EUROPE/BERLIN", "UTC", "ETC/UTC", "W. EUROPE STANDARD TIME"].includes(zone)) {
    throw new Error("Export your timetable in Munich time or UTC.");
  }
  return { time, utc: !!z || zone === "UTC" || zone === "ETC/UTC", allDay: !match[4] };
}

const munichHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
function local(time: number, utc: boolean) {
  if (!utc) return time;
  const offset = (Number(munichHour.format(time)) - new Date(time).getUTCHours() + 24) % 24;
  return time + offset * hour;
}

function readEvents(text: string) {
  if (text.length > MAX_TIMETABLE_SIZE) throw new Error("Choose a timetable under 2 MB.");
  const lines = text.trim().replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  if (lines[0].toUpperCase() !== "BEGIN:VCALENDAR" || lines.at(-1)?.toUpperCase() !== "END:VCALENDAR") {
    throw new Error("Choose an iCalendar (.ics) export from your university.");
  }
  const events: Field[][] = [];
  let fields: Field[] | undefined;
  let alarm = false;
  for (const line of lines) {
    const colon = line.indexOf(":");
    const header = line.slice(0, colon);
    const name = header.split(";", 1)[0].toUpperCase();
    const value = line.slice(colon + 1).trim();
    if (name === "BEGIN" && value.toUpperCase() === "VEVENT") {
      if (fields) throw new Error(invalid);
      fields = [];
    } else if (fields && name === "END" && value.toUpperCase() === "VEVENT") {
      if (alarm) throw new Error(invalid);
      events.push(fields);
      if (events.length > 2000) throw new Error("Export a shorter date range (up to 2,000 classes).");
      fields = undefined;
    } else if (fields && (name === "BEGIN" || name === "END") && value.toUpperCase() === "VALARM") {
      alarm = name === "BEGIN";
    } else if (fields && !alarm && line.trim()) {
      if (colon < 1) throw new Error(invalid);
      fields.push({ name, params: header.slice(name.length), value });
    }
  }
  if (fields || !events.length) throw new Error("No complete classes found in this .ics calendar.");
  return events;
}

function duration(start: Stamp, fields: Field[]) {
  const end = fields.find(f => f.name === "DTEND");
  if (end) {
    const finish = stamp(end);
    if (finish.utc !== start.utc || finish.allDay !== start.allDay) throw new Error(invalid);
    return finish.time - start.time;
  }
  const value = fields.find(f => f.name === "DURATION")?.value;
  if (!value) return start.allDay ? day : 0;
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value);
  if (!match) throw new Error(invalid);
  const [, d = 0, h = 0, m = 0, s = 0] = match;
  return +d * day + +h * hour + +m * 60000 + +s * 1000;
}

// Jump straight to the first relevant week without losing the semester's COUNT.
function repeats(start: Stamp, rule: string, from: number, to: number) {
  const parts: Record<string, string> = {};
  for (const pair of rule.toUpperCase().split(";")) {
    const [key, value, extra] = pair.split("=");
    if (!["FREQ", "INTERVAL", "BYDAY", "COUNT", "UNTIL", "WKST"].includes(key)) throw new Error(unsupported);
    if (!value || key in parts || extra !== undefined) throw new Error(invalid);
    parts[key] = value;
  }
  const { FREQ, INTERVAL = "1", BYDAY, COUNT, UNTIL, WKST = "MO" } = parts;
  const weekly = FREQ === "WEEKLY";
  if ((!weekly && FREQ !== "DAILY") || !week.includes(WKST) || (!weekly && BYDAY)) throw new Error(unsupported);
  if (!/^[1-9]\d{0,8}$/.test(INTERVAL) || (COUNT && !/^[1-9]\d{0,8}$/.test(COUNT))) throw new Error(invalid);
  const limit = UNTIL && stamp({ name: "UNTIL", params: "", value: UNTIL });
  const until = limit ? local(limit.time, limit.utc) + (limit.allDay ? day - 1 : 0) : Infinity;

  const startOfWeek = week.indexOf(WKST);
  const orderedWeek = [...week.slice(startOfWeek), ...week.slice(0, startOfWeek)];
  const firstDay = weekly ? orderedWeek.indexOf(week[(new Date(start.time).getUTCDay() + 6) % 7]) : 0;
  const days = BYDAY ? BYDAY.split(",").map(d => orderedWeek.indexOf(d)).sort() : [firstDay];
  if (days.includes(-1) || !days.includes(firstDay) || new Set(days).size !== days.length) throw new Error(invalid);
  const origin = start.time - firstDay * day;
  const step = (weekly ? 7 : 1) * +INTERVAL * day;
  const period = Math.max(0, Math.floor((from - origin) / step));
  let index = period * days.length - days.indexOf(firstDay);
  const dates: number[] = [];
  for (let base = origin + period * step; base < to; base += step) {
    for (const offset of days) {
      const time = base + offset * day;
      if (index >= Number(COUNT ?? Infinity) || time >= to || local(time, start.utc) > until) return dates;
      if (index >= 0 && time >= from) dates.push(time);
      index++;
    }
  }
  return dates;
}

export function parseTimetable(text: string, date: string): TimetableBreaks {
  const from = stamp({ name: "", params: "", value: date.replace(/-/g, "") }).time;
  const to = from + 28 * day;
  const events = readEvents(text);
  const replaced = new Map<string, Set<number>>();
  for (const fields of events) {
    const instance = fields.find(f => f.name === "RECURRENCE-ID");
    if (!instance) continue;
    const id = fields.find(f => f.name === "UID")?.value;
    if (!id || /RANGE=/i.test(instance.params)) throw new Error(unsupported);
    const { time, utc } = stamp(instance);
    const skipped = replaced.get(id) ?? new Set<number>();
    skipped.add(local(time, utc));
    replaced.set(id, skipped);
  }

  const busy = new Map<number, boolean[]>();
  for (const fields of events) {
    const get = (name: string) => fields.find(f => f.name === name);
    if (get("STATUS")?.value.toUpperCase() === "CANCELLED" || get("TRANSP")?.value.toUpperCase() === "TRANSPARENT") continue;
    const field = get("DTSTART");
    if (!field) throw new Error(invalid);
    const start = stamp(field);
    const length = duration(start, fields);
    if (!(length > 0) || !Number.isSafeInteger(length)) throw new Error(invalid);
    const rule = get("RRULE");
    if (get("EXRULE") || fields.filter(f => f.name === "RRULE").length > 1 || (rule && length > 31 * day)) {
      throw new Error(unsupported);
    }
    const dates = rule ? repeats(start, rule.value, from - length - day, to) : [start.time];
    const skipped = new Set<number>();
    const skippedDays = new Set<number>();
    for (const item of fields) {
      if (item.name !== "EXDATE" && item.name !== "RDATE") continue;
      for (const value of item.value.split(",")) {
        const extra = stamp({ ...item, value });
        if (item.name === "EXDATE" && extra.allDay) skippedDays.add(extra.time);
        else if (item.name === "EXDATE") skipped.add(local(extra.time, extra.utc));
        else if (extra.utc === start.utc) dates.push(extra.time);
        else throw new Error(unsupported);
      }
    }
    const overrides = !get("RECURRENCE-ID") && replaced.get(get("UID")?.value ?? "");
    for (const time of dates) {
      const begin = local(time, start.utc);
      const midnight = Math.floor(begin / day) * day;
      if (skipped.has(begin) || skippedDays.has(midnight) || (overrides && overrides.has(begin))) continue;
      const end = local(time + length, start.utc);
      for (let d = Math.max(from, midnight); d < Math.min(to, end); d += day) {
        const slots = busy.get(d) ?? Array<boolean>(BREAK_MARKS.length - 1).fill(false);
        for (let i = 0; i < slots.length; i++) {
          const slot = d + 11 * hour + i * hour / 4;
          if (begin < slot + hour / 4 && end > slot) slots[i] = true;
        }
        busy.set(d, slots);
      }
    }
  }

  const result: TimetableBreaks = {};
  for (const [d, slots] of [...busy].sort(([a], [b]) => a - b)) {
    const date = new Date(d).toISOString().slice(0, 10);
    result[date] = [];
    let left = 0;
    for (let right = 0; right <= slots.length; right++) {
      if (right < slots.length && !slots[right]) continue;
      if (right - left >= MIN_BREAK_STEPS) result[date].push({ date, start: BREAK_MARKS[left], end: BREAK_MARKS[right] });
      left = right + 1;
    }
  }
  if (!busy.size) throw new Error("No classes in the four weeks from " + date + ". Try a different start date.");
  return result;
}

export function breakSummary(windows: TimeWindow[]) {
  return windows.map(w => w.start + "–" + w.end).join(" · ") || "Busy · no 45-minute break";
}
