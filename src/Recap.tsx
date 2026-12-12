import { useState } from "react";
import { ChevronDown, ChevronUp, Flame, Sparkles } from "lucide-react";
import { recap } from "../packages/lunch-core/src/recap";
import type { Demo } from "./model";
import "./recap.css";

export function Recap({ state }: { state: Demo }) {
  const { streak, wrapped } = recap(state);
  const [page, setPage] = useState<number | null>(null);
  const slide = page === null ? null : wrapped.slides[page];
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
      <button type="button" className="recap-toggle" aria-expanded={page !== null}
        onClick={() => setPage(page === null ? 0 : null)}>
        <Sparkles size={17} aria-hidden /> Lunch Wrapped
        {page === null ? <ChevronDown size={16} aria-hidden /> : <ChevronUp size={16} aria-hidden />}
      </button>
      {page !== null && (slide ? (
        <div className="recap-story" style={{ backgroundColor: slide.backgroundColor, color: slide.color }}>
          <div className="recap-progress" aria-hidden>
            {wrapped.slides.map((_, i) => <span key={i} data-read={i <= page} />)}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className="recap-semester">{wrapped.semester} · {page + 1}/{wrapped.slides.length}</div>
            <strong>{slide.value}</strong>
            <b>{slide.title}</b>
            <p>{slide.detail}</p>
          </div>
          <div className="recap-nav">
            <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>Back</button>
            <button type="button" onClick={() => setPage(page + 1 === wrapped.slides.length ? null : page + 1)}>
              {page + 1 === wrapped.slides.length ? "Done" : "Next"}
            </button>
          </div>
        </div>
      ) : <p>{wrapped.semester} · Your story starts after your first shared lunch this semester.</p>)}
    </section>
  );
}
