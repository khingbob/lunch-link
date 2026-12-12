import { fitsWindow, type recommendLunches, type TimeWindow } from "./model";

export type Match = ReturnType<typeof recommendLunches>[number];

export function lunchRound(matches: Match[], date: string, window: TimeWindow | null, passed: string[]) {
  const available = matches.filter(({ lobby }) =>
    lobby.date === date && !passed.includes(lobby.id) && (!window || fitsWindow(lobby, window))
  );
  const total = Math.min(3, passed.length + available.length);
  const pick = passed.length < total ? available[0] : undefined;
  return { pick, total };
}

export function matchReason(match: Match) {
  const reasons = [];
  if (match.topicMatch) reasons.push(`You picked ${match.lobby.category}`);
  const friend = match.friendsAtTable[0];
  const familiar = match.pastLunchMates[0];
  if (friend) reasons.push(`Your friend ${friend.name} is going`);
  else if (familiar) reasons.push(`You’ve had lunch with ${familiar.name} before`);
  if (match.sharedLanguages.length) reasons.push(`You speak ${match.sharedLanguages[0]}`);
  return reasons.slice(0, 2).join(" · ") || `${match.lobby.host.name} has room at the table`;
}
