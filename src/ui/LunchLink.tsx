import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import {
  CATEGORIES, DEMO_INVITE_CODE, DEMO_USER, LANGUAGES, LUNCH_ENDS, LUNCH_TIMES,
  STORAGE_KEY, assertNoOverlap, createLobby, dateKey, fitsWindow, friendlyDate,
  getPastLunchMates, initialState, joinLobby, leaveLobby, normalizeLanguages,
  recommendLunches, restoreState, timeEnd, updateLobby, validWindow,
  type AppState, type Category, type Lobby, type NewLobby, type Preferences, type TimeWindow,
} from "../model";

type Page = "welcome" | "setup" | "schedule" | "plans" | "people" | "settings" | "detail" | "host" | "edit" | "invite";
type Match = ReturnType<typeof recommendLunches>[number];
const navigation = [["schedule", "Timetable"], ["plans", "My lunches"], ["people", "People"], ["settings", "Profile"]] as const;
const demoPreferences = { languages: [], topics: [] };
const openSamples = initialState().lobbies.filter((lunch) => lunch.visibility === "public" && lunch.date === dateKey()).slice(0, 3);

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function windowLabel(lunch: Lobby) {
  return `${lunch.time}–${timeEnd(lunch.time)}`;
}

function seats(lunch: Lobby) {
  const count = lunch.capacity - lunch.members.length;
  return count ? `${count} ${count === 1 ? "seat" : "seats"} open` : "Full";
}

function Wordmark() {
  return <span className="wordmark">LunchLink</span>;
}

function TimeTrack({ lunch, familiar = false }: { lunch: Lobby; familiar?: boolean }) {
  const start = LUNCH_TIMES.indexOf(lunch.time);
  return (
    <div className="track" aria-hidden="true">
      <span className={familiar ? "signal familiar" : "signal"} style={{ left: `${start / 12 * 100}%` }} />
    </div>
  );
}

function Timetable({ lunches, matches, mine, label, onSelect }: {
  lunches: Lobby[];
  matches: Map<string, Match>;
  mine: string;
  label: string;
  onSelect: (lunch: Lobby) => void;
}) {
  return (
    <section className="run">
      <div className="run-title"><h2>{label}</h2><span>{lunches.length} {lunches.length === 1 ? "lunch" : "lunches"}</span></div>
      <div className="time-scale" aria-hidden="true"><span>11:00</span><span>12:00</span><span>13:00</span><span>14:00</span></div>
      <ul className="run-list" aria-label={label} role="list">
        {lunches.map((lunch) => {
          const match = matches.get(lunch.id);
          const familiar = match?.pastLunchMates.map((member) => member.name) ?? [];
          const joined = lunch.members.some((member) => member.id === mine);
          return (
            <li className="run-entry" key={lunch.id}>
              <button onClick={() => onSelect(lunch)} className="entry-copy" aria-label={lunch.title}>
                <span className="entry-meta">{lunch.category} <span>·</span> {joined ? "Joined" : seats(lunch)}</span>
                <strong>{lunch.title} <ArrowUpRight size={17} aria-hidden="true" /></strong>
                <span className="entry-meta">{familiar.length ? `You've lunched with ${familiar.join(" and ")}` : `Hosted by ${lunch.host.name}`}</span>
                {match && (match.topicMatch || match.sharedLanguages.length > 0) && (
                  <span className="entry-match">{[
                    match.topicMatch && "Interest match",
                    match.sharedLanguages.length > 0 && `${match.sharedLanguages.join(", ")} in common`,
                  ].filter(Boolean).join(" · ")}</span>
                )}
              </button>
              <div className="entry-time">
                <span>{windowLabel(lunch)}</span>
                <small>{friendlyDate(lunch.date)}</small>
                <TimeTrack lunch={lunch} familiar={familiar.length > 0} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LanguageInput({ values, update }: { values: string[]; update: (values: string[]) => void }) {
  const [query, setQuery] = useState("");
  const input = query.trim().toLowerCase();
  const shortlist = input ? LANGUAGES.filter((name) => name.toLowerCase().includes(input)) : LANGUAGES.slice(0, 6);
  const own = normalizeLanguages([query])[0];
  const options = own && !shortlist.length ? [own] : shortlist;
  const selected = (item: string) => values.some((name) => name.toLowerCase() === item.toLowerCase());
  function select(name: string) {
    update(selected(name) ? values.filter((item) => item.toLowerCase() !== name.toLowerCase()) : normalizeLanguages([...values, name]));
    setQuery("");
  }
  return (
    <div className="language-control">
      <input type="search" aria-label="Search or add a language" placeholder="Search or add a language" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        if (options.length === 1 && !selected(options[0])) select(options[0]);
      }} />
      <div className="choice-line" role="group" aria-label="Language options">
        {options.map((name) => <button key={name} type="button" aria-pressed={selected(name)} onClick={() => select(name)}>
          {selected(name) ? "✓ " : ""}{shortlist.length ? name : `Add ${name}`}
        </button>)}
      </div>
      {values.length > 0 && <div className="choice-line selection" role="group" aria-label="Selected languages">
        {values.map((name) => <button key={name} type="button" aria-label={`Remove ${name}`} onClick={() => select(name)}>{name} ×</button>)}
      </div>}
    </div>
  );
}

function Setup({ initial, lobbies, submit, back }: {
  initial: Preferences;
  lobbies: Lobby[];
  submit: (preferences: Preferences) => void;
  back: () => void;
}) {
  const [languages, setLanguages] = useState(initial.languages);
  const [topics, setTopics] = useState(initial.topics);
  const preview = recommendLunches(lobbies, { languages, topics }, DEMO_USER.id);
  return (
    <>
      <button className="bare back" onClick={back}><ArrowLeft size={17} /> Back</button>
      <h1 className="page-title">Your kind<br />of lunch.</h1>
      <p className="lede">Choose languages and interests in any order. Both are optional.</p>
      <form className="setup" onSubmit={(event) => { event.preventDefault(); submit({ languages, topics }); }}>
        <section>
          <h2>Languages you speak</h2>
          <LanguageInput values={languages} update={setLanguages} />
        </section>
        <section>
          <h2>Interests</h2>
          <div className="choice-line" role="group" aria-label="Interests">
            {CATEGORIES.map((topic) => <button key={topic} type="button" aria-pressed={topics.includes(topic)} onClick={() => setTopics(toggle(topics, topic))}>{topic}</button>)}
          </div>
        </section>
        <div className="setup-end">
          <p aria-live="polite">
            <strong>{preview.length} {preview.length === 1 ? "match" : "matches"}</strong>
            {preview[0] && <span> · First up: {preview[0].lobby.title}</span>}
          </p>
          <button type="submit" className="primary">Show lunches <ArrowDownRight size={18} /></button>
        </div>
      </form>
    </>
  );
}

function LunchEditor({ original, preference, submit }: { original?: Lobby; preference?: string; submit: (value: NewLobby) => void }) {
  const [languages, setLanguages] = useState(original?.languages ?? (preference ? [preference] : []));
  return (
    <form className="editor" onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      submit({
        title: String(fields.get("title")), description: String(fields.get("description")),
        category: fields.get("category") as Category, date: String(fields.get("date")),
        time: String(fields.get("time")), capacity: Number(fields.get("capacity")),
        visibility: fields.get("visibility") === "private" ? "private" : "public", languages,
      });
    }}>
      <label>Lunch name<input name="title" defaultValue={original?.title} minLength={5} maxLength={70} required /></label>
      <label>Description<textarea name="description" rows={2} defaultValue={original?.description} maxLength={500} /></label>
      <div className="fields">
        <label>Topic<select name="category" defaultValue={original?.category}>{CATEGORIES.map((topic) => <option key={topic}>{topic}</option>)}</select></label>
        <label>Seats including the host<select name="capacity" defaultValue={original?.capacity ?? 6}>
          {[2, 3, 4, 5, 6, 7, 8].filter((count) => count >= (original?.members.length ?? 2)).map((count) => <option key={count}>{count}</option>)}
        </select></label>
        <label>Date<input type="date" name="date" min={dateKey()} defaultValue={original?.date ?? dateKey()} required /></label>
        <label>Start time<select name="time" defaultValue={original?.time ?? "12:00"}>
          {LUNCH_TIMES.map((time) => <option key={time} value={time}>{time}–{timeEnd(time)}</option>)}
        </select></label>
      </div>
      <h2>Conversation languages</h2>
      <LanguageInput values={languages} update={setLanguages} />
      <label>Visibility<select name="visibility" defaultValue={original?.visibility ?? "public"}>
        <option value="public">Public table</option><option value="private">Invite only</option>
      </select></label>
      <button className="primary" type="submit">{original ? "Save changes" : "Create lunch"} <ArrowUpRight size={17} /></button>
    </form>
  );
}

export function LunchLink() {
  const [state, setState] = useState<AppState>(() => {
    try { return restoreState(localStorage.getItem(STORAGE_KEY)); }
    catch { return initialState(); }
  });
  const deepLink = new URLSearchParams(location.search).get("invite") ?? "";
  const [page, setPage] = useState<Page>(state.user ? deepLink ? "invite" : "schedule" : "welcome");
  const [selection, setSelection] = useState<{ id: string; code?: string }>();
  const [feed, setFeed] = useState<"matches" | "all">("matches");
  const [plan, setPlan] = useState<"upcoming" | "past" | "saved">("upcoming");
  const [start, setStart] = useState(state.availability?.start ?? "11:00");
  const [end, setEnd] = useState(state.availability?.end ?? "14:00");
  const [code, setCode] = useState(deepLink);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<"leave" | "cancel" | null>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { /* The demo can keep working in memory. */ }
  }, [state]);
  useEffect(() => { main.current?.focus({ preventScroll: true }); }, [page]);

  function go(next: Page) {
    setError("");
    setNotice("");
    setConfirm(null);
    setPage(next);
    window.scrollTo(0, 0);
  }

  function register(preferences: Preferences) {
    setState((current) => ({ ...current, user: DEMO_USER, preferences }));
    go(deepLink ? "invite" : "schedule");
  }

  function open(lunch: Lobby, inviteCode?: string) {
    setSelection({ id: lunch.id, code: inviteCode });
    go("detail");
  }

  function changeLunch(lunch: Lobby) {
    setState((current) => ({
      ...current,
      lobbies: current.lobbies.some((item) => item.id === lunch.id)
        ? current.lobbies.map((item) => item.id === lunch.id ? lunch : item)
        : [...current.lobbies, lunch],
    }));
  }

  const today = dateKey();
  const user = state.user ?? DEMO_USER;
  const preferences = state.preferences ?? demoPreferences;
  const availability = state.availability?.date === today ? state.availability : null;
  const mates = getPastLunchMates(state.lobbies, user.id, today);
  const belongs = (lunch: Lobby) => lunch.members.some((member) => member.id === user.id);
  const selected = state.lobbies.find((lunch) => lunch.id === selection?.id);
  const recommendations = recommendLunches(state.lobbies, preferences, user.id, { today, availability });
  const matches = new Map(recommendations.map((match) => [match.lobby.id, match]));
  const publicLunches = state.lobbies.filter((lunch) =>
    lunch.visibility === "public" && lunch.date >= today && (!availability || fitsWindow(lunch, availability)),
  ).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const results = feed === "matches" ? recommendations.map(({ lobby }) => lobby) : publicLunches;
  const planned = state.lobbies.filter((lunch) => plan === "saved"
    ? state.saved.includes(lunch.id) && (lunch.visibility === "public" || belongs(lunch))
    : belongs(lunch) && (plan === "past" ? lunch.date < today : lunch.date >= today),
  );

  function routeStart() {
    if (state.preferences) register(state.preferences);
    else go("setup");
  }

  function setWindow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const window = { start, end, date: today };
    if (!validWindow(window)) {
      setError("Leave at least 45 minutes for lunch.");
      return;
    }
    setError("");
    setFeed("matches");
    setState((current) => ({ ...current, availability: window }));
  }

  function saveLunch(input: NewLobby) {
    try {
      const previous = page === "edit" ? selected : undefined;
      const updated = previous ? updateLobby(previous, input, user) : createLobby(input, user);
      if (!previous || previous.time !== updated.time || previous.date !== updated.date) {
        assertNoOverlap(state.lobbies, updated, updated.members.map((member) => member.id));
      }
      changeLunch(updated);
      open(updated);
      setNotice(previous ? "Lunch updated." : "Lunch created.");
    } catch (issue) { setError((issue as Error).message); }
  }

  function addOrRemoveFriend(id: string) {
    if (!mates.some((member) => member.id === id)) return;
    setState((current) => ({ ...current, friends: toggle(current.friends, id) }));
  }

  function memberList(ids: string[]) {
    return (
      <ul className="name-list" role="list">
        {mates.filter((member) => ids.includes(member.id)).map((member) => (
          <li key={member.id}>
            <strong>{member.name}</strong>
            <button className="bare" onClick={() => addOrRemoveFriend(member.id)} aria-label={state.friends.includes(member.id) ? `Remove ${member.name} from friends` : `Add ${member.name} as a friend`}>
              {state.friends.includes(member.id) ? "Remove friend" : "Add friend"} <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    );
  }

  let body: ReactNode;
  if (page === "welcome") {
    body = (
      <>
      <section className="welcome" aria-labelledby="welcome-heading">
        <div className="welcome-copy">
          <p className="meta">Garching campus</p>
          <h1 id="welcome-heading">Find a lunch group</h1>
          <p>Meet other students over a 45-minute lunch at Mensa Garching.</p>
          <button className="primary" onClick={routeStart}>{state.preferences ? "Open timetable" : "Find my table"} <ArrowDownRight size={22} /></button>
        </div>
        <div className="welcome-run">
          <h2>Sample lunches</h2>
          <ol>{openSamples.map((lunch) => <li key={lunch.id}><time>{lunch.time}</time><span>{lunch.title}</span><TimeTrack lunch={lunch} /></li>)}</ol>
        </div>
      </section>
      <div className="campus-guide">
        <section>
          <h2>How to join</h2>
          <ol>
            <li>Choose when you’re free. Lunches last 45 minutes.</li>
            <li>Check who’s coming and join a table with open seats.</li>
            <li>Meet your group at the main entrance.</li>
          </ol>
        </section>
        <section>
          <h2>Meeting point</h2>
          <p>Mensa Garching main entrance</p>
          <a href="https://www.tum.de/en/about-tum/locations/garching" target="_blank" rel="noreferrer">Garching campus information <ArrowUpRight size={16} aria-hidden="true" /></a>
        </section>
      </div>
      </>
    );
  } else if (page === "setup") {
    body = <Setup initial={preferences} lobbies={state.lobbies} submit={register} back={() => go(state.user ? "settings" : "welcome")} />;
  } else if (page === "schedule") {
    body = (
      <>
        <div className="intro">
          <p className="meta"><span className="light" /> Mensa Garching</p>
          <h1 className="page-title">Timetable</h1>
          <button className="bare" onClick={() => go("host")}><Plus size={19} /> Host a lunch</button>
        </div>
        <form className="time-finder" onSubmit={setWindow}>
          <div><h2>When are you free today?</h2><p>{availability ? `Matching ${availability.start}–${availability.end} today.` : "Choose enough time for a 45-minute lunch."}</p></div>
          <label>From<select aria-label="From" value={start} onChange={(event) => setStart(event.target.value)}>{LUNCH_TIMES.map((time) => <option key={time}>{time}</option>)}</select></label>
          <label>Until<select aria-label="Until" value={end} onChange={(event) => setEnd(event.target.value)}>{LUNCH_ENDS.map((time) => <option key={time}>{time}</option>)}</select></label>
          <button className="primary" type="submit">Match lunches</button>
          {availability && <button className="bare" type="button" onClick={() => { setError(""); setState((current) => ({ ...current, availability: null })); }}>Clear time</button>}
        </form>
        <div className="switches" role="group" aria-label="Timetable view">
          <button aria-pressed={feed === "matches"} onClick={() => setFeed("matches")}>For you</button>
          <button aria-pressed={feed === "all"} onClick={() => setFeed("all")}>All lunches</button>
          <button className="invite-action" onClick={() => go("invite")}>Use invite code <ArrowUpRight size={16} /></button>
        </div>
        {results.length ? (
          <Timetable lunches={results} matches={feed === "matches" ? matches : new Map()} mine={user.id} label={feed === "matches" ? "Suggested lunches" : "All public lunches"} onSelect={open} />
        ) : <p className="empty" role="status">No lunches match. Try a wider time window or browse all lunches.</p>}
      </>
    );
  } else if (page === "plans") {
    body = (
      <>
        <h1 className="page-title">My lunches</h1>
        <div className="switches" role="group" aria-label="Lunch plans">
          {(["upcoming", "past", "saved"] as const).map((value) => <button key={value} aria-pressed={plan === value} onClick={() => setPlan(value)}>{value}</button>)}
        </div>
        {planned.length ? <Timetable lunches={planned} matches={new Map()} mine={user.id} label="Your lunches" onSelect={open} /> : <p className="empty">No lunches here yet.</p>}
      </>
    );
  } else if (page === "people") {
    const newMates = mates.filter((person) => !state.friends.includes(person.id)).map((person) => person.id);
    body = (
      <>
        <h1 className="page-title">People</h1>
        <section className="people-section"><h2>Friends</h2>{state.friends.length ? memberList(state.friends) : <p>Your friends appear here after you add them.</p>}</section>
        <section className="people-section"><h2>Past lunch-mates</h2>{newMates.length ? memberList(newMates) : <p>People from past lunches appear here.</p>}</section>
      </>
    );
  } else if (page === "settings") {
    body = (
      <>
        <p className="meta">Demo student</p>
        <h1 className="page-title">{user.name}</h1>
        <div className="detail-lines"><p>Languages <strong>{preferences.languages.join(", ") || "Any language"}</strong></p><p>Interests <strong>{preferences.topics.join(", ") || "Any topic"}</strong></p></div>
        <div className="actions"><button className="primary" onClick={() => go("setup")}>Edit preferences</button><button className="bare" onClick={() => {
          setState((current) => ({ ...current, user: null }));
          go("welcome");
        }}>Sign out</button></div>
      </>
    );
  } else if (page === "host" || (page === "edit" && selected?.host.id === user.id)) {
    body = (
      <>
        <button className="bare back" onClick={() => go("schedule")}><ArrowLeft size={17} /> Timetable</button>
        <h1 className="page-title">{page === "edit" ? "Edit lunch" : "Host a lunch"}</h1>
        <LunchEditor key={page} original={page === "edit" ? selected : undefined} preference={preferences.languages[0]} submit={saveLunch} />
      </>
    );
  } else if (page === "invite") {
    body = (
      <>
        <h1 className="page-title">Use an invite</h1>
        <form className="editor" onSubmit={(event) => {
          event.preventDefault();
          const lunch = state.lobbies.find((item) => item.inviteCode === code.trim().toUpperCase());
          if (!lunch) { setError("This invite was not found in this browser."); return; }
          open(lunch, lunch.inviteCode);
        }}>
          <label>Invite code<input value={code} onChange={(event) => setCode(event.target.value)} placeholder="LL-XXXXXXXX" required /></label>
          <button type="button" className="bare" onClick={() => setCode(DEMO_INVITE_CODE)}>Fill sample code</button>
          <button type="submit" className="primary">Find lunch <ArrowUpRight size={17} /></button>
        </form>
      </>
    );
  } else if (page === "detail" && selected && (selected.visibility === "public" || belongs(selected) || selected.inviteCode === selection?.code)) {
    const joined = belongs(selected);
    const host = selected.host.id === user.id;
    const past = selected.date < today;
    body = (
      <>
        <button className="bare back" onClick={() => go(past ? "plans" : "schedule")}><ArrowLeft size={17} /> {past ? "My lunches" : "Timetable"}</button>
        <p className="meta">{friendlyDate(selected.date)} / {windowLabel(selected)}</p>
        <h1 className="page-title">{selected.title}</h1>
        {selected.description && <p className="lede">{selected.description}</p>}
        <div className="detail-lines">
          <p>Meet at <strong>Mensa Garching main entrance</strong></p>
          <p>Hosted by <strong>{host ? "You" : selected.host.name}</strong></p>
          <p>Conversation <strong>{selected.languages.join(", ") || "Unspecified"}</strong></p>
          <p>Capacity <strong>{selected.members.length} of {selected.capacity} seats taken</strong></p>
          {joined && <p>At the table <strong>{selected.members.map((member) => member.id === user.id ? "You" : member.name).join(", ")}</strong></p>}
          {joined && !past && <p>Invite code <strong>{selected.inviteCode}</strong></p>}
        </div>
        {joined && past && memberList(selected.members.map((member) => member.id))}
        {confirm ? (
          <div className="actions">
            <button className="primary" onClick={() => {
              if (confirm === "cancel") setState((current) => ({
                ...current,
                lobbies: current.lobbies.filter((lunch) => lunch.id !== selected.id),
                saved: current.saved.filter((id) => id !== selected.id),
              }));
              else changeLunch(leaveLobby(selected, user.id));
              go("schedule");
              setNotice(confirm === "cancel" ? "Lunch cancelled." : "You left the lunch.");
            }}>{confirm === "cancel" ? "Confirm cancellation" : "Confirm leaving"}</button>
            <button className="bare" onClick={() => setConfirm(null)}>Keep lunch</button>
          </div>
        ) : (
          <div className="actions">
            {!joined && !past && <button className="primary" disabled={selected.members.length >= selected.capacity} onClick={() => {
              try {
                assertNoOverlap(state.lobbies, selected, [user.id]);
                changeLunch(joinLobby(selected, user, selection?.code));
                setNotice("You joined the lunch.");
                setError("");
              } catch (issue) { setError((issue as Error).message); }
            }}>Join lunch <ArrowUpRight size={17} /></button>}
            {!past && joined && <button className="bare" onClick={() => setConfirm(host ? "cancel" : "leave")}>{host ? "Cancel lunch" : "Leave lunch"}</button>}
            {!past && host && <button className="bare" onClick={() => go("edit")}>Edit lunch</button>}
            <button className="bare" aria-pressed={state.saved.includes(selected.id)} onClick={() => setState((current) => ({ ...current, saved: toggle(current.saved, selected.id) }))}>{state.saved.includes(selected.id) ? "Saved" : "Save lunch"}</button>
          </div>
        )}
      </>
    );
  } else {
    body = <p>This lunch is unavailable. <button className="bare" onClick={() => go("schedule")}>Back to timetable</button></p>;
  }

  return (
    <div className="site">
      <header className="topline">
        <div className="topline-inner">
          <button className="mark-button" onClick={() => go(state.user ? "schedule" : "welcome")} aria-label="LunchLink home"><Wordmark /></button>
          {state.user ? <nav aria-label="Main navigation">
            {navigation.map(([target, name]) => <button key={target} aria-current={page === target ? "page" : undefined} onClick={() => go(target)}>{name}</button>)}
          </nav> : <span className="project-label">Student project demo</span>}
        </div>
      </header>
      <main className={page === "welcome" ? "main landing" : "main"} ref={main} tabIndex={-1}>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        {body}
      </main>
    </div>
  );
}
