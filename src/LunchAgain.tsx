import { Check, LockKeyhole } from "lucide-react";
import { reunionChoices, toggleReunion, type LunchAgainProps } from "../packages/lunch-core/src/reunion";
import { friendlyDate } from "./model";
import "./invitations.css";

export function LunchAgain({ state, onChange }: LunchAgainProps) {
  const choices = reunionChoices(state);
  return (
    <section className="friend-invites">
      <h3><LockKeyhole size={16} aria-hidden /> Private choices</h3>
      {choices.length ? (
        <>
          <p>Pick anyone you’d like to meet again. Your choice stays private unless you both pick each other.</p>
          <ul className="friend-rows">
            {choices.map(({ member, date, selected, matched }) => (
              <li key={member.id}>
                {member.avatar ? <img src={`/avatar-${member.avatar}.jpg`} alt="" className="avatar small" /> :
                  <b className="avatar avatar-fallback small" aria-hidden>{member.name[0]}</b>}
                <div>
                  <strong>{member.name}</strong>
                  <div aria-live="polite">{matched ? <strong>Mutual match</strong> : friendlyDate(date)}</div>
                </div>
                <button type="button" className={`button ${selected ? "primary" : "secondary"}`}
                  aria-label={`Meet ${member.name} again`} aria-pressed={selected}
                  onClick={() => onChange(toggleReunion(state, member.id))}>
                  {selected ? <><Check size={15} aria-hidden /> Selected</> : "Meet again"}
                </button>
              </li>
            ))}
          </ul>
          <p>Demo replies are simulated. Your picks stay in this browser.</p>
        </>
      ) : <p>Choose who to meet again after your first lunch ends.</p>}
    </section>
  );
}
