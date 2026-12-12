import { useState } from "react";
import {
  ArrowRight, ArrowUp, CalendarDays, Check, ChevronDown, Clock3, ExternalLink,
  MapPin, Plus, Trees, UtensilsCrossed,
} from "lucide-react";
import {
  dateKey, DEMO_USER, friendlyDate, hasOverlap, LUNCH_TIMES, occupiedTables,
  TABLE_NUMBERS, tableZone, timeEnd, type Lobby,
} from "./model";
import "./table-map.css";

const buildingUrl = "https://nav.tum.de/building/5304";
const floorPlanUrl = "https://www.tum.de/fileadmin/user_upload_87/ga45hiy/Mensa_GAR_1.OG_blau_75_.JPG";

// Each pair gives a column and row in the dining hall, facing the food counters.
const positions = [
  [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1],
  [1, 2], [1, 3], [5, 2], [6, 2], [5, 3], [6, 3],
  [2, 4], [3, 4], [4, 4], [5, 4],
];

export function tableDirections(number: number) {
  const [col, row] = positions[number - 1];
  if (row === 1) return `Face the food counters from the main stairs. Count ${col} tables from the left.`;
  if (col === 1) return `Follow the courtyard’s left edge to the ${row === 2 ? "first" : "second"} table beside it.`;
  if (row === 4) return `Walk past the courtyard to the far windows. Count ${col - 1} tables from the left.`;
  return `Face the counters. Look right of the main stairs, in the ${row === 2 ? "near" : "far"} row, ${col === 6 ? "beside the windows" : "beside the stairs"}.`;
}

type PlanProps = {
  selected?: number;
  occupied?: Set<number>;
  groups?: Lobby[];
  onSelect?: (number: number) => void;
};

function FloorPlan({ selected, occupied, groups, onSelect }: PlanProps) {
  return (
    <div className="floor-plan" role="group" aria-label="Mensa Garching first floor">
      <div className="floor-counter"><UtensilsCrossed size={14} /> Food counters</div>
      <div className="floor-hall">
        <div className="floor-court"><Trees size={30} strokeWidth={1.6} />Courtyard</div>
        <div className="floor-stairs"><ArrowUp size={18} />Stairs</div>
        <span className="floor-exit left" aria-hidden="true" />
        <span className="floor-exit right" aria-hidden="true" />
        {TABLE_NUMBERS.map((number) => {
          const [gridColumn, gridRow] = positions[number - 1];
          const active = selected === number;
          const taken = occupied?.has(number);
          const booked = groups?.some((lobby) => lobby.tableNumber === number);
          const status = taken ? "In use" : booked ? "Lunch here" : "Free";
          const style = { gridColumn, gridRow };
          const face = <span className="table-top">{number}</span>;
          const className = [
            "floor-table", active && "chosen", booked && "has-lunch", taken && "in-use",
          ].filter(Boolean).join(" ");
          if (!onSelect) {
            return <span key={number} style={style} className={className} aria-hidden="true">{face}</span>;
          }
          return (
            <button
              type="button"
              key={number}
              className={className}
              style={style}
              disabled={taken}
              aria-label={`Table ${number}, ${tableZone(number)}, ${status}`}
              aria-pressed={active}
              onClick={() => onSelect(number)}
            >
              {face}
            </button>
          );
        })}
      </div>
      <div className="floor-windows">Windows</div>
    </div>
  );
}

function Legend({ hosting = false }: { hosting?: boolean }) {
  return (
    <div className="floor-legend">
      <span><i className="selected-key" />Selected</span>
      <span><i className={hosting ? "occupied-key" : "lunch-key"} />{hosting ? "In use" : "Lunch here"}</span>
      <span><i />Free</span>
    </div>
  );
}

export function TablePicker({ selected, occupied, onSelect }: {
  selected?: number;
  occupied: Set<number>;
  onSelect: (number: number) => void;
}) {
  return (
    <section className="table-picker">
      <div className="floor-heading">
        <h3>Choose a table</h3>
        <span>1. OG · Mensa Garching</span>
      </div>
      <FloorPlan selected={selected} occupied={occupied} onSelect={onSelect} />
      <Legend hosting />
      <p className="floor-choice" role="status">
        {selected ? `Table ${selected} · ${tableZone(selected)}` : "Select a free table for your group."}
      </p>
      <p className="floor-note">Demo meeting points only. Seating at the Mensa is first come, first served.</p>
    </section>
  );
}

export function TableLocator({ lunch }: { lunch: Lobby }) {
  return (
    <details className="table-locator">
      <summary>
        <MapPin size={19} />
        <span>
          <strong>Table {lunch.tableNumber}</strong>
          <small>{tableZone(lunch.tableNumber)} · 1. OG</small>
        </span>
        <span className="locator-action">Map <ChevronDown size={16} /></span>
      </summary>
      <FloorPlan selected={lunch.tableNumber} />
      <p>{tableDirections(lunch.tableNumber)}</p>
      <p className="floor-note">Demo table numbers. If the table is occupied, meet by the main stairs with your table sign.</p>
      <a href={buildingUrl} target="_blank" rel="noreferrer">Directions to the Mensa <ExternalLink size={14} /></a>
    </details>
  );
}

export type TableChoice = { date: string; time: string; tableNumber: number };

export function TableExplorer({ lobbies, initialDay, onOpen, onCreate }: {
  lobbies: Lobby[];
  initialDay: string;
  onOpen: (lunch: Lobby) => void;
  onCreate: (choice: TableChoice) => void;
}) {
  const [date, setDate] = useState(initialDay);
  const [time, setTime] = useState("");
  const [selection, setSelection] = useState<number>();
  const groups = lobbies.filter((lunch) =>
    lunch.date === date && (!time || lunch.time === time) &&
    (lunch.visibility === "public" || lunch.members.some(({ id }) => id === DEMO_USER.id)),
  ).sort((a, b) => a.time.localeCompare(b.time));
  const mine = groups.find((lunch) => lunch.members.some(({ id }) => id === DEMO_USER.id));
  const selected = selection ?? mine?.tableNumber ?? groups[0]?.tableNumber ?? 1;
  const here = groups.filter((lunch) => lunch.tableNumber === selected);
  const free = LUNCH_TIMES.filter((start) => (!time || time === start) &&
    !occupiedTables(lobbies, { date, time: start }).has(selected) &&
    !hasOverlap(lobbies, { date, time: start }, [DEMO_USER.id]));
  const start = free.includes("12:00") ? "12:00" : free[0];
  const days = [...new Set([dateKey(), dateKey(1), dateKey(2), initialDay, ...lobbies.filter((lunch) => lunch.date >= dateKey() && (lunch.visibility === "public" || lunch.members.some(({ id }) => id === DEMO_USER.id))).map(({ date }) => date)])].sort();
  return (
    <section className="table-explorer">
      <div>
        <div className="floor-controls">
          <label>
            <CalendarDays size={16} />
            <select aria-label="Map day" value={date} onChange={(event) => {
              setDate(event.target.value);
              setSelection(undefined);
            }}>
              {days.map((day) => <option key={day} value={day}>{friendlyDate(day)}</option>)}
            </select>
          </label>
          <label>
            <Clock3 size={16} />
            <select aria-label="Map start time" value={time} onChange={(event) => {
              setTime(event.target.value);
              setSelection(undefined);
            }}>
              <option value="">All starts</option>
              {LUNCH_TIMES.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </label>
        </div>
        <FloorPlan
          selected={selected}
          groups={groups}
          occupied={time ? occupiedTables(lobbies.filter((lunch) => !groups.includes(lunch)), { date, time }) : undefined}
          onSelect={setSelection}
        />
        <Legend />
      </div>
      <div className="floor-info">
        <div aria-live="polite">
          <span className="floor-zone">{tableZone(selected)}</span>
          <h2>Table {selected}</h2>
          <p>{tableDirections(selected)}</p>
        </div>
        {here.map((lunch) => {
          const going = lunch.members.some(({ id }) => id === DEMO_USER.id);
          const remaining = lunch.capacity - lunch.members.length;
          return (
            <div key={lunch.id} className="floor-session">
              <h3>{lunch.title}</h3>
              <p>{lunch.time}–{timeEnd(lunch.time)} · {going ? "You’re going" : remaining ? `${remaining} open ${remaining === 1 ? "seat" : "seats"}` : "Full"}</p>
              <button className="button primary" onClick={() => onOpen(lunch)}>
                {going ? <Check size={16} /> : <ArrowRight size={16} />} View lunch
              </button>
            </div>
          );
        })}
        {start ? (
          <button
            className={here.length ? "text-button host-here" : "button primary host-here"}
            onClick={() => onCreate({ date, time: start, tableNumber: selected })}
          >
            <Plus size={16} /> Host here at {start}
          </button>
        ) : !here.length && <p>No free slot for this start time. Try another time.</p>}
        <div className="floor-links">
          <a href={buildingUrl} target="_blank" rel="noreferrer">Get directions <ExternalLink size={14} /></a>
          <a href={floorPlanUrl} target="_blank" rel="noreferrer">TUM floor plan <ExternalLink size={14} /></a>
        </div>
        <p className="floor-note">Illustrative tables on the first floor of building 5304, Boltzmannstraße 19. LunchLink does not reserve seats or track real occupancy.</p>
      </div>
    </section>
  );
}
