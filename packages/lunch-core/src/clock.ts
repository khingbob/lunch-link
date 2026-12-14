// The renderers select a clock once per session. The room server instead injects
// its own clock per room store, so a presentation never changes live requests.
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
const hour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
let presenting = false;
export function setPresentation(enabled: boolean) { presenting = enabled; }
export function isPresentation() { return presenting; }
export function roomPath() { return presenting ? "/api/rooms?demo=1" : "/api/rooms"; }
export function inviteSuffix() { return presenting ? "&demo=1" : ""; }

// All lunch times are safely outside the daylight-saving transition hour.
export function campusTime(date: string, time: string) {
  const noon = Date.parse(date + "T12:00Z");
  if (!Number.isFinite(noon)) return NaN;
  const offset = Number(hour.format(noon)) - 12;
  return Date.parse(date + "T" + time + "Z") - offset * 3_600_000;
}
export function presentationNow() { return campusTime(day.format(Date.now()), "11:55"); }
// The demo always runs at a fixed time before lunch service, so every lunch today is still open.
export const DEMO_TIME = "10:45";
// The clock starts at 10:45 today when the app opens and then runs normally, so chat replies
// and reminders still arrive. Unit tests keep the real clock.
const testing = !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITEST;
const shift = testing ? 0 : campusTime(day.format(Date.now()), DEMO_TIME) - Date.now();
export function demoNow() { return Date.now() + shift; }
export function campusNow() { return presenting ? presentationNow() : demoNow(); }
export function campusDay(offset = 0) {
  const today = day.format(Date.now());
  if (!offset) return today;
  return new Date(Date.parse(today) + offset * 86_400_000).toISOString().slice(0, 10);
}
