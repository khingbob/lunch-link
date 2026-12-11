import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  ArrowRight, Bookmark, CalendarDays, Check, ChevronDown, Compass, MapPin, Plus,
  Ticket, UserRound, UtensilsCrossed, X,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { LunchForm } from "./LunchForm";
import { PreferencesForm } from "./PreferencesForm";
import {
  CATEGORIES, DEMO_INVITE_CODE, DEMO_USER, LUNCH_TIMES, STORAGE_KEY, assertNoOverlap,
  createLobby, dateKey, friendlyDate, joinLobby, leaveLobby, recommendLunches,
  restoreState, timeEnd, updateLobby, type AppState, type Category, type Lobby,
  type NewLobby, type Preferences,
} from "./model";

type View = "discover" | "plans";
type Modal = "profile" | "create" | "edit" | "detail" | "invite" | "leave" | "cancel" | "about" | "feedback" | "report";
type Match = ReturnType<typeof recommendLunches>[number];
const confirmation = { id: "lunchlink-confirmation" };

function readInvite() {
  return new URLSearchParams(window.location.search).get("invite") ?? "";
}

function Brand() {
  return (
    <span className="brand">
      <span className="brand-icon"><UtensilsCrossed size={19} aria-hidden="true" /></span>
      LunchLink
    </span>
  );
}

function meetingTime(lobby: Lobby) {
  return `${friendlyDate(lobby.date)} · ${lobby.time}–${timeEnd(lobby.time)}`;
}

function openSeats(lobby: Lobby) {
  const count = lobby.capacity - lobby.members.length;
  if (!count) return "Full";
  return `${count} ${count === 1 ? "seat" : "seats"} open`;
}

function LunchCard({
  lobby, match, joined, onOpen,
}: {
  lobby: Lobby;
  match?: Match;
  joined: boolean;
  onOpen: () => void;
}) {
  return (
    <li className="lunch-card">
      <div className="lunch-card-top">
        <span className="topic">{lobby.category}</span>
        <span className={joined ? "joined-label" : "seat-label"}>
          {joined ? <><Check size={14} /> Joined</> : openSeats(lobby)}
        </span>
      </div>
      <h2><button className="lunch-title" onClick={onOpen}>{lobby.title}</button></h2>
      <p className="lunch-time">{meetingTime(lobby)}</p>
      {match ? (
        <p className="match-reason">
          {match.topicMatch && "Topic match · "}
          {match.sharedLanguages.join(", ")} in common
        </p>
      ) : (
        <p className="muted">{lobby.languages.join(", ") || "Language not set"}</p>
      )}
    </li>
  );
}

function CalendarButton({ lunch }: { lunch: Lobby }) {
  function download() {
    const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const stamp = (time: string) => `${lunch.date.replaceAll("-", "")}T${time.replace(":", "")}00`;
    const content = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LunchLink//Campus Lunch//EN",
      "BEGIN:VEVENT", `UID:${lunch.id}@lunchlink.local`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
      `DTSTART;TZID=Europe/Berlin:${stamp(lunch.time)}`,
      `DTEND;TZID=Europe/Berlin:${stamp(timeEnd(lunch.time))}`,
      `SUMMARY:${escape(lunch.title)}`,
      "LOCATION:Mensa Garching - main entrance",
      `DESCRIPTION:${escape(lunch.description)}`,
      "END:VEVENT", "END:VCALENDAR", "",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "lunchlink-lunch.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <button className="button secondary" onClick={download}>Add to calendar</button>;
}

const navigation = [
  { id: "discover", label: "Discover", icon: Compass },
  { id: "plans", label: "My lunches", icon: CalendarDays },
] as const;

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    try { return restoreState(window.localStorage.getItem(STORAGE_KEY)); }
    catch { return restoreState(null); }
  });
  const [registering, setRegistering] = useState(false);
  const [view, setView] = useState<View>("discover");
  const [feed, setFeed] = useState<"personal" | "all">("personal");
  const [plans, setPlans] = useState<"joined" | "saved">("joined");
  const [modal, setModal] = useState<Modal | null>(() => readInvite() ? "invite" : null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState(readInvite);
  const [accessCode, setAccessCode] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [day, setDay] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [finishBy, setFinishBy] = useState("");
  const [seatsOnly, setSeatsOnly] = useState(false);
  const [sort, setSort] = useState<"time" | "seats">("time");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const storageWarned = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      if (!storageWarned.current) {
        toast.warning("Browser storage is unavailable. Changes last until you close this page.");
        storageWarned.current = true;
      }
    }
  }, [state]);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === STORAGE_KEY) setState(restoreState(event.newValue));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function navigate(next: View) {
    setView(next);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }

  function show(next: Modal | null) {
    setError("");
    setModal(next);
  }

  function enterDemo(preferences: Preferences) {
    setState((current) => ({ ...current, user: DEMO_USER, preferences }));
    setRegistering(false);
    const code = readInvite();
    setInviteCode(code);
    show(code ? "invite" : null);
    setFeed("personal");
    clearFilters();
    setFiltersOpen(false);
    navigate("discover");
  }

  const user = state.user;
  const preferences = state.preferences;
  const begin = () => preferences ? enterDemo(preferences) : setRegistering(true);

  function pickLunch(lunch: Lobby, code = "") {
    setSelectedId(lunch.id);
    setAccessCode(code);
    show("detail");
  }

  function replaceLunch(updated: Lobby) {
    setState((current) => ({
      ...current,
      lobbies: current.lobbies.map((lobby) => lobby.id === updated.id ? updated : lobby),
    }));
  }

  function join(lunch: Lobby) {
    if (!user) return;
    try {
      assertNoOverlap(state.lobbies, lunch, [user.id]);
      replaceLunch(joinLobby(lunch, user, accessCode));
      setError("");
      toast.success("You joined the lunch.", confirmation);
    } catch (issue) {
      setError((issue as Error).message);
    }
  }

  function submitLunch(input: NewLobby, previous?: Lobby) {
    if (!user) return;
    const updated = previous ? updateLobby(previous, input, user) : createLobby(input, user);
    if (!previous || previous.date !== updated.date || previous.time !== updated.time) {
      assertNoOverlap(state.lobbies, updated, updated.members.map((member) => member.id));
    }
    if (previous) replaceLunch(updated);
    else setState((current) => ({ ...current, lobbies: [...current.lobbies, updated] }));
    pickLunch(updated);
    toast.success(previous ? "Lunch updated." : "Lunch created.", confirmation);
  }

  function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = inviteCode.trim().toUpperCase();
    const lunch = state.lobbies.find((item) => item.inviteCode === code);
    if (!lunch) {
      setError("This invite wasn’t found in this browser.");
      return;
    }
    if (readInvite()) {
      const url = new URL(window.location.href);
      url.searchParams.delete("invite");
      window.history.replaceState(null, "", url);
    }
    pickLunch(lunch, code);
  }

  function toggleSaved(id: string) {
    setState((current) => ({
      ...current,
      saved: current.saved.includes(id)
        ? current.saved.filter((item) => item !== id)
        : [...current.saved, id],
    }));
  }

  async function copyInvite(lunch: Lobby) {
    try {
      const url = new URL("/", window.location.origin);
      url.searchParams.set("invite", lunch.inviteCode);
      await navigator.clipboard.writeText(url.href);
      toast.success("Invite link copied.", confirmation);
    } catch {
      setError("Copy the code from the field above.");
    }
  }

  function clearFilters() {
    setQuery("");
    setDay("");
    setCategory("");
    setFinishBy("");
    setSeatsOnly(false);
    setSort("time");
  }

  if (registering || (user && !preferences)) {
    return (
      <main className="registration-page">
        <Brand />
        <section className="registration-panel" aria-label="Demo registration">
          <PreferencesForm
            existing={preferences}
            onComplete={enterDemo}
            onCancel={() => {
              setRegistering(false);
              if (!preferences) setState((current) => ({ ...current, user: null }));
            }}
          />
          <p className="form-note">Your choices stay in this browser.</p>
        </section>
      </main>
    );
  }

  if (!user || !preferences) {
    return (
      <main className="landing">
        <Brand />
        <section className="landing-hero">
          <div className="landing-copy">
            <h1>Find someone to have lunch with.</h1>
            <p>Join a small lunch group at Mensa Garching, or open a table of your own.</p>
            <button className="button primary landing-cta" onClick={begin}>
              {preferences ? "Open my demo" : "Get started"} <ArrowRight size={17} />
            </button>
            <small>Student project demo. No real account needed.</small>
          </div>
          <img src="/lunch-friends.jpg" alt="Friends sharing a meal around a table" fetchPriority="high" />
        </section>
      </main>
    );
  }

  const selected = state.lobbies.find((lunch) => lunch.id === selectedId);
  const belongsToUser = (lunch: Lobby) => lunch.members.some((member) => member.id === user.id);
  const joined = selected ? belongsToUser(selected) : false;
  const host = selected?.host.id === user.id;
  const phase = view === "plans" ? plans : feed;
  const matches = phase === "personal" ? recommendLunches(state.lobbies, preferences, user.id) : [];
  const matchesById = new Map(matches.map((match) => [match.lobby.id, match]));
  let displayed = phase === "personal" ? matches.map((match) => match.lobby) : state.lobbies.filter((lunch) => {
    if (phase === "joined") return belongsToUser(lunch);
    if (phase === "saved") return state.saved.includes(lunch.id) && (lunch.visibility === "public" || belongsToUser(lunch));
    return lunch.visibility === "public" && lunch.date >= dateKey();
  }).sort((first, second) =>
    `${first.date}${first.time}`.localeCompare(`${second.date}${second.time}`),
  );

  const filtersActive = Boolean(query.trim() || day || category || finishBy || seatsOnly || sort !== "time");
  if (view === "discover") {
    const search = query.trim().toLowerCase();
    displayed = displayed.filter((lunch) =>
      (!day || lunch.date === day) &&
      (!category || lunch.category === category) &&
      (!finishBy || timeEnd(lunch.time) <= finishBy) &&
      (!seatsOnly || lunch.members.length < lunch.capacity) &&
      (!search || `${lunch.title} ${lunch.category} ${lunch.description}`.toLowerCase().includes(search)),
    );
    if (sort === "seats") displayed.sort((first, second) =>
      second.capacity - second.members.length - (first.capacity - first.members.length),
    );
  }

  const hasDetail = selected && (selected.visibility === "public" || joined || accessCode === selected.inviteCode);
  let title = "";
  let description = "";
  let content: ReactNode = null;

  if (modal === "create" || (modal === "edit" && host && selected)) {
    title = modal === "edit" ? "Edit lunch" : "Host a lunch";
    description = "Choose when to meet and what you’d like to talk about.";
    content = (
      <LunchForm
        key={modal}
        lunch={modal === "edit" ? selected : undefined}
        preferredLanguage={preferences.languages[0]}
        onSubmit={(input) => submitLunch(input, modal === "edit" ? selected : undefined)}
      />
    );
  } else if (modal === "detail" && hasDetail) {
    title = selected.title;
    description = meetingTime(selected);
    content = (
      <div className="detail">
        {selected.description && <p>{selected.description}</p>}
        <dl className="detail-facts">
          <div><dt>Meet at</dt><dd>Mensa Garching main entrance</dd></div>
          <div><dt>Topic</dt><dd>{selected.category}</dd></div>
          <div><dt>Conversation</dt><dd>{selected.languages.join(", ") || "Language not set"}</dd></div>
          <div><dt>Seats</dt><dd>{selected.members.length} of {selected.capacity} taken</dd></div>
        </dl>
        <p className="muted">Hosted by {host ? "you" : selected.host.name}{selected.visibility === "private" && " · Invite only"}</p>
        {joined && <p className="notice inline-icon"><Check size={18} /> {host ? "You’re hosting this lunch." : "You’ve joined this lunch."}</p>}
        {joined && (
          <details className="language-picker">
            <summary><span>People and invitation</span><ChevronDown size={16} /></summary>
            <div className="details-body">
              <p>{selected.members.map((member) => member.id === user.id ? "You" : member.name).join(", ")}</p>
              <label className="field">Invite code <input readOnly value={selected.inviteCode} /></label>
              <button className="button secondary" onClick={() => copyInvite(selected)}>Copy invite link</button>
              <small className="muted">Demo invites work within the browser where the lunch exists.</small>
            </div>
          </details>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="button-row">
          {!joined && (
            <button className="button primary" disabled={selected.members.length >= selected.capacity} onClick={() => join(selected)}>
              {selected.members.length >= selected.capacity ? "Table full" : "Join lunch"}
            </button>
          )}
          {host && <button className="button primary" onClick={() => show("edit")}>Edit lunch</button>}
          <button className="button secondary inline-icon" aria-pressed={state.saved.includes(selected.id)} onClick={() => toggleSaved(selected.id)}>
            <Bookmark size={16} /> {state.saved.includes(selected.id) ? "Saved" : "Save lunch"}
          </button>
          {joined && <CalendarButton lunch={selected} />}
        </div>
        <div className="detail-links">
          {joined && (
            <button className="text-button danger-text" onClick={() => show(host ? "cancel" : "leave")}>
              {host ? "Cancel lunch" : "Leave lunch"}
            </button>
          )}
          <button className="text-button" onClick={() => show("report")}>Report a concern</button>
        </div>
      </div>
    );
  } else if (modal === "invite") {
    title = "Enter an invite code";
    description = "Open a lunch someone invited you to.";
    content = (
      <form className="stack-form" onSubmit={redeem}>
        <label className="field">
          Invite code
          <input required value={inviteCode} onChange={(event) => {
            setInviteCode(event.target.value);
            setError("");
          }} placeholder="LL-XXXXXXXX" autoComplete="off" autoCapitalize="characters" maxLength={32} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="muted">Try <button type="button" className="text-button" onClick={() => {
          setInviteCode(DEMO_INVITE_CODE);
          setError("");
        }}>{DEMO_INVITE_CODE}</button> to see a sample invitation.</p>
        <button className="button primary">Find lunch</button>
      </form>
    );
  } else if (modal === "profile") {
    title = "Your profile";
    description = "Demo student account";
    content = (
      <div className="detail">
        <dl className="detail-facts">
          <div><dt>Languages</dt><dd>{preferences.languages.join(", ")}</dd></div>
          <div><dt>Topics</dt><dd>{preferences.topics.join(", ") || "Any topic"}</dd></div>
        </dl>
        <button className="button primary" onClick={() => {
          show(null);
          setRegistering(true);
          window.scrollTo(0, 0);
        }}>Edit preferences</button>
        <div className="detail-links">
          <button className="text-button" onClick={() => show("about")}>About the demo</button>
          <button className="text-button" onClick={() => show("feedback")}>Give feedback</button>
          <button className="text-button" onClick={() => {
            setState((current) => ({ ...current, user: null }));
            show(null);
          }}>Sign out</button>
        </div>
      </div>
    );
  } else if ((modal === "leave" && joined && !host && selected) || (modal === "cancel" && host && selected)) {
    const cancelling = modal === "cancel";
    title = cancelling ? "Cancel this lunch?" : "Leave this lunch?";
    description = cancelling ? "This removes the lunch from the demo." : "Your seat will be available again.";
    content = (
      <div className="detail">
        <p>{selected.title}</p>
        <div className="button-row">
          <button className="button secondary" onClick={() => show("detail")}>Keep the lunch</button>
          <button className="button danger" onClick={() => {
            if (cancelling) setState((current) => ({
              ...current,
              lobbies: current.lobbies.filter((lunch) => lunch.id !== selected.id),
              saved: current.saved.filter((id) => id !== selected.id),
            }));
            else replaceLunch(leaveLobby(selected, user.id));
            show(null);
            toast.success(cancelling ? "Lunch cancelled." : "You left the lunch.", confirmation);
          }}>{cancelling ? "Yes, cancel lunch" : "Yes, leave lunch"}</button>
        </div>
      </div>
    );
  } else if (modal === "about") {
    title = "About LunchLink";
    description = "A student project demo using fictional lunch groups.";
    content = (
      <div className="detail">
        <p>Lunches last 45 minutes. Meet at the Mensa Garching main entrance and find a table together.</p>
        <a className="button secondary" href="https://www.google.com/maps/search/?api=1&query=Mensa+Garching+Boltzmannstrasse+19" target="_blank" rel="noreferrer">Get directions</a>
        <p className="muted">The demo uses local data and does not verify enrolment or reserve tables.</p>
      </div>
    );
  } else if (modal === "feedback" || modal === "report") {
    const report = modal === "report";
    title = report ? "Report a concern" : "Prototype feedback";
    description = "This stays in the browser. Use fictional details only.";
    content = (
      <form className="stack-form" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const message = String(data.get("message")).trim();
        if (!message) return;
        setState((current) => ({
          ...current,
          feedback: [...current.feedback, {
            rating: report ? 0 : Number(data.get("rating")),
            message: report ? `REPORT ${selected?.id ?? ""}: ${message}` : message,
            date: new Date().toISOString(),
          }],
        }));
        show(null);
        toast.success("Saved in this browser.", confirmation);
      }}>
        {!report && (
          <label className="field">Rating
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((rating) => <option key={rating}>{rating}</option>)}
            </select>
          </label>
        )}
        <label className="field">Your message <textarea name="message" rows={4} maxLength={1500} required /></label>
        <button className="button primary" type="submit">{report ? "Save concern" : "Save feedback"}</button>
      </form>
    );
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to lunches</a>
      <header className="app-header">
        <div className="app-header-inner">
          <button className="brand-button" aria-label="LunchLink home" onClick={() => navigate("discover")}><Brand /></button>
          <nav className="app-nav" aria-label="Main navigation">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => navigate(id)}>
                <Icon size={20} aria-hidden="true" /> {label}
              </button>
            ))}
            <button onClick={() => show("profile")}><UserRound size={20} aria-hidden="true" /> Profile</button>
          </nav>
          <button className="button primary host-action" onClick={() => show("create")}><Plus size={18} /> Host a lunch</button>
        </div>
      </header>

      <main className="app-main" id="main" ref={main} tabIndex={-1}>
        <div className="page-intro">
          <p className="location-label"><MapPin size={16} aria-hidden="true" /> Mensa Garching</p>
          <h1>{view === "discover" ? "Find a lunch" : "My lunches"}</h1>
        </div>

        {view === "discover" ? (
          <>
            <div className="discovery-controls">
              <div className="segmented" role="group" aria-label="Discover lunches">
                <button aria-pressed={feed === "personal"} onClick={() => setFeed("personal")}>For you</button>
                <button aria-pressed={feed === "all"} onClick={() => setFeed("all")}>All lunches</button>
              </div>
              <button className="text-button inline-icon" onClick={() => {
                setInviteCode("");
                show("invite");
              }}><Ticket size={17} /> Invite code</button>
            </div>
            <p className="feed-note">
              {feed === "personal"
                ? "Open seats in a language you speak. Topics you like come first."
                : "Browse open and full tables, with or without a match."}
            </p>
            <div className="filter-block">
              <button
                className="text-button inline-icon"
                aria-expanded={filtersOpen}
                aria-controls="lunch-filters"
                onClick={() => setFiltersOpen(!filtersOpen)}
              >
                <ChevronDown size={16} /> {filtersActive ? "Filters applied" : "Filters"}
              </button>
              <div id="lunch-filters" hidden={!filtersOpen} className="filter-grid">
                <label className="field">Search lunches <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
                <label className="field">Lunch date <input type="date" min={dateKey()} value={day} onChange={(event) => setDay(event.target.value)} /></label>
                <label className="field">Topic <select value={category} onChange={(event) => setCategory(event.target.value as Category | "")}>
                  <option value="">All topics</option>
                  {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                </select></label>
                <label className="field">Finish by <select value={finishBy} onChange={(event) => setFinishBy(event.target.value)}>
                  <option value="">Any time</option>
                  {LUNCH_TIMES.map(timeEnd).map((time) => <option key={time}>{time}</option>)}
                </select></label>
                <label className="field">Sort lunches <select value={sort} onChange={(event) => setSort(event.target.value === "seats" ? "seats" : "time")}>
                  <option value="time">{feed === "personal" ? "Topic match, then time" : "Earliest first"}</option>
                  <option value="seats">Most open seats</option>
                </select></label>
                <label className="choice"><input type="checkbox" checked={seatsOnly} onChange={(event) => setSeatsOnly(event.target.checked)} /> Only open seats</label>
                {filtersActive && <button className="text-button" onClick={clearFilters}>Clear filters</button>}
              </div>
            </div>
          </>
        ) : (
          <div className="segmented plans-tabs" role="group" aria-label="My lunches">
            <button aria-pressed={plans === "joined"} onClick={() => setPlans("joined")}>Joined and hosted</button>
            <button aria-pressed={plans === "saved"} onClick={() => setPlans("saved")}>Saved</button>
          </div>
        )}

        {displayed.length ? (
          <ul className="lunch-grid" role="list" aria-label={phase === "personal" ? "Recommended lunches" : "Lunches"}>
            {displayed.map((lunch) => (
              <LunchCard key={lunch.id} lobby={lunch} joined={belongsToUser(lunch)} match={matchesById.get(lunch.id)} onOpen={() => pickLunch(lunch)} />
            ))}
          </ul>
        ) : (
          <section className="empty">
            <h2>{view === "plans" ? "No lunches here yet" : "No lunches match right now"}</h2>
            <p>{view === "plans" ? "Discover a table to join or save." : "Try another day, browse all lunches, or host one."}</p>
            <div className="button-row">
              {view === "discover" && filtersActive && <button className="button secondary" onClick={clearFilters}>Clear filters</button>}
              {phase === "personal" && <button className="button secondary" onClick={() => setFeed("all")}>Browse all lunches</button>}
              {view === "plans" && <button className="button secondary" onClick={() => navigate("discover")}>Discover lunches</button>}
            </div>
          </section>
        )}
      </main>

      <Dialog.Root open={Boolean(modal && content)} onOpenChange={(open) => {
        if (!open) show(null);
      }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="dialog-backdrop" />
          <Dialog.Popup className="dialog">
            <Dialog.Close className="icon-button dialog-close" aria-label="Close dialog"><X size={21} /></Dialog.Close>
            <Dialog.Title className="dialog-title">{title}</Dialog.Title>
            <Dialog.Description className="dialog-description">{description}</Dialog.Description>
            {content}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <Toaster
        position="bottom-center"
        mobileOffset={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
        visibleToasts={1}
        duration={2600}
      />
    </div>
  );
}
