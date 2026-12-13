import { useState } from "react";
import { CalendarPlus, Repeat2 } from "lucide-react";
import { friendlyDate } from "./model";
import {
  breakSummary, MAX_TIMETABLE_SIZE, parseTimetable, type TimetableBreaks, type TimetableOptions,
} from "../packages/lunch-core/src/timetable";

export function Timetable({ date, saved, onApply, children }: TimetableOptions & {
  date: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="hours-editor" style={{ minWidth: 0, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div className="hours-mode" role="group" aria-label="Schedule source">
        <button type="button" aria-pressed={!open} onClick={() => setOpen(false)}>
          <Repeat2 size={16}/> Weekly hours
        </button>
        <button type="button" aria-pressed={open} onClick={() => setOpen(true)}>
          <CalendarPlus size={16}/> Import timetable
        </button>
      </div>
      {Object.keys(saved).length > 0 && (
        <div className="hours-caption">
          <span>Imported days override weekly hours.</span>
          <button type="button" className="text-button" onClick={() => onApply(null)}>Clear timetable</button>
        </div>
      )}
      {open ? <ImportPreview key={date} date={date} onApply={onApply} /> : children}
    </div>
  );
}

function ImportPreview({ date, onApply }: { date: string; onApply: (breaks: TimetableBreaks) => void }) {
  const [preview, setPreview] = useState<TimetableBreaks>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(file: File) {
    setLoading(true);
    setError("");
    setPreview({});
    try {
      if (file.size > MAX_TIMETABLE_SIZE) throw new Error("Choose a timetable under 2 MB.");
      const breaks = parseTimetable(await file.text(), date);
      setPreview(breaks);
      setSelected(Object.keys(breaks));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read the file.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="hours-repeat-box" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
      <p>Choose your university’s .ics export. We check four weeks from {friendlyDate(date)} in Munich time. Your file stays on this device.</p>
      <input style={{ minWidth: 0, width: "100%" }} type="file" accept=".ics,text/calendar" aria-label="University timetable (.ics)"
        disabled={loading} onChange={event => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          event.target.value = "";
        }} />
      {error && <p role="alert" style={{ color: "#a43e2d" }}>{error}</p>}
      {Object.keys(preview).length > 0 && <>
        <p role="status">Choose which days to update. Only dates with classes are shown.</p>
        <div style={{ maxHeight: 224, overflowY: "auto" }}>
          {Object.entries(preview).map(([day, windows]) => (
            <label key={day} className="hours-group" style={{ cursor: "pointer", minHeight: 44 }}>
              <input type="checkbox" checked={selected.includes(day)} style={{ accentColor: "var(--green)" }}
                onChange={e => setSelected(e.target.checked ? [...selected, day] : selected.filter(d => d !== day))} />
              <span><strong>{friendlyDate(day)}</strong></span>
              <span style={{ marginRight: 0, textAlign: "right" }}>{breakSummary(windows)}</span>
            </label>
          ))}
        </div>
        <button type="button" className="button primary full-width" disabled={!selected.length}
          onClick={() => onApply(Object.fromEntries(selected.map(day => [day, preview[day]])))}>
          {selected.length ? `Apply to ${selected.length} ${selected.length === 1 ? "day" : "days"}` : "Select days"}
        </button>
      </>}
    </div>
  );
}
