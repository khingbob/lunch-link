import type { restoreDemo } from "./demo";
import { DEMO_USER, timeEnd, type Member } from "./lunch";

type Demo = ReturnType<typeof restoreDemo> & { reunion?: { ownerId: string; picks: string[] } };
export type LunchAgainProps = { state: Demo; onChange: (next: Demo) => void };

// Fictional replies to Alex. Only the mutual result leaves this module.
const demoReplies = new Set(["sophie", "amina", "leo"]);

export function reunionChoices({ user, lobbies, reunion }: Demo, now = new Date()) {
  if (!user) return [];
  const picks = new Set(reunion?.ownerId === user.id && Array.isArray(reunion.picks) ? reunion.picks : []);
  const mates = new Map<string, { member: Member; date: string }>();
  const completed = lobbies.filter(lunch =>
    lunch.members.some(member => member.id === user.id) &&
    new Date(lunch.date + "T" + timeEnd(lunch.time) + ":00") <= now
  ).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

  for (const { date, members } of completed) {
    for (const member of members) {
      if (member.id !== user.id && !mates.has(member.id)) mates.set(member.id, { member, date });
    }
  }

  return [...mates.values()].map(({ member, date }) => {
    const selected = picks.has(member.id);
    return { member, date, selected, matched: selected && user.id === DEMO_USER.id && demoReplies.has(member.id) };
  });
}

export function toggleReunion(state: Demo, memberId: string, now = new Date()): Demo {
  const choices = reunionChoices(state, now);
  if (!state.user || !choices.some(({ member }) => member.id === memberId)) return state;
  const picks = choices.filter(({ member, selected }) => member.id === memberId ? !selected : selected)
    .map(({ member }) => member.id);
  return { ...state, reunion: { ownerId: state.user.id, picks } };
}
