import { Fragment, useState } from "react";
import {
  ArrowRight, ArrowUp, CalendarDays, Check, ChevronDown, Clock3, ExternalLink,
  MapPin, Map as MapIcon, Plus,
} from "lucide-react";
import {
  dateKey, DEFAULT_MENSA, DEMO_USER, friendlyDate, hasOverlap, LUNCH_TIMES, occupiedTables,
  TABLE_NUMBERS, TABLE_ZONES, tablePlace, tableZone, timeEnd, type Lobby, type Mensa,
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
      {onSelect && (
        <div className="zone-plan" role="group" aria-label="Dining area">
          {TABLE_ZONES.map(section => {
            const lunches = groups?.filter(lunch => tableZone(lunch.tableNumber) === section.name);
            const free = TABLE_NUMBERS.slice(section.first - 1, section.last).filter(n => !occupied?.has(n));
            return (
              <button type="button" className="zone-block" key={section.name} aria-pressed={section === zone}
                onClick={() => {
                  if (lunches) choose(lunches[0]?.tableNumber ?? free[0] ?? section.first);
                  else setBrowsing(section.first);
                }}>
                {section.name}
                <small>{lunches
                  ? `${lunches.length} ${lunches.length === 1 ? "lunch" : "lunches"}`
                  : `${free.length} free`}</small>
              </button>
            );
          })}
        </div>
      )}
      <div className="map-bearing">
        <span><ArrowUp size={15} /> Food counters</span>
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
      <div className="floor-hall" role="group" aria-label={`${zone.name}, ${zone.cue} dividers`}>
        {TABLE_NUMBERS.slice(zone.first - 1, zone.last).map(number => {
          const { row, seat } = tablePlace(number);
          const active = selected === number;
          const taken = occupied?.has(number);
          const booked = groups?.some((lobby) => lobby.tableNumber === number);
          const status = taken ? "In use" : booked ? "Lunch here" : "Free";
          const face = <span className="table-top">{number}</span>;
          const className = [
            "floor-table", active && "chosen", booked && "has-lunch", taken && "in-use",
          ].filter(Boolean).join(" ");
          return (
            <Fragment key={number}>
              {seat === 1 && <span className="row-label">Row {row}</span>}
              {onSelect ? (
                <button
                  type="button"
                  className={className}
                  disabled={taken}
                  aria-label={`Table ${number}, ${zone.name}, ${status}, row ${row}`}
                  aria-pressed={active}
                  onClick={() => choose(number)}
                >
                  {face}
                </button>
              ) : <span className={className} aria-hidden="true">{face}</span>}
            </Fragment>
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
          <p className="floor-note">Demo tables only. Picking one doesn’t reserve seats.</p>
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
  if (lunch.tableNumber === undefined) return null;
  return (
    <details className="table-locator" open={expanded}>
      <summary>
        <MapIcon size={19} />
        <span>
          <strong>Table {lunch.tableNumber}</strong>
          <small>{tableZone(lunch.tableNumber)} · Row {tablePlace(lunch.tableNumber).row}</small>
        </span>
        <span className="locator-action">Map <ChevronDown size={16} /></span>
      </summary>
      <FloorPlan selected={lunch.tableNumber} />
      <p>{tablePlace(lunch.tableNumber).directions}</p>
      <p className="floor-note">Demo table numbers. Seats aren’t reserved.</p>
      <a href={buildingUrl} target="_blank" rel="noreferrer">Directions to the Mensa <ExternalLink size={14} /></a>
    </details>
  );
}

export type TableChoice = { date: string; time: string; tableNumber: number };

export function TableExplorer({ lobbies, initialDay, activeMensa = DEFAULT_MENSA, onOpen, onCreate, onSwitchMensa }: {
  lobbies: Lobby[];
  initialDay: string;
  activeMensa?: Mensa;
  onOpen: (lunch: Lobby) => void;
  onCreate: (choice: TableChoice) => void;
  onSwitchMensa?: (mensa: Mensa) => void;
}) {
  const [date, setDate] = useState(initialDay);
  const [time, setTime] = useState("");
  const [selection, setSelection] = useState<number>();
  const visible = lobbies.filter((lunch): lunch is MappedLunch =>
    lunch.location === DEFAULT_MENSA &&
    lunch.tableNumber !== undefined && lunch.date >= dateKey() &&
    (lunch.visibility === "public" || lunch.members.some(({ id }) => id === DEMO_USER.id)));
  const groups = visible.filter((lunch) =>
    lunch.date === date && (!time || lunch.time === time),
  ).sort((a, b) => a.time.localeCompare(b.time));
  const mine = groups.find((lunch) => lunch.members.some(({ id }) => id === DEMO_USER.id));
  const blocked = time
    ? occupiedTables(lobbies.filter(lunch => !groups.some(group => group.id === lunch.id)), {
        date,
        time,
        location: DEFAULT_MENSA,
      })
    : new Set<number>();
  const selected = selection ?? mine?.tableNumber ?? groups[0]?.tableNumber ?? TABLE_NUMBERS.find(n => !blocked.has(n)) ?? 1;
  const open = [...new Set(groups.filter(lunch =>
    lunch.members.length < lunch.capacity && !lunch.members.some(m => m.id === DEMO_USER.id) &&
    !hasOverlap(lobbies, lunch, [DEMO_USER.id])
  ).map(lunch => lunch.tableNumber))];
  const nextOpen = open.length ? open[(open.indexOf(selected) + 1) % open.length] : undefined;
  const here = groups.filter((lunch) => lunch.tableNumber === selected);
  const free = LUNCH_TIMES.filter((start) => (!time || time === start) &&
    !occupiedTables(lobbies, { date, time: start, location: DEFAULT_MENSA }).has(selected) &&
    !hasOverlap(lobbies, { date, time: start }, [DEMO_USER.id]));
  const start = free.includes("12:00") ? "12:00" : free[0];
  const days = [...new Set([dateKey(), dateKey(1), dateKey(2), initialDay, date, ...visible.map(lunch => lunch.date)])].sort();
  return (
    <section className="table-explorer">
      {activeMensa !== DEFAULT_MENSA && (
        <div className="form-venue" style={{ gridColumn: "1 / -1", justifyContent: "space-between", flexWrap: "wrap" }}>
          <span>
            Showing Mensa Garching’s demo table map. {activeMensa} uses meeting landmarks instead of table numbers.
          </span>
          {onSwitchMensa && (
            <button type="button" className="text-button" onClick={() => onSwitchMensa(DEFAULT_MENSA)}>
              Switch to Mensa Garching
            </button>
          )}
        </div>
      )}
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
