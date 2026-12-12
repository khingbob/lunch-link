import { useState } from "react";
import { CalendarDays, Check, Repeat2 } from "lucide-react";
import { DEMO_USER, LUNCH_TIMES, LUNCH_ENDS, timeEnd, type Lobby } from "./model";
import { weekdays, type WeeklyHours } from "./schedule";
import { type Frequency } from "./series";
import "./schedule.css";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const defaultWindow = { start: "12:00", end: "13:00" };
export const cadence = { once: "One time", daily: "Daily", weekly: "Weekly", fortnightly: "Every two weeks" };

export function HoursEditor({ hours, onSave }: {
  hours: WeeklyHours;
  onSave: (hours: WeeklyHours) => void;
}) {
  const [draft, setDraft] = useState(hours);
  return (
    <form className="hours-editor" onSubmit={(event) => {
      event.preventDefault();
      onSave(draft);
    }}>
      <p>Pick a 45-minute break or a longer window. Unchecked days show all lunches.</p>
      <div className="hours-row hours-key" aria-hidden="true">
        <span>Day</span><span>From</span><span>Finish by</span>
      </div>
      {weekdays.map((day) => {
        const window = draft[day];
        const name = days[day];
        return (
          <div className="hours-row" key={day}>
            <label>
              <input aria-label={name} type="checkbox" checked={!!window} onChange={() => {
                const next = { ...draft };
                if (window) delete next[day];
                else next[day] = defaultWindow;
                setDraft(next);
              }} />
              {name.slice(0, 3)}
            </label>
            {window ? (
              <>
                <select aria-label={name + " from"} value={window.start} onChange={(e) => {
                  const start = e.target.value;
                  const end = window.end < timeEnd(start) ? timeEnd(start) : window.end;
                  setDraft({ ...draft, [day]: { start, end } });
                }}>
                  {LUNCH_TIMES.map(time => <option key={time}>{time}</option>)}
                </select>
                <select aria-label={name + " finish by"} value={window.end} onChange={(e) =>
                  setDraft({ ...draft, [day]: { ...window, end: e.target.value } })}>
                  {LUNCH_ENDS.filter(end => end >= timeEnd(window.start)).map(time => <option key={time}>{time}</option>)}
                </select>
              </>
            ) : <span className="hours-any">Any time</span>}
          </div>
        );
      })}
      <div className="hours-shortcuts">
        <button type="button" className="text-button" onClick={() => {
          const first = weekdays.find(day => draft[day]);
          const window = first === undefined ? defaultWindow : draft[first];
          setDraft({ ...draft, 1: window, 2: window, 3: window, 4: window, 5: window });
        }}>{Object.keys(draft).length ? "Copy first break to Mon–Fri" : "Set Mon–Fri to 12:00–13:00"}</button>
        <button type="button" className="text-button" onClick={() => setDraft({})}>Clear all</button>
      </div>
      <button className="button primary full-width"><Check size={16}/> Save weekly hours</button>
    </form>
  );
}

function shortDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function FrequencyPicker({ value, onChange, dates }: {
  value: Frequency;
  onChange: (value: Frequency) => void;
  dates: string[];
}) {
  return (
    <div>
      <label>
        How often?
        <select value={value} onChange={(e) => onChange(e.target.value as Frequency)}>
          {Object.entries(cadence).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {value !== "once" && dates.length > 0 && (
        <div className="series-summary" role="status">
          <Repeat2 size={17} />
          <div>
            <strong>{dates.length} lunches over four weeks</strong>
            <p>{dates.length > 4 ? `Every day from ${shortDate(dates[0])} to ${shortDate(dates[dates.length - 1])}, including weekends` : dates.map(shortDate).join(" · ")}</p>
            <p>Choose a table available on every date.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function SeriesSummary({ lunches }: { lunches: Lobby[] }) {
  const first = lunches[0];
  if (!first?.series) return null;
  const going = lunches.filter(lunch => lunch.members.some(m => m.id === DEMO_USER.id)).length;
  return (
    <details className="series-details">
      <summary>
        <Repeat2 size={17} /> {cadence[first.series.frequency]} · {lunches.length === 1 ? "Last date" : `${lunches.length} dates`}
        {going > 0 && <span>Going to {going}</span>}
        <u>Dates</u>
      </summary>
      <ul>
        {lunches.map(lunch => (
          <li key={lunch.id}>
            <CalendarDays size={14}/>{shortDate(lunch.date)} · {lunch.time} · Table {lunch.tableNumber}
            {lunch.members.some(m => m.id === DEMO_USER.id) ? <Check aria-label="Going" size={16}/> :
              lunch.members.length === lunch.capacity ? "Full" : null}
          </li>
        ))}
      </ul>
    </details>
  );
}
