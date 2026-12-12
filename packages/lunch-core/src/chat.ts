import { timeEnd, type Lobby } from "./lunch";

// All Mensa slots are at midday, safely outside the DST transition hour.
const munichHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
export function lunchEnd(lunch: Lobby) {
  const utcNoon = Date.parse(lunch.date + "T12:00Z");
  const offset = Number(munichHour.format(utcNoon)) - 12;
  return Date.parse(lunch.date + "T" + timeEnd(lunch.time) + "Z") - offset * 3_600_000;
}
