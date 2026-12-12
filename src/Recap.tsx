import { Flame } from "lucide-react";
import { recap } from "../packages/lunch-core/src/recap";
import type { Demo } from "./model";
import "./recap.css";

export function Recap({ state }: { state: Demo }) {
  const { streak } = recap(state);
  return (
    <section className="recap" aria-label="Lunch history">
      <div className="recap-streak">
        <h3><Flame size={18} aria-hidden /> Lunch streak</h3>
        <strong>{streak.current} {streak.current === 1 ? "week" : "weeks"}</strong>
      </div>
      <div className="recap-weeks" aria-hidden>
        {streak.weeks.map((active, i) => <span key={i} data-active={active} />)}
      </div>
      <div className="recap-streak"><span>Last 6 weeks</span><span>Best · {streak.best}</span></div>
      <p>{streak.message}</p>
    </section>
  );
}
