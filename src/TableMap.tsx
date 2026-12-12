import { useState } from "react";
import {
  ArrowRight, CalendarDays, Check, ChevronDown, Clock3, ExternalLink,
  MapPin, Plus, Trees, UtensilsCrossed,
} from "lucide-react";
import {
  dateKey, DEMO_USER, friendlyDate, hasOverlap, LUNCH_TIMES, occupiedTables,
  TABLE_NUMBERS, TABLE_ZONES, tablePlace, tableZone, timeEnd, type Lobby,
} from "./model";
import "./table-map.css";

const buildingUrl = "https://nav.tum.de/building/5304";
const floorPlanUrl = "https://www.tum.de/fileadmin/user_upload_87/ga45hiy/Mensa_GAR_1.OG_blau_75_.JPG";

type MappedLunch = Lobby & { tableNumber: number };

type PlanProps = {
  selected?: number;
  occupied?: Set<number>;
  groups?: MappedLunch[];
  onSelect?: (number: number) => void;
};

function FloorPlan({ selected, occupied, groups, onSelect }: PlanProps) {
  const [browsing, setBrowsing] = useState<number>();
  const zone = tablePlace(browsing ?? selected ?? 1).zone;
  function choose(number: number) {
    setBrowsing(undefined);
    onSelect?.(number);
  }
  return (
    <div className="floor-plan" role="group" aria-label="Mensa Garching first floor">
      <div className="floor-counter"><UtensilsCrossed size={14} /> Food counters</div>
      <div className="zone-plan">
        <div className="floor-court"><Trees size={18} />Courtyard</div>
        <div className="floor-stairs">↑ Stairs</div>
        {TABLE_ZONES.map(section => {
          const active = section === zone;
          const count = groups?.filter(lunch => tableZone(lunch.tableNumber) === section.name).length;
          const content = (
            <>
              <i style={{ background: section.color }} />
              <b>{section.name}</b>
              <small>{section.first}–{section.last}{count ? ` · ${count} ${count === 1 ? "lunch" : "lunches"}` : ""}</small>
            </>
          );
          const className = "zone-block" + (active ? " active" : "");
          return onSelect ? (
            <button type="button" className={className} key={section.name} aria-pressed={active}
              onClick={() => {
                const first = groups?.find(lunch => tableZone(lunch.tableNumber) === section.name)?.tableNumber;
                if (groups) choose(first ?? TABLE_NUMBERS.find(n => n >= section.first && n <= section.last && !occupied?.has(n)) ?? section.first);
                else setBrowsing(section.first);
              }}>
              {content}
            </button>
          ) : <span className={className} key={section.name}>{content}</span>;
        })}
      </div>
      <div className="floor-windows">Far windows</div>
      <div className="section-heading">
        <strong>{zone.name} · {zone.cue} dividers</strong>
        {onSelect && (
          <select aria-label="Jump to table" value="" onChange={event => choose(Number(event.target.value))}>
            <option value="" disabled>Jump to #</option>
            {TABLE_NUMBERS.map(number => (
              <option key={number} value={number} disabled={occupied?.has(number)}>
                Table {number} · {tableZone(number)}{occupied?.has(number) ? " · In use" : ""}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="floor-hall" style={{ borderInlineColor: zone.color }}>
        {TABLE_NUMBERS.slice(zone.first - 1, zone.last).map((number) => {
          const active = selected === number;
          const taken = occupied?.has(number);
          const booked = groups?.some((lobby) => lobby.tableNumber === number);
          const status = taken ? "In use" : booked ? "Lunch here" : "Free";
          const face = <span className="table-top">{number}</span>;
          const className = [
            "floor-table", active && "chosen", booked && "has-lunch", taken && "in-use",
          ].filter(Boolean).join(" ");
          if (!onSelect) {
            return <span key={number} className={className} aria-hidden="true">{face}</span>;
          }
          return (
            <button
              type="button"
              key={number}
              className={className}
              disabled={taken}
              aria-label={`Table ${number}, ${tableZone(number)}, ${status}`}
              aria-pressed={active}
              onClick={() => choose(number)}
            >
              {face}
            </button>
          );
        })}
      </div>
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
  onSelect: (number?: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const conflict = selected !== undefined && occupied.has(selected);
  return (
    <div className="table-picker">
      <div className="optional-table">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <MapPin size={15}/>
          {selected ? `Table ${selected} · Change` : "Add a table (optional)"}
          <ChevronDown size={14}/>
        </button>
        {selected && (
          <button type="button" onClick={() => { onSelect(); setOpen(false); }}>Remove table</button>
        )}
      </div>
      {conflict && <p className="form-error" role="alert">This table is in use. Change or remove it.</p>}
      {open && (
        <>
          <p className="floor-note">Without a table, meet by the main stairs on the first floor. Table numbers are demo meeting points only.</p>
          <FloorPlan selected={conflict ? undefined : selected} occupied={occupied} onSelect={number => {
            onSelect(number);
            setOpen(false);
          }} />
          <Legend hosting />
        </>
      )}
    </div>
  );
}

export function TableLocator({ lunch, expanded }: { lunch: Lobby; expanded?: boolean }) {
  if (lunch.tableNumber === undefined) {
    return <p className="meeting-point"><MapPin size={16}/> Meet by the main stairs on the first floor.</p>;
  }
  return (
    <details className="table-locator" open={expanded}>
      <summary>
        <MapPin size={19} />
        <span>
          <strong>Table {lunch.tableNumber}</strong>
          <small>{tableZone(lunch.tableNumber)} · 1. OG</small>
        </span>
        <span className="locator-action">Map <ChevronDown size={16} /></span>
      </summary>
      <FloorPlan selected={lunch.tableNumber} />
      <p>{tablePlace(lunch.tableNumber).directions}</p>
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
  const visible = lobbies.filter((lunch): lunch is MappedLunch =>
    lunch.tableNumber !== undefined && lunch.date >= dateKey() &&
    (lunch.visibility === "public" || lunch.members.some(({ id }) => id === DEMO_USER.id)));
  const groups = visible.filter((lunch) =>
    lunch.date === date && (!time || lunch.time === time),
  ).sort((a, b) => a.time.localeCompare(b.time));
  const mine = groups.find((lunch) => lunch.members.some(({ id }) => id === DEMO_USER.id));
  const blocked = time ? occupiedTables(lobbies.filter(lunch => !groups.some(group => group.id === lunch.id)), { date, time }) : new Set<number>();
  const selected = selection ?? mine?.tableNumber ?? groups[0]?.tableNumber ?? TABLE_NUMBERS.find(n => !blocked.has(n)) ?? 1;
  const open = [...new Set(groups.filter(lunch =>
    lunch.members.length < lunch.capacity && !lunch.members.some(m => m.id === DEMO_USER.id) &&
    !hasOverlap(lobbies, lunch, [DEMO_USER.id])
  ).map(lunch => lunch.tableNumber))];
  const nextOpen = open.length ? open[(open.indexOf(selected) + 1) % open.length] : undefined;
  const here = groups.filter((lunch) => lunch.tableNumber === selected);
  const free = LUNCH_TIMES.filter((start) => (!time || time === start) &&
    !occupiedTables(lobbies, { date, time: start }).has(selected) &&
    !hasOverlap(lobbies, { date, time: start }, [DEMO_USER.id]));
  const start = free.includes("12:00") ? "12:00" : free[0];
  const days = [...new Set([dateKey(), dateKey(1), dateKey(2), initialDay, date, ...visible.map(lunch => lunch.date)])].sort();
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
          occupied={blocked}
          onSelect={setSelection}
        />
        <div className="map-shortcuts">
          <Legend />
          {nextOpen && nextOpen !== selected && (
            <button type="button" className="text-button" onClick={() => setSelection(nextOpen)}>
              Next open lunch <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
      <div className="floor-info">
        <div aria-live="polite">
          <span className="floor-zone">{tableZone(selected)}</span>
          <h2>Table {selected}</h2>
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
        <p>{tablePlace(selected).directions}</p>
        <div className="floor-links">
          <a href={buildingUrl} target="_blank" rel="noreferrer">Get directions <ExternalLink size={14} /></a>
          <a href={floorPlanUrl} target="_blank" rel="noreferrer">TUM floor plan <ExternalLink size={14} /></a>
        </div>
        <p className="floor-note">Illustrative tables on the first floor of building 5304, Boltzmannstraße 19. LunchLink does not reserve seats or track real occupancy.</p>
      </div>
    </section>
  );
}
