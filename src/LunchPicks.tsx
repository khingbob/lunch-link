import { meetingNote } from "../packages/lunch-core/src/meetup";
import { useState } from "react";
import {
  ArrowLeft, Bird, Cherry, ChevronRight, Citrus, Clover,
  Fish, Flower2, Moon, Sun,
} from "lucide-react";
import { friendlyDate, lunchMeeting, mensaInfo, signFor, timeEnd, type Lobby } from "./model";

const icons = { Cherry, Clover, Sun, Moon, Fish, Lemon: Citrus, Bird, Flower: Flower2 };

export function TableSign({ lunch, onBack }: { lunch: Lobby; onBack: () => void }) {
  const { name, paper, ink } = signFor(lunch.id);
  const Icon = icons[name];
  const venue = mensaInfo(lunch.location);
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState(false);
  async function shareDirections() {
    const text = meetingNote(lunch);
    if (navigator.share) {
      try { await navigator.share({ text }); return; }
      catch (error) { if ((error as Error).name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Meeting directions copied.");
    } catch {
      setManual(true);
      setNotice("Select and copy the directions below.");
    }
  }
  return (
    <div className="table-sign" style={{ backgroundColor: paper, color: ink }}>
      <p>LunchLink · {venue.name}</p>
      <Icon aria-hidden="true" strokeWidth={1.6} />
      <strong>{lunchMeeting(lunch).name}</strong>
      <p>{venue.floor}{lunch.tableNumber && <> · <span>Table {lunch.tableNumber}</span></>}</p>
      <p>{friendlyDate(lunch.date)} · {lunch.time}–{timeEnd(lunch.time)}</p>
      <p>Hold this up so your group can spot you.</p>
      <button className="button" onClick={shareDirections}>Share meeting directions</button>
      {notice && <p role="status">{notice}</p>}
      {manual && <textarea readOnly aria-label="Meeting directions" rows={6} value={meetingNote(lunch)}
        style={{ width: "100%", fontSize: 16 }} onFocus={event => event.target.select()}/>}
      <button className="button" onClick={onBack}><ArrowLeft size={16} /> Back to lunch</button>
    </div>
  );
}

export function Meetup({ lunch, onSign }: { lunch: Lobby; onSign: () => void }) {
  const { paper, ink, name } = signFor(lunch.id);
  const Icon = icons[name];
  return (
    <button className="meetup-sign" onClick={onSign} aria-label="Show table sign">
      <span style={{ backgroundColor: paper, color: ink }}><Icon size={28} /></span>
      <span><strong>Show table sign</strong>Look for the {name.toLowerCase()} symbol</span>
      <ChevronRight size={18} />
    </button>
  );
}
