import { useRef, type ReactNode } from "react";
import { ArrowRight, CalendarDays, ChevronRight, Compass, Clock3, MapPin, Search, Sparkles, Undo2, X } from "lucide-react";
import {
  friendlyDate, mensaInfo, type Lobby, type LunchHours, matchReason, type Match,
} from "./model";
import { cadence } from "./ScheduleControls";
import "./discover.css";
import "./for-you.css";

type Props = {
  afterHours: boolean;
  weekend: boolean;
  hours: LunchHours;
  next?: Lobby;
  pick?: Match;
  booking?: Lobby;
  alternative?: Lobby;
  total: number;
  passed: number;
  blind?: boolean;
  faces: (lunch: Lobby) => ReactNode;
  onPass: () => void;
  onUndo: () => void;
  onSearch: () => void;
  onMyLunches: () => void;
  onExplore: () => void;
  onOpen: (lunch: Lobby, reveal?: "map" | "people") => void;
  onJoin: (lunch: Lobby) => void;
  onAdjust: (lunch: Lobby) => void;
  onPreferences: () => void;
};

export function Discover({ afterHours, weekend, hours, next, pick, booking, alternative, total, passed, faces, blind,
  onPass, onUndo, onSearch, onMyLunches, onExplore, onOpen, onJoin, onAdjust, onPreferences }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const lunch = !booking ? pick?.lobby : undefined;
  const seats = lunch && lunch.capacity - lunch.members.length;

  return (
    <section className="for-you" aria-label="Home">
      <article className="fy-card fy-next">
        <h2 className="fy-label"><CalendarDays size={15}/> Your next lunch</h2>
        {next ? (
          <button className="fy-next-body" onClick={onMyLunches} aria-label={`Your next lunch: ${next.title}. Open My lunches`}>
            <span className="fy-when">{friendlyDate(next.date)} · {next.time}</span>
            <strong className="fy-title">{next.title}</strong>
            <span className="fy-meta"><MapPin size={14}/>{next.location}</span>
            <span className="fy-footer">
              {faces(next)}
              <span>{next.members.length} going</span>
              <span className="fy-more">My lunches <ChevronRight size={16}/></span>
            </span>
          </button>
        ) : (
          <div className="fy-empty">
            <strong className="fy-title">No lunch planned yet</strong>
            <p>Join a table below or browse what’s on this week.</p>
            <button className="button secondary" onClick={onSearch}>Browse lunches</button>
          </div>
        )}
      </article>

      <article
        className="fy-card fy-pick"
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches, touches }) => {
          const from = start.current;
          start.current = null;
          if (!from || !lunch || touches.length) return;
          const distance = changedTouches[0].clientX - from.x;
          if (Math.abs(distance) < 70 || Math.abs(distance) < Math.abs(changedTouches[0].clientY - from.y) * 1.5) return;
          if (distance < 0) onPass();
          else if (passed) onUndo();
        }}
        onTouchCancel={() => { start.current = null; }}
      >
        <h2 className="fy-label">
          <Sparkles size={15}/> Picked for you
          {lunch && (
            <span className="fy-progress" aria-label={`Pick ${passed + 1} of ${total}`}>
              {Array.from({ length: total }, (_, i) => <i className={i <= passed ? "filled" : ""} key={i}/>)}
            </span>
          )}
        </h2>
        <div aria-live="polite" aria-atomic="true">
          {lunch ? (
            <div key={lunch.id} className="fy-pick-body">
              <button className="fy-title fy-title-link" onClick={() => onOpen(lunch)}>{lunch.title}</button>
              <span className="fy-meta">
                <Clock3 size={14}/>{friendlyDate(lunch.date)} · {lunch.time}
                <MapPin size={14}/>{mensaInfo(lunch.location).shortName}
                {lunch.series && <span>· {cadence[lunch.series.frequency]}</span>}
              </span>
              <p className="fy-description">{lunch.description || lunch.category}</p>
              <p className="fy-reason"><Sparkles size={14}/><span>{matchReason(pick!, blind, hours)}</span></p>
              <span className="fy-footer">
                {faces(lunch)}
                <span>{lunch.members.length} going · {seats} {seats === 1 ? "seat" : "seats"} left</span>
                {lunch.newcomers && <span className="fy-welcome">New faces welcome</span>}
              </span>
            </div>
          ) : (
            <div className="fy-empty">
              <strong className="fy-title">
                {booking ? `You’re set for ${friendlyDate(booking.date).replace("Today", "today").replace("Tomorrow", "tomorrow")}` : weekend ? "The Mensa is closed today" : afterHours ? "That’s it for today"
                  : alternative ? "A little flexibility?" : "No match for this break"}
              </strong>
              <p>
                {booking ? `You’re having lunch at ${booking.time}. See what’s on for the rest of the week.`
                  : weekend ? "Mensas open Monday to Friday. Plan your next lunch while you’re here."
                  : afterHours ? "Today’s lunches have ended. Find a group for the next Mensa day."
                  : alternative ? `“${alternative.title}” has room at ${alternative.time}, outside your break.`
                  : "No open tables fit your preferences right now. Try another time or browse all lunches."}
              </p>
            </div>
          )}
        </div>
        <div className="fy-actions">
          {lunch ? (
            <>
              <button className="button secondary" onClick={onPass}><X size={16}/> Pass</button>
              <button className="button primary" onClick={() => lunch.series ? onOpen(lunch) : onJoin(lunch)}>
                {lunch.series ? "Choose dates" : "Join lunch"} <ArrowRight size={16}/>
              </button>
            </>
          ) : (
            <>
              {alternative && !booking && <button className="button secondary" onClick={() => onAdjust(alternative)}>Try {alternative.time}</button>}
              <button className="button primary" onClick={onSearch}>
                {weekend || afterHours ? "See the next Mensa day" : "Browse lunches"}
              </button>
            </>
          )}
        </div>
      </article>

      <button className="fy-explore" onClick={onExplore}>
        <Compass size={20} aria-hidden="true"/>
        <span><strong>Explore other ways to find lunch</strong>
          <small>I’m hungry now, Lunch Roulette, Autopilot and more</small></span>
        <ChevronRight size={18} aria-hidden="true"/>
      </button>

      <div className="fy-links">
        {lunch && passed > 0 ? (
          <button onClick={onUndo}><Undo2 size={15}/> Undo pass</button>
        ) : <button onClick={onPreferences}>Edit preferences</button>}
        <button onClick={onSearch}><Search size={15}/> All lunches</button>
      </div>
    </section>
  );
}
