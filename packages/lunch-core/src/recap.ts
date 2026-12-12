import type { Demo } from "./bookings";
import { lunchEnd } from "./chat";

const campusDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit",
});

// Count calendar weeks from Monday 5 January 1970, independent of DST.
function week(date: string) {
  return Math.floor((Date.parse(date) / 86_400_000 - 4) / 7);
}

function lunchStreak(firstMeetings: Set<number>, today: string) {
  const thisWeek = week(today);
  let current = 0;
  let best = 0;
  let previous = -Infinity;
  for (const value of firstMeetings) {
    current = value === previous + 1 ? current + 1 : 1;
    best = Math.max(best, current);
    previous = value;
  }
  // Give the student until Sunday evening to continue last week's streak.
  if (previous < thisWeek - 1) current = 0;
  const weeks = Array.from({ length: 6 }, (_, index) => firstMeetings.has(thisWeek - 5 + index));
  const message = weeks.at(-1)
    ? "You met someone new this week. Keep it going next week!"
    : current ? "Meet someone new by Sunday to keep your streak." : "Meet someone new each week to build your streak.";
  return { current, best, weeks, message };
}

export function recap({ user, lobbies }: Demo, now = new Date()) {
  const today = campusDate.format(now);
  const completed = lobbies.filter(lunch =>
    user && lunch.members.some(m => m.id === user.id) &&
    lunch.members.some(m => m.id !== user.id) && lunchEnd(lunch) <= now.getTime()
  ).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const seen = new Set<string>();
  const firstMeetings = new Set<number>();
  for (const { members, date } of completed) {
    for (const member of members) {
      if (member.id === user?.id || seen.has(member.id)) continue;
      seen.add(member.id);
      firstMeetings.add(week(date));
    }
  }
  return { streak: lunchStreak(firstMeetings, today) };
}
