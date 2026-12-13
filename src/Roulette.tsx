import { useState } from "react";
import { Shuffle } from "lucide-react";
import { friendlyDate, timeEnd, userMensa } from "./model";
import {
  confirmRoulette, rouletteGroups, rouletteNoMatch, roulettePick, type RouletteProps,
} from "../packages/lunch-core/src/roulette";

export function Roulette({ state, date, hours, onConfirm, onCancel }: RouletteProps) {
  const [draw] = useState(Math.random);
  const [turn, setTurn] = useState(0);
  const [error, setError] = useState("");
  const groups = rouletteGroups(state, date, hours);
  const group = roulettePick(groups, draw, turn);
  const button = { minHeight: 44, fontSize: 14 };

  function book() {
    if (!group) return;
    try {
      onConfirm(confirmRoulette(state, group));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not book this lunch.");
    }
  }

  return (
    <div style={{ display: "grid", gap: 14, fontSize: 14, lineHeight: 1.5 }}>
      {group ? (
        <>
          <div aria-live="polite" aria-atomic="true" style={{ display: "grid", gap: 14 }}>
            <div style={{ padding: 14, background: "var(--mint)", borderRadius: 10, color: "var(--green-dark)" }}>
              <strong style={{ fontSize: 17 }}>{friendlyDate(date)} · {group.time}–{timeEnd(group.time)}</strong>
              <div>{group.location} · {group.language}</div>
            </div>
            {group.students.map(({ member, interests }, index) => (
              <div key={member.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span aria-hidden="true" className="avatar avatar-fallback">{state.blind ? "?" : member.name[0]}</span>
                <div>
                  <strong>{state.blind ? "Student " + (index + 1) : member.name}</strong>
                  <div style={{ color: "#53685a" }}>{interests.join(" · ")}</div>
                </div>
              </div>
            ))}
            {group.shared.length > 0 && <div>Interests in common with you · <strong>{group.shared.join(", ")}</strong></div>}
          </div>
          <p>These two fictional students opted in. Confirm to join them for a private lunch.</p>
          {error && <div role="alert">{error}</div>}
          <button type="button" className="button primary" style={button} onClick={book}>Confirm lunch</button>
          {groups.length > 1 && (
            <button type="button" className="button secondary" style={button} onClick={() => {
              setTurn(current => current + 1);
              setError("");
            }}>
              <Shuffle aria-hidden="true" size={16}/> Reroll
            </button>
          )}
        </>
      ) : (
        <>
          <strong>No group available · {friendlyDate(date)} at {userMensa(state.preferences)}</strong>
          <p>{rouletteNoMatch(state)}</p>
        </>
      )}
      <button type="button" style={{ ...button, color: "var(--green)" }} onClick={onCancel}>Cancel</button>
    </div>
  );
}
