import { campusNow } from "./clock";
import type { Demo } from "./bookings";
import type { Category, Member } from "./lunch";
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

function semesterFor(date: string) {
  const [year, month] = date.split("-").map(Number);
  if (month >= 4 && month < 10) return { semester: `Summer ${year}`, start: `${year}-04-01` };
  const winter = month < 4 ? year - 1 : year;
  return { semester: `Winter ${winter}/${String(winter + 1).slice(-2)}`, start: `${winter}-10-01` };
}

function wrappedStory(semester: string, lunches: number, hosted: number, people: number,
  newPeople: number, topics: Map<Category, number>) {
  const [first, second] = [...topics].sort((a, b) => b[1] - a[1]);
  const topic = first && first[1] !== second?.[1] ? first[0] : null;
  const slides = lunches ? [
    {
      value: String(lunches), title: lunches === 1 ? "lunch together" : "lunches together",
      detail: hosted ? `You hosted ${hosted} ${hosted === 1 ? "table" : "tables"}.` : "You found a seat at someone else’s table.",
      backgroundColor: "#194b3d", color: "#fff8de",
    },
    {
      value: String(people), title: people === 1 ? "lunch mate" : "lunch mates",
      detail: newPeople ? `You met ${newPeople} ${newPeople === 1 ? "new person" : "new people"} this semester.` : "Every face was a familiar one.",
      backgroundColor: "#f8dc91", color: "#313818",
    },
    {
      value: topic ?? String(topics.size), title: topic ? "your top topic" : "different topics",
      detail: topic
        ? `This topic came up ${first[1] === 1 ? "once" : first[1] + " times"}.`
        : "A tie for first place. You mixed it up!",
      backgroundColor: "#ffd6c4", color: "#562b20",
    },
  ] : [];
  return { semester, lunches, hosted, people, newPeople, topic, slides };
}

type Mate = { member: Member; friend: boolean; lunches: number; latest: string };

export function recap({ user, lobbies, friends }: Demo, now = new Date(campusNow())) {
  const today = campusDate.format(now);
  const completed = lobbies.filter(lunch =>
    user && lunch.members.some(m => m.id === user.id) &&
    lunch.members.some(m => m.id !== user.id) && lunchEnd(lunch) <= now.getTime()
  ).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const { semester, start } = semesterFor(today);
  const topics = new Map<Category, number>();
  const people = new Set<string>();
  let lunches = 0;
  let hosted = 0;
  let newPeople = 0;
  const seen = new Map<string, Mate>();
  const firstMeetings = new Set<number>();
  for (const { members, date, host, category } of completed) {
    if (date >= start) {
      lunches++;
      if (host.id === user?.id) hosted++;
      topics.set(category, (topics.get(category) ?? 0) + 1);
    }
    for (const member of members) {
      if (member.id === user?.id) continue;
      if (date >= start) people.add(member.id);
      const prior = seen.get(member.id);
      seen.set(member.id, { member, friend: friends.includes(member.id), lunches: (prior?.lunches ?? 0) + 1, latest: date });
      if (prior) continue;
      if (date >= start) newPeople++;
      firstMeetings.add(week(date));
    }
  }
  return {
    mates: [...seen.values()].sort((a, b) => Number(b.friend) - Number(a.friend) || b.lunches - a.lunches),
    streak: lunchStreak(firstMeetings, today),
    wrapped: wrappedStory(semester, lunches, hosted, people.size, newPeople, topics),
  };
}

// A small circle keeps every tap target reachable on a phone. Each spoke
// represents lunches with you, never an inferred friendship between two guests.
export function friendshipGraph(mates: Mate[], selectedId: string | null) {
  if (!mates.length) return null;
  const count = 6;
  const index = Math.max(0, mates.findIndex(m => m.member.id === selectedId));
  const selected = mates[index];
  const start = index - index % count;
  const group = mates.slice(start, start + count);
  const nodes = group.map((mate, i) => {
    const angle = 2 * Math.PI * i / group.length - Math.PI / 2;
    const label = mate.member.name + (mate.friend ? " · Friend" : "");
    const initials = mate.member.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
    return {
      ...mate, angle, label, initials,
      x: Math.round(76 * Math.cos(angle)), y: Math.round(76 * Math.sin(angle)),
      active: mate === selected,
    };
  });
  const date = new Date(selected.latest + "T12:00Z").toLocaleDateString("en-GB", {
    timeZone: "Europe/Berlin", day: "numeric", month: "short", year: "numeric",
  });
  const summary = `${selected.lunches} shared ${selected.lunches === 1 ? "lunch" : "lunches"} · Last on ${date}`;
  return {
    selected, nodes, summary, title: nodes[index - start].label,
    previous: mates[start - count]?.member.id ?? null,
    next: mates[start + count]?.member.id ?? null,
    range: `${start + 1}–${start + group.length} of ${mates.length}`,
  };
}
