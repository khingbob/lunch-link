import { fitsWindow, type Lobby, type recommendLunches, type TimeWindow } from "./lunch";

export type Match = ReturnType<typeof recommendLunches>[number];

export function matchesOn(matches: Match[], date: string, window: TimeWindow | null) {
  return matches.filter(({ lobby }) => lobby.date === date &&
    (!window || fitsWindow(lobby, { ...window, date })));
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

export function lunchRound(matches: Match[], date: string, window: TimeWindow | null, passed: string[]) {
  const available = matchesOn(matches, date, window).filter(({ lobby }) => !passed.includes(lobby.id));
  const total = Math.min(3, passed.length + available.length);
  // Let the final suggestion broaden the topic after two familiar picks were passed.
  const change = passed.length === 2 && matches.filter(m => passed.includes(m.lobby.id) && m.topicMatch).length === 2
    ? available.find(m => !m.topicMatch && !m.sharedInterests.length) : undefined;
  const pick = passed.length < total ? change ?? available[0] : undefined;
  return { pick, total };
}

export function matchReason(match: Match) {
  const reasons = [];
  if (match.moodMatch) reasons.push(`${match.lobby.mood} fits your mood`);
  if (match.sharedInterests.length) reasons.push(`Matches ${match.sharedInterests.slice(0, 2).join(" & ")}`);
  else if (match.topicMatch) reasons.push(`Related topic · ${match.lobby.category}`);
  const friend = match.friendsAtTable[0];
  const familiar = match.pastLunchMates[0];
  if (friend) reasons.push(`Your friend ${friend.name} is going`);
  else if (familiar) reasons.push(`You’ve had lunch with ${familiar.name} before`);
  if (match.sharedLanguages.length) reasons.push(`You speak ${match.sharedLanguages[0]}`);
  return reasons.slice(0, 2).join(" · ") || `${match.lobby.host.name} has room at the table`;
}

export function surprisePick(matches: Match[], date: string, window: TimeWindow | null,
  passed: string[], currentId?: string, random = Math.random) {
  const options = matchesOn(matches, date, window).filter(match =>
    !match.topicMatch && !match.sharedInterests.length &&
    match.lobby.id !== currentId && !passed.includes(match.lobby.id));
  return options[Math.floor(random() * options.length)];
}
