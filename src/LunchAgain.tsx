import { Check, LockKeyhole } from "lucide-react";
import { reunionRows, type LunchAgainProps } from "../packages/lunch-core/src/reunion";
import { friendlyDate } from "./model";
import "./invitations.css";

export function LunchAgain(props: LunchAgainProps) {
  const choices = reunionRows(props);
  return (
    <section className="friend-invites">
      <h3><LockKeyhole size={16} aria-hidden /> Private choices</h3>
      {choices.length ? (
        <>
          <p>Pick anyone you’d like to meet again. Your choice stays private unless you both pick each other.</p>
          <ul className="friend-rows">
            {choices.map(({ member, date, selected, matched, toggle }) => (
              <li key={member.id}>
                {member.avatar ? <img src={`/avatar-${member.avatar}.jpg`} alt="" className="avatar small" /> :
                  <b className="avatar avatar-fallback small" aria-hidden>{member.name[0]}</b>}
                <div>
                  <strong>{member.name}</strong>
                  <div aria-live="polite">{matched ? <strong>Mutual match</strong> : friendlyDate(date)}</div>
                </div>
                <button type="button" className={`button ${selected ? "primary" : "secondary"}`}
                  aria-label={`Meet ${member.name} again`} aria-pressed={selected}
                  onClick={toggle}>
                  {selected ? <><Check size={15} aria-hidden /> Selected</> : "Meet again"}
                </button>
              </li>
            ))}
          </ul>
          <p>Shared guests choose for themselves. Fictional students have simulated replies.</p>
        </>
      ) : <p>Choose who to meet again after your first lunch ends.</p>}
    </section>
  );
}
