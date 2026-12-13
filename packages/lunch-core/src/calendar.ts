import { lunchMeeting, meetingPoint, mensaInfo, tablePlace, timeEnd, type Lobby } from "./lunch";

// Fold calendar content lines by UTF-8 byte count without splitting characters.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}

export function calendarFile(lunches: Lobby[], alarmMinutes?: (lunch: Lobby) => number | undefined) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LunchLink//Campus Lunch//EN",
    ...lunches.flatMap(lunch => calendarEvent(lunch, alarmMinutes?.(lunch))),
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}

function calendarEvent(lobby: Lobby, minutes?: number) {
  const escape = (text: string) =>
    text
      .replace(/\\/g, "\\\\")
      .replace(/\r\n?|\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  const venue = mensaInfo(lobby.location);
  const directions = lunchDirections(lobby);
  const stamp = `${lobby.date.replaceAll("-", "")}T${lobby.time.replace(":", "")}00`;
  const end = `${lobby.date.replaceAll("-", "")}T${timeEnd(lobby.time).replace(":", "")}00`;
  return [
    "BEGIN:VEVENT",
    `UID:${lobby.id}@lunchlink.local`,
    `DTSTAMP:${new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=Europe/Berlin:${stamp}`,
    `DTEND;TZID=Europe/Berlin:${end}`,
    `SUMMARY:${escape(lobby.title)}`,
    `LOCATION:${escape(`${venue.name} - ${venue.floor} - ${meetingPoint(lobby)} - ${venue.address}`)}`,
    `DESCRIPTION:${escape(`${lobby.description}\n${directions}`)}`,
    ...(minutes ? [
      "BEGIN:VALARM",
      `TRIGGER:-PT${minutes}M`,
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(`Time to leave for ${venue.name} · ${meetingPoint(lobby)}`)}`,
      "END:VALARM",
    ] : []),
    "END:VEVENT",
  ];
}

function lunchDirections(lobby: Lobby) {
  const spot = lunchMeeting(lobby);
  const next = lobby.tableNumber === undefined
    ? "Find seats together."
    : `Then head to demo table ${lobby.tableNumber}. ${tablePlace(lobby.tableNumber).directions}`;
  return `${spot.directions} ${next}`;
}
