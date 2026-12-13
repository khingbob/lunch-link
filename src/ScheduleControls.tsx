import { useState } from "react";
import { Slider } from "@base-ui/react/slider";
import { CalendarDays, Check, ChevronRight, Pencil, Repeat2 } from "lucide-react";
import {
  DEMO_USER, meetingPoint, type Lobby,
  type TimeWindow, applyHours, groupHours, weekdays, type WeeklyHours, matchesOn, type Match,
  type Frequency, BREAK_MARKS, MIN_BREAK_STEPS, breakSlot, adjustBreakWindow,
} from "./model";
import { Timetable } from "./Timetable";
import { breakSummary, type TimetableOptions } from "../packages/lunch-core/src/timetable";
import "./schedule.css";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const defaultWindow = { start: "12:00", end: "13:00" };
export const cadence = { once: "One time", daily: "Daily", weekly: "Weekly", fortnightly: "Every two weeks" };

const workweek = weekdays.slice(0, 5);
const presets = [null, defaultWindow];
const FULL_DAY_WINDOW = { start: BREAK_MARKS[0], end: BREAK_MARKS[BREAK_MARKS.length - 1] };

function timeLabel(value: TimeWindow | null) {
  return value ? `${value.start}–${value.end}` : "Any time";
}

function dayLabel(selected: number[]) {
  selected = weekdays.filter(day => selected.includes(day));
  if (selected.length === 7) return "Every day";
  if (selected.join() === workweek.join()) return "Mon–Fri";
  return selected.map(day => days[day].slice(0, 3)).join(", ");
}

function normalizeSelectedWindow(value: TimeWindow | null): TimeWindow | null {
  if (!value) return null;
  if (value.start === FULL_DAY_WINDOW.start && value.end === FULL_DAY_WINDOW.end) return null;
  return { start: value.start, end: value.end };
}

export function HoursEditor({ hours, onSave, date, current, onDay, matches, timetable, onSettings, weeklyFirst: weekly = false }: {
  hours: WeeklyHours;
  onSave: (hours: WeeklyHours, appliedDays: number[]) => void;
  date: string;
  current: TimeWindow | null;
  matches: Match[];
  onDay: (window: TimeWindow | null) => void;
  timetable?: TimetableOptions;
  weeklyFirst?: boolean;
  onSettings?: () => void;
}) {
  const groups = groupHours(hours);
  const weekday = new Date(date + "T12:00:00").getDay();
  const initialGroup = groups.find(group => group.days.includes(weekday)) ?? groups[0];
  const imported = timetable?.saved[date];
  const [selected, setSelected] = useState<number[]>(initialGroup?.days ?? [weekday]);
  const [value, setValue] = useState<TimeWindow | null>(() => {
    const normalizedCurrent = normalizeSelectedWindow(current);
    if (weekly) return initialGroup?.window ?? normalizedCurrent ?? defaultWindow;
    return normalizedCurrent;
  });

  const startSlot = value ? Math.max(0, breakSlot(value.start)) : 0;
  const endSlot = value ? Math.max(MIN_BREAK_STEPS, breakSlot(value.end)) : BREAK_MARKS.length - 1;
  const count = weekly ? 0 : matchesOn(matches, date, value).length;

  const manual = (
    <form className="hours-editor" onSubmit={(event) => {
      event.preventDefault();
      if (weekly) onSave(applyHours(hours, selected, value), selected);
      else onDay(value && { ...value, date });
    }}>
      {!weekly && imported && <p className="hours-preview">
        Timetable · {breakSummary(imported)}
      </p>}
      <div className="hours-range">
        <div className="hours-range-header">
          <div>Free from<strong>{BREAK_MARKS[startSlot]}</strong></div>
          <span>{(endSlot - startSlot) * 15} min</span>
          <div>Finish by<strong>{BREAK_MARKS[endSlot]}</strong></div>
        </div>
        <Slider.Root
          className="break-slider"
          min={0}
          max={BREAK_MARKS.length - 1}
          step={1}
          minStepsBetweenValues={MIN_BREAK_STEPS}
          thumbCollisionBehavior="push"
          value={[startSlot, endSlot]}
          onValueChange={(next, details) => {
            const thumb = details.activeThumbIndex === 0 || details.activeThumbIndex === 1
              ? details.activeThumbIndex
              : undefined;
            const adjusted = adjustBreakWindow(
              value ?? FULL_DAY_WINDOW,
              next[0],
              next[1],
              thumb,
            );
            setValue(normalizeSelectedWindow(adjusted));
          }}
        >
          <Slider.Control className="break-slider-control">
            <Slider.Track className="break-slider-track">
              <Slider.Indicator className="break-slider-indicator" />
              <Slider.Thumb
                index={0}
                className="break-slider-thumb"
                getAriaLabel={() => "Free from"}
                getAriaValueText={(_, val) => BREAK_MARKS[val] ?? "11:00"}
              />
              <Slider.Thumb
                index={1}
                className="break-slider-thumb"
                getAriaLabel={() => "Finish by"}
                getAriaValueText={(_, val) => BREAK_MARKS[val] ?? "14:00"}
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <div className="break-slider-ticks" aria-hidden="true">
          <span>11:00</span>
          <span>12:00</span>
          <span>13:00</span>
          <span>14:00</span>
        </div>
      </div>

      <div className="hours-presets" role="group" aria-label="Lunch break">
        {presets.map(preset => (
          <button type="button" key={timeLabel(preset)}
            aria-pressed={timeLabel(value) === timeLabel(preset)}
            onClick={() => setValue(preset)}>
            {timeLabel(preset)}
          </button>
        ))}
      </div>
      {weekly && (
        <div className="hours-repeat-box">
          <div className="hours-caption">
            <strong>Repeat on</strong>
            <div className="hours-shortcuts">
              <button type="button" className="text-button" onClick={() => setSelected([weekday])}>
                {days[weekday].slice(0, 3)}
              </button>
              <button type="button" className="text-button" onClick={() => setSelected(workweek)}>
                Mon–Fri
              </button>
            </div>
          </div>
          <div className="hours-days" role="group" aria-label="Days of the week">
            {weekdays.map(day => (
              <button type="button" key={day} aria-label={days[day]} aria-pressed={selected.includes(day)}
                onClick={() => setSelected(selected.includes(day)
                  ? selected.filter(d => d !== day)
                  : [...selected, day])}>
                {days[day].slice(0, 2)}
              </button>
            ))}
          </div>
        </div>
      )}

      {!weekly && <p className="hours-preview" role="status">
        {count === 0 ? "No matching lunches in this break." :
          `${count} ${count === 1 ? "lunch fits" : "lunches fit"} your preferences and schedule.`}
      </p>}

      {weekly && groups.length > 0 && (
        <div className="hours-saved">
          <div className="hours-caption">
            <strong>Saved breaks</strong>
            <button type="button" className="text-button" onClick={() => onSave({}, weekdays)}>Clear week</button>
          </div>
          {groups.map(group => (
            <button key={`${group.days.join("-")}-${timeLabel(group.window)}`} type="button" className="hours-group" onClick={() => {
              setSelected(group.days);
              setValue(group.window);
            }}>
              <span>{dayLabel(group.days)}</span>
              {timeLabel(group.window)} <Pencil size={14} />
            </button>
          ))}
        </div>
      )}
      <button className="button primary full-width" type="submit" disabled={weekly && !selected.length}>
        <Check size={16}/> {weekly ? selected.length ? `${value ? "Save" : "Clear"} for ${dayLabel(selected)}` : "Select days" : imported ? "Use manual hours for this day" : "Show lunches"}
      </button>
      {!weekly && onSettings && (
        <button type="button" className="hours-settings" aria-label="Schedule settings" onClick={onSettings}>
          <CalendarDays size={18}/><span>Schedule settings<small>Weekly hours and timetable</small></span>
          <ChevronRight size={17}/>
        </button>
      )}
    </form>
  );
  return weekly && timetable ? <Timetable date={date} {...timetable}>{manual}</Timetable> : manual;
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
            <CalendarDays size={14}/>{shortDate(lunch.date)} · {lunch.time} · {meetingPoint(lunch)}
            {lunch.members.some(m => m.id === DEMO_USER.id) ? <Check aria-label="Going" size={16}/> :
              lunch.members.length === lunch.capacity ? "Full" : null}
          </li>
        ))}
      </ul>
    </details>
  );
}
