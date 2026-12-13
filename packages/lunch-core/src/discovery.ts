import { campusNow } from "./clock";
import { fitsHours, type Lobby, type recommendLunches, type LunchHours } from "./lunch";

export type Match = ReturnType<typeof recommendLunches>[number];

export function matchesOn(matches: Match[], date: string, window: LunchHours) {
  return matches.filter(({ lobby }) => lobby.date === date &&
    fitsHours(lobby, window));
}

// A pass affects suggestions, never membership or search visibility.
export function browseOrder(lobbies: Lobby[], matches: Match[], passed: string[]) {
  const ranks = new Map(matches.map(({ lobby }, index) => [lobby.id, index]));
  function rank(lobby: Lobby) {
    if (passed.includes(lobby.id)) return matches.length + 1;
    return ranks.get(lobby.id) ?? matches.length;
  }
  return [...lobbies].sort((a, b) => rank(a) - rank(b));
}

export function lunchRound(matches: Match[], date: string, window: LunchHours, passed: string[]) {
  const available = matchesOn(matches, date, window).filter(({ lobby }) => !passed.includes(lobby.id));
  const total = Math.min(3, passed.length + available.length);
  // Let the final suggestion broaden the topic after two familiar picks were passed.
  const change = passed.length === 2 && matches.filter(m => passed.includes(m.lobby.id) && m.topicMatch).length === 2
    ? available.find(m => !m.topicMatch && !m.sharedInterests.length) : undefined;
  const pick = passed.length < total ? change ?? available[0] : undefined;
  return { pick, total };
}

export function matchReason(match: Match, blind = false, hours: LunchHours = null) {
  const windows = Array.isArray(hours) ? hours : hours ? [hours] : [];
  const slot = windows.find(window => fitsHours(match.lobby, window));
  const reasons = [];
  if (match.sharedInterests.length) reasons.push(`You picked “${match.sharedInterests[0]}”`);
  else if (match.topicMatch) reasons.push(`You’re into ${match.lobby.category}`);
  if (slot) reasons.push(`Fits your ${slot.start}–${slot.end} break`);
  if (match.moodMatch) reasons.push(`${match.lobby.mood} fits your mood`);
  const friend = match.friendsAtTable[0];
  const familiar = match.pastLunchMates[0];
  if (friend && !blind) reasons.push(`Your friend ${friend.name} is going`);
  else if (familiar && !blind) reasons.push(`You’ve had lunch with ${familiar.name} before`);
  if (match.sharedLanguages.length) reasons.push(`Chat in ${match.sharedLanguages[0]}`);
  return reasons.slice(0, 2).join(" · ") || (blind ? "Meet the group after joining" : `${match.lobby.host.name} has room at the table`);
}

export function surprisePick(matches: Match[], date: string, window: LunchHours,
  passed: string[], currentId?: string, random = Math.random) {
  const options = matchesOn(matches, date, window).filter(match =>
    !match.topicMatch && !match.sharedInterests.length &&
    match.lobby.id !== currentId && !passed.includes(match.lobby.id));
  return options[Math.floor(random() * options.length)];
}

// Compare campus wall times even when a student’s phone is set to a different zone.
export function lastMinute(matches: Match[], now = new Date(campusNow())) {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "medium", hourCycle: "h23",
  }).formatToParts(now);
  const number = (key: string) => parts.find(part => part.type === key)?.value;
  const campus = Date.parse(number("year") + "-" + number("month") + "-" + number("day") +
    "T" + number("hour") + ":" + number("minute") + ":" + number("second") + "Z") + now.getMilliseconds();
  return matches.map(m => m.lobby).filter(l => {
    const delta = Date.parse(l.date + "T" + l.time + ":00Z") - campus;
    return delta >= 0 && delta <= 15 * 60_000;
  }).sort((a,b) => a.time.localeCompare(b.time));
}
