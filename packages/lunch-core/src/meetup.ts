import { lunchMeeting, mensaInfo, timeEnd, type Lobby } from "./lunch";
import { signFor } from "./signs";

// A meeting note is safe to forward without distributing a seat or a room code.
export function meetingNote(lunch: Lobby) {
  const venue = mensaInfo(lunch.location);
  const spot = lunchMeeting(lunch);
  const sign = signFor(lunch.id);
  const date = new Date(lunch.date + "T12:00:00").toLocaleDateString("en-GB",
    { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return [
    `LunchLink · ${date} · ${lunch.time}–${timeEnd(lunch.time)} (Munich time)`,
    `${venue.name} · ${venue.address} · ${venue.floor}`,
    `Meet by the ${spot.name.toLowerCase()}. ${spot.directions}`,
    `Look for the ${sign.name.toLowerCase()} sign ${sign.glyph}.`,
    lunch.tableNumber ? `Then head to table ${lunch.tableNumber}.` : "",
  ].filter(Boolean).join("\n");
}
