import { useState } from "react";
import { ChevronDown, ChevronUp, Flame, Network, Sparkles } from "lucide-react";
import { friendshipGraph, recap } from "../packages/lunch-core/src/recap";
import type { Demo } from "./model";
import "./recap.css";

export function Streak({ state }: { state: Demo }) {
  const { streak } = recap(state);
  return (
    <section className="recap">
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

export function Recap({ state }: { state: Demo }) {
  const { wrapped, mates } = recap(state);
  const [graphOpen, setGraphOpen] = useState(false);
  const [page, setPage] = useState<number | null>(null);
  const slide = page === null ? null : wrapped.slides[page];
  return (
    <section className="recap" aria-label="Lunch history">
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
      <button type="button" className="recap-toggle recap-graph-toggle" aria-expanded={graphOpen}
        onClick={() => setGraphOpen(!graphOpen)}>
        <Network size={16} aria-hidden /> Friendship graph
        {graphOpen ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
      </button>
      {graphOpen && <Graph mates={mates} />}
    </section>
  );
}

function Graph({ mates }: Pick<ReturnType<typeof recap>, "mates">) {
  const [id, select] = useState<string | null>(null);
  const graph = friendshipGraph(mates, id);
  if (!graph) return <p>Your lunch mates will appear here after your first shared lunch.</p>;
  const { nodes, previous, next, title, summary, range } = graph;
  return (
    <div className="recap-graph">
      <p>Choose a lunch mate. Stars mark friends.</p>
      <div className="recap-circle">
        <svg viewBox="-104 -104 208 208" aria-hidden>
          {nodes.map(({ member, x, y, active, lunches }) => (
            <line key={member.id} x2={x} y2={y} stroke={active ? "#245c4b" : "#c7d9ca"}
              strokeWidth={Math.min(lunches + 1, 5)} />
          ))}
        </svg>
        <span>You</span>
        {nodes.map(({ member, active, x, y, label, initials, friend }) => (
          <button type="button" key={member.id} aria-label={label} title={label} aria-pressed={active}
            style={{ left: 80 + x, top: 80 + y }} onClick={() => select(member.id)}>
            {initials}{friend && <b aria-hidden>★</b>}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <strong>{title}</strong>
        <p>{summary}</p>
      </div>
      {(previous || next) && <div className="recap-nav">
        <button type="button" disabled={!previous} onClick={() => select(previous)}>Back</button>
        <span>{range}</span>
        <button type="button" disabled={!next} onClick={() => select(next)}>Next</button>
      </div>}
    </div>
  );
}
