import { useRef, type ReactNode } from "react";
import { ArrowRight, Check, Clock3, Globe2, MapPin, ScanFace, Search, Sparkles, Undo2, X } from "lucide-react";
import {
  lunchMeeting, mensaInfo, timeEnd, type Lobby, type LunchHours, matchReason, type Match,
} from "./model";
import { cadence } from "./ScheduleControls";
import "./discover.css";

type Props = {
  afterHours: boolean;
  hours: LunchHours;
  pick?: Match;
  booking?: Lobby;
  alternative?: Lobby;
  total: number;
  passed: number;
  blind?: boolean;
  faces: ReactNode;
  onPass: () => void;
  onUndo: () => void;
  onSearch: () => void;
  onOpen: (lunch: Lobby, reveal?: "map" | "people") => void;
  onJoin: (lunch: Lobby) => void;
  onSign: (lunch: Lobby) => void;
  onAdjust: (lunch: Lobby) => void;
  onPreferences: () => void;
};

export function Discover({ afterHours, hours, pick, booking, alternative, total, passed, faces, blind,
  onPass, onUndo, onSearch, onOpen, onJoin, onSign, onAdjust, onPreferences }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const lunch = booking ?? pick?.lobby;
  const seats = lunch && lunch.capacity - lunch.members.length;
  const browsing = !booking && pick;

  return (
    <section className="one-pick" aria-label="Lunch recommendations">
      <div
        className="feature-lunch"
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches, touches }) => {
          const from = start.current;
          start.current = null;
          if (!from || !browsing || touches.length) return;
          const distance = changedTouches[0].clientX - from.x;
          if (Math.abs(distance) < 70 || Math.abs(distance) < Math.abs(changedTouches[0].clientY - from.y) * 1.5) return;
          if (distance < 0) onPass();
          else if (passed) onUndo();
        }}
        onTouchCancel={() => { start.current = null; }}
      >
        <div className="feature-photo">
          <img src="/lunch-friends.jpg" alt="" fetchPriority="high" />
          {lunch && (
            <button type="button" onClick={() => onOpen(lunch, "people")} aria-label={blind ? "See lunch details" : "See who’s going"}>
              {faces}
              <span>{lunch.members.length} going{!booking && ` · ${seats} ${seats === 1 ? "seat" : "seats"} left`}</span>
            </button>
          )}
        </div>
        <div className="feature-body">
          <div className="feature-status">
            {booking ? <><Check size={16}/> You’re going</> : browsing ? (
              <>
                <span className="round-progress" aria-hidden="true">
                  {Array.from({ length: total }, (_, i) => <i className={i <= passed ? "filled" : ""} key={i}/>)}
                </span>
                Pick {passed + 1} of {total}{pick.lobby.newcomers && <span> · Newcomers welcome</span>}
              </>
            ) : afterHours ? "Lunch at the Mensa" : "No match right now"}
          </div>
          <div aria-live="polite" aria-atomic="true">
            {lunch ? (
              <div key={lunch.id} className="feature-intro">
                <h2><button className="pick-details" onClick={() => onOpen(lunch)}>{lunch.title} <ArrowRight size={18}/></button></h2>
                <div className="feature-facts">
                  <span><Clock3 size={16}/>{lunch.time}–{timeEnd(lunch.time)}</span>
                  {lunch.tableNumber === undefined ? (
                    <span><MapPin size={16}/>{lunch.location}</span>
                  ) : (
                    <button onClick={() => onOpen(lunch, "map")}><MapPin size={16}/>Table {lunch.tableNumber}</button>
                  )}
                  {lunch.series && <span>{cadence[lunch.series.frequency]}</span>}
                </div>
                {booking ? (
                  <p className="feature-description booked-meeting"><strong>Meet by the {lunchMeeting(lunch).name.toLowerCase()} · {mensaInfo(lunch.location).floor}</strong><br/>{lunchMeeting(lunch).directions}</p>
                ) : <p className="feature-description">{lunch.description || lunch.category}</p>}
                {browsing && <p className="feature-reason"><Sparkles size={16}/><span>{matchReason(browsing, blind, hours)}</span></p>}
                {booking && <p className="feature-reason"><Globe2 size={16}/>{lunch.languages.join(", ")}</p>}
              </div>
            ) : (
              <>
                <h2>{afterHours ? "That’s it for today" : alternative ? "A little flexibility?" : "Try another break"}</h2>
                <p className="feature-description">{afterHours ? "Today’s lunches have ended. Find a group for tomorrow while you’re here." : alternative
                  ? `“${alternative.title}” has room at ${alternative.time}, outside your break.`
                  : "No open tables fit your preferences for this break. Try another time or browse all lunches."}</p>
              </>
            )}
          </div>
          <div className="feature-actions">
            {lunch ? booking ? (
              <>
                <button className="button secondary" onClick={() => onSign(lunch)}><ScanFace size={18}/> Show table sign</button>
                <button className="button primary" onClick={() => onOpen(lunch)}>View lunch <ArrowRight size={17}/></button>
              </>
            ) : (
              <>
                <button className="button secondary" onClick={onPass}><X size={17}/> Pass</button>
                <button className="button primary" onClick={() => lunch.series ? onOpen(lunch) : onJoin(lunch)}>
                  {lunch.series ? "Choose dates" : "Join lunch"} <ArrowRight size={17}/>
                </button>
              </>
            ) : (
              <>
                {alternative && <button className="button secondary" onClick={() => onAdjust(alternative)}>Try {alternative.time}</button>}
                <button className="button primary" onClick={onSearch}>{afterHours ? "See tomorrow’s lunches" : "Search lunches"}</button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="feature-links">
        {browsing && passed > 0 ? (
          <button onClick={onUndo}><Undo2 size={16}/> Undo pass</button>
        ) : !booking && <button onClick={onPreferences}>Edit preferences</button>}
        {lunch && <button onClick={onSearch}><Search size={16}/>{booking ? "Search lunches" : "Skip to search"}</button>}
      </div>
    </section>
  );
}
