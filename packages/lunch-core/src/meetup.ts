import { mensaInfo, type Lobby } from "./lunch";
import { signFor } from "./signs";

// A meeting note is safe to forward without distributing a seat or a room code.
export function meetingNote(lunch: Lobby) {
  const venue = mensaInfo(lunch.location);
  const sign = signFor(lunch.id);
  const date = new Date(lunch.date + "T12:00:00").toLocaleDateString("en-GB",
    { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return [
    `LunchLink · ${date} · ${lunch.time} (Munich time)`,
    `${venue.name} · ${venue.address}`,
    "We’ll agree where to meet in the group chat.",
    `Look for the ${sign.name.toLowerCase()} sign ${sign.glyph}.`,
  ].filter(Boolean).join("\n");
}
