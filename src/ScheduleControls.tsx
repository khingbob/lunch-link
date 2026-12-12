import { useState } from "react";
import { CalendarDays, Check, Pencil, Repeat2 } from "lucide-react";
import { DEMO_USER, friendlyDate, LUNCH_TIMES, LUNCH_ENDS, timeEnd, type Lobby, type TimeWindow } from "./model";
import { applyHours, groupHours, weekdays, type WeeklyHours } from "./schedule";
import { matchesOn, type Match } from "./discovery";
import { type Frequency } from "./series";
import "./schedule.css";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const defaultWindow = { start: "12:00", end: "13:00" };
export const cadence = { once: "One time", daily: "Daily", weekly: "Weekly", fortnightly: "Every two weeks" };

const workweek = weekdays.slice(0, 5);
const presets = [null, { start: "11:30", end: "12:30" }, defaultWindow, { start: "12:30", end: "13:30" }];

function timeLabel(value: TimeWindow | null) {
  return value ? `${value.start}–${value.end}` : "Any time";
}

function dayLabel(selected: number[]) {
  if (selected.length === 7) return "Every day";
  if (selected.join() === workweek.join()) return "Mon–Fri";
  return selected.map(day => days[day].slice(0, 3)).join(", ");
}

export function HoursEditor({ hours, onSave, date, current, onDay, matches, weeklyFirst = false }: {
  hours: WeeklyHours;
  onSave: (hours: WeeklyHours) => void;
  date: string;
  current: TimeWindow | null;
  matches: Match[];
  onDay: (window: TimeWindow | null) => void;
  weeklyFirst?: boolean;
}) {
  const groups = groupHours(hours);
  const weekday = new Date(date + "T12:00:00").getDay();
  const initial = groups.find(group => group.days.includes(weekday)) ?? groups[0];
  const [weekly, setWeekly] = useState(weeklyFirst);
  const [selected, setSelected] = useState(initial?.days ?? workweek);
  const [weeklyTime, setWeeklyTime] = useState<TimeWindow | null | undefined>(initial?.window);
  const [singleTime, setSingleTime] = useState(
    current?.start === "11:00" && current.end === "14:00" ? null : current,
  );
  const [custom, setCustom] = useState(false);
  const value = weekly ? (weeklyTime === undefined ? singleTime ?? defaultWindow : weeklyTime) : singleTime;
  const setTime = weekly ? setWeeklyTime : setSingleTime;
  const showCustom = custom || !presets.some(preset => timeLabel(preset) === timeLabel(value));
  const range = value ?? defaultWindow;
  const count = matchesOn(matches, date, value).length;
  return (
    <form className="hours-editor" onSubmit={(event) => {
      event.preventDefault();
      if (weekly) onSave(applyHours(hours, selected, value));
      else onDay(value && { ...value, date });
    }}>
      <div className="hours-mode" role="group" aria-label="Repeat">
        {[false, true].map(repeat => (
          <button type="button" key={String(repeat)} aria-pressed={weekly === repeat}
            onClick={() => { setWeekly(repeat); setCustom(false); }}>
            {repeat ? "Weekly" : friendlyDate(date)}
          </button>
        ))}
      </div>
      {weekly && (
        <div>
          <div className="hours-caption">
            <strong>Apply to</strong>
            <button type="button" className="text-button" onClick={() => setSelected(workweek)}>Weekdays</button>
          </div>
          <div className="hours-days" role="group" aria-label="Days of the week">
            {weekdays.map(day => (
              <button type="button" key={day} aria-label={days[day]} aria-pressed={selected.includes(day)}
                onClick={() => setSelected(selected.includes(day) ? selected.filter(d => d !== day) : [...selected, day])}>
                {days[day].slice(0, 2)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="hours-presets" role="group" aria-label="Lunch break">
        {presets.map(preset => (
          <button type="button" key={timeLabel(preset)}
            aria-pressed={!showCustom && timeLabel(value) === timeLabel(preset)}
            onClick={() => { setCustom(false); setTime(preset); }}>
            {timeLabel(preset)}
          </button>
        ))}
        <button type="button" aria-pressed={showCustom} onClick={() => {
          setCustom(true);
          setTime(range);
        }}>Custom time</button>
      </div>
      {showCustom && (
        <div className="hours-custom">
          <label>From
            <select value={range.start} onChange={(event) => {
              const start = event.target.value;
              setTime({ start, end: range.end < timeEnd(start) ? timeEnd(start) : range.end });
            }}>
              {LUNCH_TIMES.map(time => <option key={time}>{time}</option>)}
            </select>
          </label>
          <label>Finish by
            <select value={range.end} onChange={event => setTime({ ...range, end: event.target.value })}>
              {LUNCH_ENDS.filter(end => end >= timeEnd(range.start)).map(time => <option key={time}>{time}</option>)}
            </select>
          </label>
        </div>
      )}
      {!weekly && (
        <p className="hours-preview" role="status">
          {count === 0 ? "No matching lunches in this break." :
            `${count} ${count === 1 ? "lunch fits" : "lunches fit"} your preferences and schedule.`}
        </p>
      )}
      {weekly && groups.length > 0 && (
        <div className="hours-saved">
          <div className="hours-caption">
            <strong>Saved breaks</strong>
            <button type="button" className="text-button" onClick={() => onSave({})}>Clear week</button>
          </div>
          {groups.map(group => (
            <button key={timeLabel(group.window)} type="button" className="hours-group" onClick={() => {
              setSelected(group.days);
              setWeeklyTime(group.window);
              setCustom(false);
            }}>
              <span>{dayLabel(group.days)}</span>
              {timeLabel(group.window)} <Pencil size={14} />
            </button>
          ))}
        </div>
      )}
      <button className="button primary full-width" type="submit" disabled={weekly && !selected.length}>
        <Check size={16}/> {weekly ? "Save weekly hours" : "Show lunches"}
      </button>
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
