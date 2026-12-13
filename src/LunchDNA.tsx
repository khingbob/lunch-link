import { useState } from "react";
import { dnaRows, lunchDNA, type LunchDNAProps } from "../packages/lunch-core/src/dna";
import "./lunch-dna.css";

export function LunchDNA({ state, lunch }: LunchDNAProps) {
  const [revealed, setRevealed] = useState<string>();
  const dna = lunchDNA(state, lunch);
  if (!dna) return null;
  const { secret } = dna;
  const shown = revealed === secret?.round;

  return (
    <details key={lunch.id} className="lunch-dna" onToggle={event => {
      if (!event.currentTarget.open) setRevealed(undefined);
    }}>
      <summary>Lunch DNA</summary>
      <dl>
        {dnaRows(dna, lunch).map(({ label, value }) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      {secret && (
        <div className="dna-game">
          <strong>Secret commonality</strong>
          <small>Includes fictional profiles</small>
          <p>What hobby do {secret.names.length} of you share? {secret.clue}</p>
          <div aria-live="polite">
            {shown && <strong>{secret.interest} · {secret.names.join(", ")}</strong>}
          </div>
          <button type="button" aria-expanded={shown} onClick={() => setRevealed(shown ? undefined : secret.round)}>
            {shown ? "Hide answer" : "Reveal answer"}
          </button>
        </div>
      )}
    </details>
  );
}
