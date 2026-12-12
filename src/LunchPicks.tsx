import { useRef, useState, type TouchEvent } from "react";
import {
  ArrowLeft, ArrowRight, Bird, Cherry, ChevronLeft, ChevronRight, Citrus, Clover,
  Clock3, Fish, Flower2, MapPin, Moon, RefreshCw, ScanFace, Sun,
} from "lucide-react";
import { friendlyDate, timeEnd, type Category, type Lobby, type recommendLunches } from "./model";

type Match = ReturnType<typeof recommendLunches>[number];

function reason(match: Match) {
  const friends = match.friendsAtTable.map(({ name }) => name);
  const familiar = match.pastLunchMates.map(({ name }) => name);
  if (friends.length) return `Friends at this table · ${friends.join(", ")}`;
  if (match.topicMatch) return `One of your interests · ${match.lobby.category}`;
  if (familiar.length) return `You’ve had lunch with ${familiar.join(" and ")} before`;
  if (match.sharedLanguages.length) return `Shared languages · ${match.sharedLanguages.join(", ")}`;
  return `Hosted by ${match.lobby.host.name} · ${match.lobby.category}`;
}

export function LunchPicks({ plans, matches, alternative, onAdjust, onOpen, onSign, onCreate }: {
  plans: Lobby[];
  matches: Match[];
  alternative?: Lobby;
  onAdjust: (lunch: Lobby) => void;
  onOpen: (lunch: Lobby) => void;
  onSign: (lunch: Lobby) => void;
  onCreate: () => void;
}) {
  const [index, setIndex] = useState(0);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const count = plans.length + matches.length;
  const position = index < count ? index : 0;
  const match = position < plans.length ? undefined : matches[position - plans.length];
  const lunch = plans[position] ?? match?.lobby;
  const seats = lunch && lunch.capacity - lunch.members.length;

  function move(direction: number) {
    if (count > 1) setIndex((position + direction + count) % count);
  }

  function finishGesture(event: TouchEvent<HTMLElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - start.x;
    if (Math.abs(distance) < 48 || Math.abs(distance) <= Math.abs(end.clientY - start.y)) return;
    move(distance < 0 ? 1 : -1);
  }

  return (
    <section
      className="lunch-banner picks"
      aria-label="Lunch picks"
      onTouchStart={({ touches }) => {
        gesture.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchEnd={finishGesture}
      onTouchCancel={() => { gesture.current = null; }}
    >
      <img src="/lunch-friends.jpg" alt="" fetchPriority="high" />
      <div className="pick-content">
        {lunch ? (
          <>
            <div className="pick-intro" aria-live="polite" aria-atomic="true">
              <p className="pick-label">
                {match ? "Picked for you" : "You're going"}
                <span>·</span> {friendlyDate(lunch.date)}
              </p>
              <h2 key={lunch.id}>{lunch.title}</h2>
              <div className="pick-facts">
                <span><Clock3 size={15} />{lunch.time}–{timeEnd(lunch.time)}</span>
                <span><MapPin size={15} />{lunch.location} · Table {lunch.tableNumber}</span>
                {match && <span>{seats} {seats === 1 ? "seat" : "seats"} left</span>}
              </div>
              <p className="pick-reason">{match ? reason(match) : "Find your group on the first floor."}</p>
            </div>
            <div className="pick-actions">
              <button className="button" onClick={() => onOpen(lunch)}>
                View lunch <ArrowRight size={16} />
              </button>
              {!match && (
                <button className="pick-sign" onClick={() => onSign(lunch)}>
                  <ScanFace size={18} /> Show table sign
                </button>
              )}
            </div>
          </>
        ) : alternative ? (
          <>
            <p className="pick-label">Closest opening · {friendlyDate(alternative.date)}</p>
            <h2>{alternative.title}</h2>
            <p className="pick-reason">Outside your current break. Change your time to see this lunch.</p>
            <button className="button" onClick={() => onAdjust(alternative)}>
              Switch to {alternative.time}–{timeEnd(alternative.time)} <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <>
            <h2>Start a table of your own</h2>
            <p className="pick-reason">No recommendations fit your choices. Invite someone to join you.</p>
            <button className="button" onClick={onCreate}>Host a lunch <ArrowRight size={16} /></button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="pick-controls">
          <button aria-label="Previous suggestion" onClick={() => move(-1)}>
            <ChevronLeft size={20} />
          </button>
          <span>{position + 1} / {count}</span>
          <button aria-label="Next suggestion" onClick={() => move(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </section>
  );
}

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
      <div className="starter">
        <strong>Conversation starter</strong>
        <div aria-live="polite"><p key={index}>{prompts[index]}</p></div>
        <button onClick={() => setIndex((index + 1) % prompts.length)}>
          <RefreshCw size={14} /> Next question
        </button>
      </div>
    </div>
  );
}
