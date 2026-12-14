import { useId, useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { dnaRows, lunchDNA, type LunchDNAProps } from "../packages/lunch-core/src/dna";
import "./lunch-dna.css";

export function LunchDNA({ state, lunch }: LunchDNAProps) {
  const panel = useId();
  const [revealed, setRevealed] = useState<string>();
  const dna = lunchDNA(state, lunch);
  if (!dna) return null;
  const { icebreaker } = dna;
  const shown = !icebreaker || icebreaker.round === revealed;

  return (
    <div className="lunch-dna" key={lunch.id}>
      {icebreaker && (
        <button type="button" aria-expanded={shown} aria-controls={panel}
          onClick={() => setRevealed(shown ? undefined : icebreaker.round)}>
          <Sparkles size={18} aria-hidden="true"/>
          {shown ? "Hide icebreaker" : "Reveal icebreaker"}
          <ChevronDown size={16} aria-hidden="true"/>
        </button>
      )}
      <div id={panel} hidden={!shown}>
        {icebreaker && (
          <div className="dna-game" aria-live="polite">
            {shown && <>
              <strong>{icebreaker.headline}</strong>
              <p>{icebreaker.question}</p>
            </>}
            {icebreaker.note && <small>{icebreaker.note}</small>}
          </div>
        )}
        <details key={String(shown)}>
          <summary>Lunch DNA</summary>
          <dl>
            {dnaRows(dna, lunch).map(({ label, value }) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </details>
      </div>
    </div>
  );
}
