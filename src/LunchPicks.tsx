import { meetingNote } from "../packages/lunch-core/src/meetup";
import { useState } from "react";
import {
  ArrowLeft, Bird, Cherry, ChevronRight, Citrus, Clover,
  Fish, Flower2, Moon, RefreshCw, Sun,
} from "lucide-react";
import { friendlyDate, lunchMeeting, mensaInfo, signFor, timeEnd, type Category, type Lobby } from "./model";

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

const questions: Record<Category, string[]> = {
  "Just chatting": [
    "What’s the best thing you’ve discovered since moving here?",
    "What do you always make time for, even in exam season?",
    "If you had a free afternoon in Munich, where would you go?",
  ],
  "Tech & ideas": [
    "What tiny campus annoyance would you build an app for?",
    "What’s the most useful thing you’ve learned outside a lecture?",
    "What would you make if you had a weekend in a workshop?",
  ],
  "Campus life": [
    "What’s your favourite quiet corner on campus?",
    "Which student club would you try with someone from this table?",
    "What do you wish someone had told you on your first day?",
  ],
  Outdoors: [
    "Which walk would you take a friend on for their first day in Munich?",
    "What’s your go-to snack on a hike?",
    "Where’s the best sunset you’ve seen?",
  ],
  "Food & culture": [
    "What’s a dish that instantly reminds you of home?",
    "Where would you take us for a great meal on a student budget?",
    "What’s a food combination you love that surprises people?",
  ],
  Gaming: [
    "Which game would you teach the whole table in five minutes?",
    "What fictional world would you spend a weekend in?",
    "What’s the funniest way you’ve ever lost a game?",
  ],
  "Arts & music": [
    "What song would you put first on our lunch playlist?",
    "Which live show would you love to see again?",
    "What would you try making in a free art class?",
  ],
  Sports: [
    "What sport would you try if everyone there was a beginner?",
    "What’s your favourite way to unwind after lectures?",
    "Which game would you travel to see in person?",
  ],
  "Books & film": [
    "Which film do you wish you could see for the first time again?",
    "Which fictional character would fit right in at this table?",
    "What book would you lend a new friend?",
  ],
};

export function Meetup({ lunch, onSign }: { lunch: Lobby; onSign: () => void }) {
  const [index, setIndex] = useState(0);
  const prompts = questions[lunch.category];
  const { paper, ink, name } = signFor(lunch.id);
  const Icon = icons[name];
  return (
    <div className="meetup">
      <button className="meetup-sign" onClick={onSign} aria-label="Show table sign">
        <span style={{ backgroundColor: paper, color: ink }}><Icon size={28} /></span>
        <span><strong>Show table sign</strong>Look for the {name.toLowerCase()} symbol</span>
        <ChevronRight size={18} />
      </button>
      <details className="starter">
        <summary>Conversation starter</summary>
        <div aria-live="polite"><p key={index}>{prompts[index]}</p></div>
        <button onClick={() => setIndex((index + 1) % prompts.length)}>
          <RefreshCw size={14} /> Next question
        </button>
      </details>
    </div>
  );
}
