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
export function campusNow() { return presenting ? presentationNow() : Date.now(); }
export function campusDay(offset = 0) {
  const today = day.format(Date.now());
  if (!offset) return today;
  return new Date(Date.parse(today) + offset * 86_400_000).toISOString().slice(0, 10);
}
