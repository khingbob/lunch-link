import { Fragment, useState } from "react";
import { ArrowUp, ChevronDown, ExternalLink, MapPin, Map as MapIcon } from "lucide-react";
import { TABLE_NUMBERS, TABLE_ZONES, tablePlace, tableZone, type Lobby } from "./model";
import "./table-map.css";

const buildingUrl = "https://nav.tum.de/building/5304";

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
