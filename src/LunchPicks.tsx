import { useState } from "react";
import {
  ArrowLeft, Bird, Cherry, ChevronRight, Citrus, Clover,
  Fish, Flower2, Moon, RefreshCw, Sun,
} from "lucide-react";
import { friendlyDate, timeEnd, type Category, type Lobby } from "./model";

const signs = [
  { icon: Cherry, name: "Cherry", paper: "#ffccd7", ink: "#781333" },
  { icon: Clover, name: "Clover", paper: "#b9f4b0", ink: "#14452f" },
  { icon: Sun, name: "Sun", paper: "#ffe077", ink: "#582806" },
  { icon: Moon, name: "Moon", paper: "#d8ccff", ink: "#382072" },
  { icon: Fish, name: "Fish", paper: "#abe6ff", ink: "#06386b" },
  { icon: Citrus, name: "Lemon", paper: "#e7f880", ink: "#37460b" },
  { icon: Bird, name: "Bird", paper: "#a7f6df", ink: "#104349" },
  { icon: Flower2, name: "Flower", paper: "#ffc397", ink: "#73260e" },
];

// The same lunch keeps its sign through edits, joins and reloads.
function signFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  const sign = signs[hash % signs.length];
  return sign;
}

export function TableSign({ lunch, onBack }: { lunch: Lobby; onBack: () => void }) {
  const { icon: Icon, paper, ink } = signFor(lunch.id);
  return (
    <div className="table-sign" style={{ backgroundColor: paper, color: ink }}>
      <p>LunchLink · Mensa Garching</p>
      <Icon aria-hidden="true" strokeWidth={1.6} />
      <strong>Table {lunch.tableNumber}</strong>
      <p>{friendlyDate(lunch.date)} · {lunch.time}–{timeEnd(lunch.time)}</p>
      <p>Hold this up so your group can spot you.</p>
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
  const { icon: Icon, paper, ink, name } = signFor(lunch.id);
  return (
    <div className="meetup">
      <button className="meetup-sign" onClick={onSign} aria-label="Show table sign">
        <span style={{ backgroundColor: paper, color: ink }}><Icon size={28} /></span>
        <span><strong>{name} · Table {lunch.tableNumber}</strong>Show table sign</span>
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
