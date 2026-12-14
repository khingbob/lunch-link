import { campusNow } from "./clock";
import type { restoreDemo } from "./demo";
import type { Rooms } from "./useRooms";
import { lunchEnd } from "./chat";
import { DEMO_USER, type Member } from "./lunch";

type Demo = ReturnType<typeof restoreDemo> & { reunion?: { ownerId: string; picks: string[] } };
export type LunchAgainProps = { rooms?: Rooms; state: Demo; onChange: (next: Demo) => void };

// Fictional replies to Alex. Only the mutual result leaves this module.
const demoReplies = new Set(["sophie", "amina", "leo"]);

export function reunionChoices({ user, lobbies, reunion }: Demo, now = new Date(campusNow())) {
  if (!user) return [];
  const picks = new Set(reunion?.ownerId === user.id && Array.isArray(reunion.picks) ? reunion.picks : []);
  const mates = new Map<string, { member: Member; date: string }>();
  const completed = lobbies.filter(lunch =>
    lunch.members.some(member => member.id === user.id) &&
    lunchEnd(lunch) <= now.getTime()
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

export function toggleReunion(state: Demo, memberId: string, now = new Date(campusNow())): Demo {
  const choices = reunionChoices(state, now);
  if (!state.user || !choices.some(({ member }) => member.id === memberId)) return state;
  const picks = choices.filter(({ member, selected }) => member.id === memberId ? !selected : selected)
    .map(({ member }) => member.id);
  return { ...state, reunion: { ownerId: state.user.id, picks } };
}

// A shared guest has a different opaque ID per lunch. Keep these selections off local storage.
export function reunionRows({ state, onChange, rooms }: LunchAgainProps) {
  return reunionChoices(state).map(row => {
    const target = row.member.id;
    const remote = target.startsWith("guest-") && state.lobbies.find(l =>
      l.inviteCode.startsWith("LL-R-") && l.members.some(m => m.id === target));
    if (remote && rooms) {
      const code = remote.inviteCode;
      const result = rooms.replies[code];
      const selected = !!result?.picks?.includes(target);
      return { ...row, selected, matched: !!result?.mutual?.includes(target),
        toggle: () => rooms.run({ op: "again", code, target, selected: !selected }) };
    }
    return { ...row, toggle: () => onChange(toggleReunion(state, target)) };
  });
}
