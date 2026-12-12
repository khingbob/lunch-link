import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Toaster, toast } from "sonner";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Coffee,
  Compass,
  Copy,
  Globe2,
  GraduationCap,
  Heart,
  Leaf,
  LockKeyhole,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  MessageCircleHeart,
  Minus,
  Mountain,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Soup,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  X,
  Gamepad2,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";
import {
  CATEGORIES,
  DEMO_INVITE_CODE,
  DEMO_USER,
  LUNCH_ENDS,
  LUNCH_TIMES,
  STORAGE_KEY,
  assertNoOverlap,
  assertTableFree,
  dateKey,
  fitsWindow,
  friendlyDate,
  getPastLunchMates,
  hasOverlap,
  leaveLobby,
  nearestOpening,
  occupiedTables,
  recommendLunches,
  restoreDemo,
  suggestedStart,
  timeEnd,
  updateLobby,
  validWindow,
  type Category,
  type Lobby,
  type Member,
  type NewLobby,
  type Preferences,
  type TimeWindow,
} from "./model";
import { LanguageOptions, PreferenceForm } from "./PreferenceForm";
import { LunchPicks, Meetup, TableSign } from "./LunchPicks";
import { TableExplorer, TableLocator, TablePicker, type TableChoice } from "./TableMap";

import { createSeries, joinSeries, seriesDates, seriesFrom, type Frequency } from "./series";
import { cadence, FrequencyPicker, HoursEditor, SeriesSummary } from "./ScheduleControls";
import { hoursFor, type WeeklyHours } from "./schedule";
import { FriendInbox, InviteFriends } from "./FriendInvites";
import { respondInvite, sendInvite, type FriendInvite } from "./invitations";

type Match = ReturnType<typeof recommendLunches>[number];

type View = "discover" | "lunches" | "saved" | "campus";
type Modal =
  | "create"
  | "edit"
  | "detail"
  | "sign"
  | "invite"
  | "pilot"
  | "feedback"
  | "notifications"
  | "profile"
  | "hours"
  | "friends"
  | "cancel"
  | "leave"
  | "report"
  | null;
const categoryIcons: Record<Category, LucideIcon> = {
  "Just chatting": Coffee,
  "Tech & ideas": Lightbulb,
  "Campus life": GraduationCap,
  Outdoors: Mountain,
  "Food & culture": Soup,
  Gaming: Gamepad2,
  "Arts & music": Sparkles,
  Sports: Users,
  "Books & film": Lightbulb,
};
const categoryClasses: Record<Category, string> = {
  "Just chatting": "peach",
  "Tech & ideas": "lilac",
  "Campus life": "blue",
  Outdoors: "mint",
  "Food & culture": "rose",
  Gaming: "yellow",
  "Arts & music": "lilac",
  Sports: "mint",
  "Books & film": "blue",
};

function Avatar({
  member,
  small = false,
}: {
  member: Member;
  small?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return failed || !member.avatar ? (
    <span className={`avatar avatar-fallback ${small ? "small" : ""}`}>
      {member.name.slice(0, 1)}
    </span>
  ) : (
    <img
      className={`avatar ${small ? "small" : ""}`}
      src={`/avatar-${member.avatar}.jpg`}
      alt={member.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function AvatarStack({ members }: { members: Member[] }) {
  return (
    <div className="avatar-stack">
      {members.slice(0, 3).map((member) => (
        <Avatar key={member.id} member={member} small />
      ))}
      {members.length > 3 && (
        <span className="avatar small avatar-more">+{members.length - 3}</span>
      )}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={28} strokeWidth={1.5} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}

function LobbyCard({
  lobby,
  conflict,
  saved,
  user,
  match,
  onSave,
  onOpen,
}: {
  lobby: Lobby;
  conflict: boolean;
  saved: boolean;
  user: Member | null;
  match?: Match;
  onSave: () => void;
  onOpen: () => void;
}) {
  const Icon = categoryIcons[lobby.category];
  const joined = lobby.members.some((member) => member.id === user?.id);
  const full = lobby.members.length >= lobby.capacity;
  const almostFull = lobby.capacity - lobby.members.length <= 2 && !full;
  const past = lobby.date < dateKey();
  const friends = match?.friendsAtTable.map((member) => member.name).join(" and ");
  const familiar = match?.pastLunchMates.map((member) => member.name).join(" and ");
  const matchReason = friends ? `Friends at this table: ${friends}` : familiar ? `Past lunch with ${familiar}` : null;
  return (
    <article
      className={`lobby-card ${lobby.id === "lunch-1" ? "featured" : ""}`}
    >
      <div className="card-top">
        <span className={`topic-label ${categoryClasses[lobby.category]}`}>
          <span className="topic-icon">
            <Icon size={16} />
          </span>
          {lobby.category}
        </span>
        <button
          className={`icon-button bookmark-button ${saved ? "is-saved" : ""}`}
          onClick={onSave}
          title={saved ? "Unsave lunch" : "Save lunch"}
          aria-label={`${saved ? "Unsave" : "Save"} ${lobby.title}`}
          aria-pressed={saved}
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <button className="card-title" onClick={onOpen}>
        {lobby.title}
      </button>
      <p className="card-description">{lobby.description}</p>
      {(lobby.date !== dateKey() || lobby.series) && (
        <span className="card-day">
          <CalendarDays size={12} />
          {friendlyDate(lobby.date)}{lobby.series && ` · ${cadence[lobby.series.frequency]}`}
        </span>
      )}
      <div className="card-meta">
        <span>
          <Clock3 size={14} />
          {lobby.time} - {timeEnd(lobby.time)}
        </span>
        {lobby.languages.length > 0 && <span><Globe2 size={14} /> {lobby.languages.join(", ")}</span>}
      </div>
      <div className="card-location">
        <MapPin size={14} />
        <span>Mensa Garching · Table {lobby.tableNumber}</span>
        {lobby.visibility === "private" && (
          <span className="private-tag">
            <LockKeyhole size={11} /> Invite only
          </span>
        )}
      </div>
      <div className="card-bottom">
        <div className="card-members">
          <AvatarStack members={lobby.members} />
          <span>
            <b>{lobby.members.length}</b>/{lobby.capacity} joined
          </span>
        </div>
        <button
          className={`join-button ${joined ? "joined" : ""}`}
          disabled={(full || conflict) && !joined && !past}
          onClick={onOpen}
        >
          {past ? "Past lunch" : joined ? (
            <>
              <Check size={14} /> Joined
            </>
          ) : full ? (
            "Table full"
          ) : conflict ? (
            "Time conflict"
          ) : (
            <>
              Join lunch <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>
      {!past && (matchReason || almostFull) && (
        <div className="card-availability">
          <span className="tiny-dot" />
          {matchReason ?? (lobby.capacity - lobby.members.length === 1
            ? "One last seat at the table"
            : "A couple of seats with your name on them")}
        </div>
      )}
    </article>
  );
}

function FriendRows({ members, friends, onToggle }: {
  members: Member[];
  friends: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <ul className="friend-rows">
      {members.map((member) => {
        const isFriend = friends.includes(member.id);
        const action = isFriend ? "Remove friend" : "Add friend";
        return (
          <li key={member.id}>
            <Avatar member={member} />
            <span>{member.name}</span>
            <button
              className="button secondary"
              onClick={() => onToggle(member.id)}
              aria-label={isFriend ? `Remove ${member.name} from friends` : `Add ${member.name} as a friend`}
            >
              {action}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function LunchForm({
  lunch,
  lobbies,
  initialDate = dateKey(),
  initialTable,
  initialTopic,
  availability = null,
  weeklyHours = {},
  defaultLanguage,
  onSubmit,
}: {
  lunch?: Lobby;
  lobbies: Lobby[];
  initialDate?: string;
  initialTable?: TableChoice;
  initialTopic?: Category;
  availability?: TimeWindow | null;
  weeklyHours?: WeeklyHours;
  defaultLanguage?: string;
  onSubmit: (input: NewLobby, frequency: Frequency) => void;
}) {
  const [capacity, setCapacity] = useState(lunch?.capacity ?? 6);
  const [visibility, setVisibility] = useState(lunch?.visibility ?? "public");
  const [error, setError] = useState("");
  const [languages, setLanguages] = useState(lunch?.languages ?? [defaultLanguage ?? "English"]);
  const [date, setDate] = useState(lunch?.date ?? initialTable?.date ?? initialDate);
  const [frequency, setFrequency] = useState<Frequency>("once");
  const dates = seriesDates(date, frequency);
  const windowFor = (day: string) => availability?.date === day ? availability : hoursFor(day, weeklyHours);
  const [start, setStart] = useState(lunch?.time ?? initialTable?.time ?? suggestedStart(lobbies, date, windowFor(date)) ?? "");
  const [choice, setChoice] = useState(lunch?.tableNumber ?? initialTable?.tableNumber);
  const occupied = new Set(dates.flatMap(day =>
    [...occupiedTables(lobbies, { date: day, time: start, id: lunch?.id })],
  ));
  const tableNumber = choice && !occupied.has(choice) ? choice : undefined;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      if (!tableNumber) throw new Error("Select a free table on the map.");
      const input: NewLobby = {
        tableNumber,
        title: String(data.get("title")),
        description: String(data.get("description")),
        category: data.get("category") as Category,
        languages,
        date: String(data.get("date")),
        time: String(data.get("time")),
        capacity,
        visibility,
      };
      onSubmit(input, frequency);
    } catch (issue) {
      setError((issue as Error).message);
    }
  }
  return (
    <form className="lobby-form" onSubmit={submit}>
      <label>
        Give your lunch a name{" "}
        <input
          name="title"
          defaultValue={lunch?.title}
          placeholder="Something you'd love to talk about..."
          minLength={5}
          maxLength={70}
          required
          autoFocus
        />
      </label>
      <label>
        A little more about it <span className="optional">Optional</span>
        <textarea
          name="description"
          defaultValue={lunch?.description}
          placeholder="What's on the menu for conversation?"
          maxLength={500}
          rows={3}
        />
      </label>
      <label>
        Topic
        <select name="category" defaultValue={lunch?.category ?? initialTopic}>
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </label>
      <details className="lunch-languages">
        <summary>Conversation languages{languages.length ? ` · ${languages.join(", ")}` : ""}</summary>
        <LanguageOptions selected={languages} onChange={setLanguages} />
      </details>
      <div className="form-grid">
        <label>
          Date
          <input
            type="date"
            name="date"
            min={dateKey()}
            value={date}
            onChange={(event) => {
              const nextDate = event.target.value;
              setDate(nextDate);
              if (!lunch) setStart(suggestedStart(lobbies, nextDate, windowFor(nextDate)) ?? "");
            }}
            required
          />
        </label>
        <label>
          Start time
          <select name="time" value={start} onChange={(event) => setStart(event.target.value)} required>
            {!start && <option value="" disabled>Choose a time</option>}
            {LUNCH_TIMES.map((time) => (
              <option key={time} value={time}>
                {time} - {timeEnd(time)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!start && <p className="muted-note">Your bookings fill this window. Pick another time or date.</p>}
      {!lunch && <FrequencyPicker value={frequency} onChange={(value) => {
        setFrequency(value);
        setError("");
      }} dates={dates} />}
      {lunch?.series && <p className="muted-note">Changes apply to this date only.</p>}
      <TablePicker selected={tableNumber} occupied={occupied} onSelect={(number) => {
        setChoice(number);
        setError("");
      }} />
      <div className="capacity-row">
        <div>
          <label htmlFor="capacity">Seats at your table</label>
          <p>Including you. Small groups, better conversations.</p>
        </div>
        <div className="stepper">
          <button
            type="button"
            aria-label="Fewer seats"
            disabled={capacity <= Math.max(2, lunch?.members.length ?? 0)}
            onClick={() => setCapacity(capacity - 1)}
          >
            <Minus size={16} />
          </button>
          <output id="capacity" aria-live="polite">
            {capacity}
          </output>
          <button
            type="button"
            aria-label="More seats"
            disabled={capacity >= 8}
            onClick={() => setCapacity(capacity + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <fieldset className="visibility-field">
        <legend>Who's invited?</legend>
        <div className="visibility-options">
          <label className={visibility === "public" ? "selected" : ""}>
            <input
              type="radio"
              name="visibility"
              checked={visibility === "public"}
              onChange={() => setVisibility("public")}
            />
            <Globe2 size={19} />
            <span>
              <b>Open table</b>
              <small>Listed in discovery</small>
            </span>
            {visibility === "public" && <Check size={17} />}
          </label>
          <label className={visibility === "private" ? "selected" : ""}>
            <input
              type="radio"
              name="visibility"
              checked={visibility === "private"}
              onChange={() => setVisibility("private")}
            />
            <LockKeyhole size={19} />
            <span>
              <b>Invite only</b>
              <small>Just your invited people</small>
            </span>
            {visibility === "private" && <Check size={17} />}
          </label>
        </div>
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-footer">
        <span>
          <Heart size={14} /> A little courage goes a long way.
        </span>
        <button className="button primary" type="submit">
          {lunch ? <Check size={17} /> : <Plus size={17} />}
          {lunch ? "Save changes" : "Create lunch"}
        </button>
      </div>
    </form>
  );
}

export default function App() {
  const [state, setState] = useState<ReturnType<typeof restoreDemo>>(() => {
    try {
      return restoreDemo(localStorage.getItem(STORAGE_KEY));
    } catch {
      return restoreDemo(null);
    }
  });
  const [view, setView] = useState<View>("discover");
  const [initialTable, setInitialTable] = useState<TableChoice>();
  const [modal, setModal] = useState<Modal>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | "All lunches">(
    "All lunches",
  );
  const [query, setQuery] = useState("");
  const [day, setDay] = useState(dateKey());
  const [choosingDate, setChoosingDate] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [startTime, setStartTime] = useState(state.availability?.start ?? "11:00");
  const [finishBy, setFinishBy] = useState(state.availability?.end ?? "14:00");
  const [windowError, setWindowError] = useState("");
  const [registering, setRegistering] = useState(false);
  const [seatsOnly, setSeatsOnly] = useState(false);
  const [sort, setSort] = useState("recommended");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [rating, setRating] = useState(0);
  const [feedbackError, setFeedbackError] = useState("");
  const [lunchTab, setLunchTab] = useState("all");
  const [reportText, setReportText] = useState("");
  const storageWarning = useRef(false);
  const boardRef = useRef<HTMLElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const today = dateKey();
  const [otherWindow, setOtherWindow] = useState<TimeWindow | null>(null);
  const customWindow = day === today ? state.availability : otherWindow;
  const weeklyWindow = hoursFor(day, state.weeklyHours);
  const availability = customWindow?.date === day ? customWindow : weeklyWindow;
  useEffect(() => {
    setStartTime(availability?.start ?? "11:00");
    setFinishBy(availability?.end ?? "14:00");
    setWindowError("");
  }, [day, availability?.start, availability?.end]);
  const selected = state.lobbies.find((lobby) => lobby.id === selectedId);
  const myLunches = state.lobbies.filter((lobby) =>
    lobby.members.some((member) => member.id === state.user?.id),
  );
  const upcoming = myLunches
    .filter((lobby) => lobby.date >= dateKey())
    .sort((first, second) =>
      `${first.date}${first.time}`.localeCompare(
        `${second.date}${second.time}`,
      ),
    );
  const pastMates = getPastLunchMates(state.lobbies, state.user?.id ?? DEMO_USER.id, today);
  const friends = pastMates.filter(({ id }) => state.friends.includes(id));
  const otherPastMates = pastMates.filter(({ id }) => !state.friends.includes(id));
  const isFiltered = Boolean(query.trim()) || (
    view === "discover" && (seatsOnly || category !== "All lunches" || availability !== null)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      if (!storageWarning.current) {
        toast.warning(
          "Browser storage is unavailable. Changes will last until this page is closed.",
        );
        storageWarning.current = true;
      }
    }
  }, [state]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("invite");
    if (code) {
      setInviteCode(code);
      setModal("invite");
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setState(restoreDemo(event.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 761px)");
    const closeMobileMenu = () => {
      if (desktop.matches) setMobileMenu(false);
    };
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);

  function navigate(next: View) {
    setChoosingDate(false);
    if (view !== next) setQuery("");
    if (next === "lunches") setLunchTab("all");
    setView(next);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openCreate() {
    setInitialTable(undefined);
    setModal("create");
  }
  function openDetails(lobby: Lobby) {
    setSelectedId(lobby.id);
    setModal("detail");
  }
  function showSign(lobby: Lobby) {
    toast.dismiss();
    setSelectedId(lobby.id);
    setModal("sign");
  }
  function enterDemo(preferences: Preferences, browseAll = false, preview?: Lobby) {
    const code = !state.user ? new URLSearchParams(window.location.search).get("invite") : null;
    setInviteCode(code ?? "");
    setInviteError("");
    if (preview && !code) openDetails(preview);
    else setModal(code ? "invite" : null);
    setRegistering(false);
    setDay(today);
    setSort(browseAll ? "default" : "recommended");
    setQuery("");
    setCategory("All lunches");
    setState((current) => ({ ...current, user: DEMO_USER, preferences }));
    navigate("discover");
  }
  function changeFriend(id: string) {
    if (!pastMates.some((member) => member.id === id)) return;
    setState((current) => ({
      ...current,
      invitations: current.invitations.filter(invite => invite.friendId !== id),
      friends: current.friends.includes(id)
        ? current.friends.filter((friendId) => friendId !== id)
        : [...current.friends, id],
    }));
  }
  function inviteFriend(friendId: string) {
    const friend = friends.find(friend => friend.id === friendId);
    if (!selected || !friend) return;
    try {
      const invitations = sendInvite(state.lobbies, state.invitations, selected, friend);
      setState({ ...state, invitations });
      toast.success(`Invitation added to ${friend.name}’s demo inbox.`);
    } catch (issue) {
      toast.error((issue as Error).message);
    }
  }
  function answerInvite(invite: FriendInvite, accept: boolean) {
    const friend = friends.find(friend => friend.id === invite.friendId);
    if (!friend) return;
    try {
      setState({ ...state, ...respondInvite(state.lobbies, state.invitations, invite, friend, accept) });
      toast.success(`${friend.name} ${accept ? "joined the table" : "declined the invitation"}.`);
    } catch (issue) {
      toast.error((issue as Error).message);
    }
  }
  function saveHours(weeklyHours: WeeklyHours) {
    setState(current => ({ ...current, weeklyHours, availability: null }));
    setOtherWindow(null);
    setModal(null);
    setTimePickerOpen(false);
    toast.success("Weekly hours saved.");
  }
  function matchDay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyWindow(startTime, finishBy);
  }
  function applyWindow(start: string, end: string) {
    const lunchWindow = { start, end, date: day };
    if (!validWindow(lunchWindow)) {
      setWindowError("Choose a window that leaves at least 45 minutes for lunch.");
      return;
    }
    setWindowError("");
    setStartTime(start);
    setFinishBy(end);
    setSort("recommended");
    if (day === today) setState((current) => ({ ...current, availability: lunchWindow }));
    else setOtherWindow(lunchWindow);
  }
  function resetTimeWindow() {
    setStartTime("11:00");
    setFinishBy("14:00");
    setWindowError("");
    const allDay = weeklyWindow ? { date: day, start: "11:00", end: "14:00" } : null;
    if (day === today) setState((current) => ({ ...current, availability: allDay }));
    else setOtherWindow(allDay);
  }
  function clearDiscoveryFilters() {
    setQuery("");
    setSeatsOnly(false);
    setCategory("All lunches");
    resetTimeWindow();
  }
  function join(lobby: Lobby, code?: string, regular = false) {
    if (!state.user || lobby.date < today) return;
    try {
      const lobbies = joinSeries(state.lobbies, lobby, state.user, regular, code);
      setState({ ...state, lobbies });
      setSelectedId(lobby.id);
      setModal("detail");
      toast.success(regular ? "You’re in for the series!" : "You're at the table!", {
        description: `${friendlyDate(lobby.date)}, ${lobby.time} · Table ${lobby.tableNumber}, Mensa Garching.`,
      });
    } catch (issue) {
      toast.error((issue as Error).message);
    }
  }
  function submitLunch(input: NewLobby, frequency: Frequency, original?: Lobby) {
    if (!state.user) return;
    const created = original ? [updateLobby(original, input, state.user)] :
      createSeries(state.lobbies, input, state.user, frequency);
    const lunch = created[0];
    if (original) {
      assertTableFree(state.lobbies, lunch);
      if (original.date !== lunch.date || original.time !== lunch.time)
        assertNoOverlap(state.lobbies, lunch, lunch.members.map(({ id }) => id));
    }
    setState((current) => ({
      ...current,
      lobbies: original
        ? current.lobbies.map((item) => item.id === lunch.id ? lunch : item)
        : [...created, ...current.lobbies],
    }));
    setSelectedId(lunch.id);
    setModal("detail");
    setChoosingDate(false);
    setDay(lunch.date);
    setCategory("All lunches");
    setQuery("");
    setSeatsOnly(false);
    toast.success(original ? "Lunch updated." : created.length > 1 ? `Created ${created.length} lunches.` : "Your table is open.");
  }
  function save(id: string) {
    setState((current) => ({
      ...current,
      saved: current.saved.includes(id)
        ? current.saved.filter((saved) => saved !== id)
        : [...current.saved, id],
    }));
  }
  function endBookings(lunches: Lobby[], cancel: boolean) {
    if (!state.user) return;
    const ids = new Set(lunches.map(lunch => lunch.id));
    const userId = state.user.id;
    const lobbies = cancel ? state.lobbies.filter(lunch => !ids.has(lunch.id)) :
      state.lobbies.map(lunch => ids.has(lunch.id) ? leaveLobby(lunch, userId) : lunch);
    setState({
      ...state, lobbies,
      saved: cancel ? state.saved.filter(id => !ids.has(id)) : state.saved,
      invitations: state.invitations.filter(invite => !ids.has(invite.lunchId)),
    });
    setModal(null);
    toast(`${cancel ? "Cancelled" : "Left"} ${ids.size} ${ids.size === 1 ? "lunch" : "lunches"}.`);
  }
  async function copyInvite(lobby: Lobby) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/?invite=${lobby.inviteCode}`,
      );
      toast.success("Invite link copied.");
    } catch {
      toast.error(
        "Clipboard access is unavailable. Copy the invite code below instead.",
      );
    }
  }
  function exportCalendar(lobby: Lobby) {
    const escape = (text: string) =>
      text
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    const stamp = `${lobby.date.replaceAll("-", "")}T${lobby.time.replace(":", "")}00`;
    const end = `${lobby.date.replaceAll("-", "")}T${timeEnd(lobby.time).replace(":", "")}00`;
    const text = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//LunchLink//Campus Lunch//EN",
      "BEGIN:VEVENT",
      `UID:${lobby.id}@lunchlink.local`,
      `DTSTAMP:${new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "")}`,
      `DTSTART;TZID=Europe/Berlin:${stamp}`,
      `DTEND;TZID=Europe/Berlin:${end}`,
      `SUMMARY:${escape(lobby.title)}`,
      `LOCATION:Mensa Garching - 1. OG - Table ${lobby.tableNumber} - Boltzmannstrasse 19`,
      `DESCRIPTION:${escape(`${lobby.description}\nDemo table ${lobby.tableNumber}. Meet by the main stairs if occupied.`)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/calendar;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "lunchlink-lunch.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Your calendar invite is ready.");
  }
  function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const lobby = state.lobbies.find(
      (item) => item.inviteCode === inviteCode.trim().toUpperCase(),
    );
    if (!lobby) {
      setInviteError(
        "That invite was not found on this device. Check the code with your host.",
      );
      return;
    }
    setInviteError("");
    openDetails(lobby);
  }
  function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) {
      setFeedbackError("Choose a rating before sending your feedback.");
      return;
    }
    const data = new FormData(event.currentTarget);
    setState((current) => ({
      ...current,
      feedback: [
        ...current.feedback,
        {
          rating,
          message: String(data.get("message")).trim(),
          date: new Date().toISOString(),
        },
      ],
    }));
    setModal(null);
    setRating(0);
    setFeedbackError("");
    toast.success("Thanks for making lunch a little better.", {
      description: "Your feedback is saved in this local preview.",
    });
  }

  const matches = recommendLunches(
    state.lobbies,
    state.preferences ?? { languages: [], topics: [] },
    state.user?.id ?? DEMO_USER.id,
    { friends: state.friends },
  );
  const matchesById = new Map(matches.map((match) => [match.lobby.id, match]));
  let visibleLobbies = state.lobbies.filter(
    (lobby) =>
      lobby.visibility === "public" ||
      lobby.members.some((member) => member.id === state.user?.id),
  );
  if (view === "discover") {
    if (sort === "recommended") visibleLobbies = matches.map((match) => match.lobby);
    visibleLobbies = visibleLobbies.filter(
      (lobby) =>
        lobby.date === day &&
        (category === "All lunches" || lobby.category === category) &&
        (!availability || fitsWindow(lobby, availability)) &&
        (!seatsOnly || lobby.members.length < lobby.capacity),
    );
  }
  if (view === "lunches")
    visibleLobbies = myLunches.filter((lobby) =>
      lunchTab === "hosting"
        ? lobby.host.id === state.user?.id
        : lunchTab === "upcoming"
          ? lobby.date >= today
          : lunchTab === "past" ? lobby.date < today : true,
    );
  if (view === "saved")
    visibleLobbies = visibleLobbies.filter((lobby) =>
      state.saved.includes(lobby.id),
    );
  const search = query.trim().toLowerCase();
  function matchesSearch(lobby: Lobby) {
    return `${lobby.title} ${lobby.description} ${lobby.category} ${lobby.host.name}`
      .toLowerCase()
      .includes(search);
  }
  if (search) visibleLobbies = visibleLobbies.filter(matchesSearch);
  if (sort === "earliest")
    visibleLobbies = [...visibleLobbies].sort((first, second) =>
      `${first.date}${first.time}`.localeCompare(
        `${second.date}${second.time}`,
      ),
    );
  if (sort === "seats")
    visibleLobbies = [...visibleLobbies].sort(
      (first, second) =>
        second.capacity -
        second.members.length -
        (first.capacity - first.members.length),
    );
  const visibleIds = new Set(visibleLobbies.map(({ id }) => id));
  const picks = matches.filter(({ lobby }) => visibleIds.has(lobby.id));
  const plans = upcoming.filter((lobby) =>
    lobby.date === day && matchesSearch(lobby) &&
    (category === "All lunches" || lobby.category === category) &&
    (!availability || fitsWindow(lobby, availability)),
  );
  const onlyPlans = view === "discover" && !visibleLobbies.length && plans.length > 0;
  const alternative = view === "discover" && availability && !visibleLobbies.length && !onlyPlans
    ? nearestOpening(matches.map(({ lobby }) => lobby).filter((lobby) =>
        (category === "All lunches" || lobby.category === category) && matchesSearch(lobby),
      ), availability)
    : undefined;
  const titles: Record<View, [string, string, string]> = {
    discover: [
      "A LITTLE LUNCH. A LOT OF POSSIBILITY.",
      "Find your lunch people",
      "A shared table. A new perspective. A better lunch break.",
    ],
    lunches: [
      "GOOD COMPANY, ON YOUR CALENDAR.",
      "Your lunch plans",
      "Something to look forward to, beyond the lecture hall.",
    ],
    saved: [
      "FOR ANOTHER LUNCH BREAK.",
      "A seat on your shortlist",
      "The conversations that caught your eye.",
    ],
    campus: [
      "FIRST FLOOR · 1. OG",
      "Mensa Garching",
      "Select a numbered table to find a group or host a lunch.",
    ],
  };
  const [eyebrow, title, subtitle] = titles[view];
  const isJoined = selected?.members.some(
    (member) => member.id === state.user?.id,
  );
  const remaining = selected ? seriesFrom(state.lobbies, selected) : [];
  const bookedDates = remaining.filter(lunch => lunch.members.some(m => m.id === state.user?.id));
  const isHost = selected?.host.id === state.user?.id;
  const isPast = Boolean(selected && selected.date < today);
  const conflict = selected && !isJoined && hasOverlap(state.lobbies, selected, [DEMO_USER.id]);
  const showingSign = modal === "sign" && selected && isJoined && !isPast;
  useEffect(() => {
    if ((modal === "sign" && !showingSign) ||
        (modal === "detail" && !selected) ||
        (modal === "leave" && !isJoined) ||
        ((modal === "edit" || modal === "cancel") && !isHost)) {
      setModal(null);
      return;
    }
    if (modal) popupRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [modal, selected, isJoined, isHost, showingSign]);
  const modalTitles: Record<Exclude<Modal, null>, string> = {
    create: "Make room for a new connection.",
    edit: "Edit your lunch",
    detail: selected?.title ?? "Lunch details",
    sign: "Table sign",
    invite: "There is a seat with your name on it.",
    pilot: "Small tables. A big hello.",
    feedback: "How was your lunch break?",
    notifications: "A little campus catch-up.",
    profile: "Nice to meet you, Alex.",
    friends: "Your friends",
    hours: "Weekly lunch hours",
    cancel: "Cancel this lunch?",
    leave: "Leave this lunch?",
    report: "Keep our tables welcoming.",
  };
  const modalDescriptions: Record<Exclude<Modal, null>, string> = {
    create: "Pick a topic, time, and number of seats.",
    edit: "Changes appear immediately in this browser.",
    detail: selected
      ? `${friendlyDate(selected.date)} at ${selected.time}–${timeEnd(selected.time)}`
      : "Details for this lunch.",
    sign: "Show this sign to your lunch group at the table.",
    invite: "Enter the code your host shared with you.",
    pilot: "Small-group lunches at Mensa Garching.",
    feedback: "Share feedback about this prototype.",
    notifications: "Updates and upcoming lunch plans.",
    profile: "Your fictional student account.",
    hours: "We’ll use these times to find lunches and suggest start times when you host.",
    friends: "Add people you’ve shared a lunch with. Their tables rank higher among similar matches.",
    cancel: "Cancelling removes the lunch from everyone's plans in this demo.",
    leave: "Your seat will become available again.",
    report: "This form saves your concern on this device.",
  };

  if (registering || (state.user && !state.preferences)) {
    return (
      <main className="demo-landing registration-screen">
        <div className="demo-landing-copy">
          <div className="brand">
            <span className="brand-mark"><UtensilsCrossed size={23} /></span>
            <span>lunchlink<span className="brand-period">.</span></span>
          </div>
          <PreferenceForm
            preferences={state.preferences}
            lobbies={state.lobbies}
            userId={state.user?.id ?? DEMO_USER.id}
            friends={state.friends}
            availability={state.availability ?? hoursFor(today, state.weeklyHours)}
            onSave={enterDemo}
            onBack={() => {
              setRegistering(false);
              if (!state.preferences) setState((current) => ({ ...current, user: null }));
            }}
          />
        </div>
        <img src="/lunch-friends.jpg" alt="Friends around a shared lunch table" />
      </main>
    );
  }

  if (!state.user) {
    return (
      <main className="demo-landing">
        <div className="demo-landing-copy">
          <div className="brand">
            <span className="brand-mark"><UtensilsCrossed size={23} /></span>
            <span>lunchlink<span className="brand-period">.</span></span>
          </div>
          <h1>Find someone to have lunch with.</h1>
          <p>
            Discover a small, welcoming lunch group at Mensa Garching, or
            invite others to your own table.
          </p>
          <button
            className="button primary"
            onClick={() => state.preferences ? enterDemo(state.preferences) : setRegistering(true)}
          >
            Continue as a demo student <ArrowRight size={17} />
          </button>
          <p className="demo-landing-note">
            Student project prototype. Try fictional lunches without a TUM
            account or password. Changes stay in this browser.
          </p>
        </div>
        <img src="/lunch-friends.jpg" alt="Friends around a shared lunch table" fetchPriority="high" />
      </main>
    );
  }

  const sidebarContent = (
    <>
      <button
        className="brand"
        onClick={() => navigate("discover")}
        aria-label="LunchLink home"
      >
        <span className="brand-mark">
          <UtensilsCrossed size={23} strokeWidth={1.8} />
        </span>
        <span>
          lunchlink<span className="brand-period">.</span>
        </span>
      </button>
      <div className="sidebar-campus">
        <span className="campus-dot" />
        TUM Garching<span className="pilot-mini">DEMO</span>
      </div>
      <nav className="main-nav">
        <span className="nav-caption">A PLACE AT THE TABLE</span>
        <button
          className={view === "discover" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("discover")}
        >
          <Compass size={19} />
          Discover lunches
          <span className="nav-count">
            {
              state.lobbies.filter(
                (lobby) =>
                  lobby.visibility === "public" && lobby.date === dateKey(),
              ).length
            }
          </span>
        </button>
        <button
          className={view === "lunches" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("lunches")}
        >
          <CalendarDays size={19} />
          My lunches
          {myLunches.length > 0 && (
            <span className="nav-count">{myLunches.length}</span>
          )}
        </button>
        <button
          className={view === "saved" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("saved")}
        >
          <Bookmark size={18} />
          Saved for later
          {state.saved.length > 0 && (
            <span className="nav-count">{state.saved.length}</span>
          )}
        </button>
        <button
          className="nav-item"
          onClick={() => {
            setMobileMenu(false);
            setModal("friends");
          }}
        >
          <Users size={19} />
          Friends
        </button>
        <span className="nav-caption second-caption">AROUND CAMPUS</span>
        <button
          className={view === "campus" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("campus")}
        >
          <MapPin size={19} />
          Table map
        </button>
        <button
          className="nav-item"
          onClick={() => {
            setMobileMenu(false);
            setModal("pilot");
          }}
        >
          <CircleHelp size={19} />
          About LunchLink
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <MessageCircleHeart size={30} strokeWidth={1.3} />
          <h3>
            Good food.
            <br />
            Even better company.
          </h3>
          <p>
            A familiar face starts
            <br />
            with a simple hello.
          </p>
          <span className="note-spark">
            <Sparkles size={16} />
          </span>
        </div>
        <button
          className="feedback-link"
          onClick={() => {
            setMobileMenu(false);
            setModal("feedback");
          }}
        >
          <MessageCircle size={16} />A little feedback?
          <ArrowRight size={14} />
        </button>
        <div className="sidebar-profile">
          <button
            className="profile-button"
            onClick={() => {
              setMobileMenu(false);
              setModal("profile");
            }}
          >
            <Avatar member={state.user} />
            <span>
              <strong>Alex Morgan</strong>
              <small>Demo student account</small>
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      <Dialog.Root open={mobileMenu} onOpenChange={setMobileMenu}>
        <Dialog.Portal>
          <Dialog.Backdrop className="mobile-scrim" />
          <Dialog.Popup className="sidebar mobile-sidebar">
            <Dialog.Title className="sr-only">Campus navigation</Dialog.Title>
            <Dialog.Description className="sr-only">
              Explore LunchLink and your campus lunch plans.
            </Dialog.Description>
            {sidebarContent}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <div className="app-shell">
        <aside className="sidebar desktop-sidebar" aria-label="Main navigation">
          {sidebarContent}
        </aside>
        <div className="workspace">
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button mobile-menu-button"
                aria-label="Open navigation"
                onClick={() => setMobileMenu(true)}
              >
                <Menu size={23} />
              </button>
              <span className="topbar-label">Fictional demo</span>
              <span className="mobile-brand">lunchlink.</span>
            </div>
            <div className="topbar-actions">
              <button
                className="campus-switch"
                onClick={() => setModal("pilot")}
              >
                <MapPin size={15} />
                <span>Garching campus</span>
                <ChevronDown size={13} />
              </button>
              <span className="topbar-divider" />
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                title="Notifications"
                onClick={() => setModal("notifications")}
              >
                <Bell size={19} />
                <span />
              </button>
              <button
                className="topbar-avatar"
                aria-label="Your profile"
                onClick={() => setModal("profile")}
              >
                <Avatar member={state.user} />
              </button>
            </div>
          </header>
          <main className="main-content">
            <div className="page-heading">
              <div>
                <p className="eyebrow">{eyebrow}</p>
                <h1>
                  {title}
                  <span>.</span>
                </h1>
                <p className="page-subtitle">{subtitle}</p>
              </div>
              <div className="heading-actions">
                {view === "discover" && (
                  <button className="button secondary" onClick={() => navigate("campus")}>
                    <MapPin size={16} /> Table map
                  </button>
                )}
                <button className="button primary create-button" onClick={openCreate}>
                  <Plus size={18} /> Create lunch
                </button>
              </div>
            </div>
            {view === "discover" && (
              <LunchPicks
                key={[...plans, ...picks.map(({ lobby }) => lobby)].map(({ id }) => id).join(",")}
                plans={plans}
                matches={picks}
                alternative={alternative}
                onAdjust={(lobby) => applyWindow(lobby.time, timeEnd(lobby.time))}
                onOpen={openDetails}
                onSign={showSign}
                onCreate={openCreate}
              />
            )}
            {view === "campus" ? (
              <TableExplorer
                lobbies={state.lobbies}
                initialDay={day}
                onOpen={openDetails}
                onCreate={(choice) => {
                  setInitialTable(choice);
                  setModal("create");
                }}
              />
            ) : (
              <div
                className={`content-layout ${view !== "discover" ? "secondary-layout" : ""}`}
              >
                <section
                  className="lobby-board"
                  ref={boardRef}
                  aria-label="Lunch lobbies"
                >
                  <div className="board-heading">
                    <div>
                      <h2>
                        {view === "discover"
                        ? "Explore lunches"
                          : view === "lunches"
                            ? "A little something to look forward to"
                            : "Keep the good ones close"}
                      </h2>
                      <p>
                        {view === "discover"
                            ? "Set a time or choose a topic to narrow your search."
                          : view === "lunches"
                            ? "Your people, your plans, your next lunch break."
                            : "Your next favourite lunch could be right here."}
                      </p>
                    </div>
                    {view === "discover" && (
                      <span className="today-pill">
                        <span />
                        {friendlyDate(day)}
                      </span>
                    )}
                  </div>
                  {view === "lunches" && (
                    <div
                      className="view-tabs"
                      role="group"
                      aria-label="Lunch plan view"
                    >
                      {[
                        ["all", "All my lunches"],
                        ["upcoming", "Upcoming"],
                        ["past", "Past"],
                        ["hosting", "I'm hosting"],
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          className={lunchTab === value ? "selected" : ""}
                          onClick={() => setLunchTab(value)}
                          aria-pressed={lunchTab === value}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="search-toolbar">
                    <div className="search-field">
                      <Search size={17} />
                      <input
                        type="search"
                        aria-label="Search lunches"
                        placeholder="Search by topic or lunch name"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                      {query && (
                        <button
                          className="icon-button"
                          onClick={() => setQuery("")}
                          aria-label="Clear search"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                    {view === "discover" && (
                      <>
                        <label className="date-filter">
                          <CalendarDays size={16} />
                          <select
                            value={choosingDate ? "custom" : day}
                            onChange={(event) => {
                              const value = event.target.value;
                              setChoosingDate(value === "custom");
                              if (value !== "custom") setDay(value);
                            }}
                            aria-label="Lunch day"
                          >
                            <option value={dateKey()}>Today</option>
                            <option value={dateKey(1)}>Tomorrow</option>
                            <option value={dateKey(2)}>
                              {friendlyDate(dateKey(2))}
                            </option>
                            <option value="custom">Pick a date</option>
                            {![
                              dateKey(),
                              dateKey(1),
                              dateKey(2),
                            ].includes(day) && (
                              <option value={day}>{friendlyDate(day)}</option>
                            )}
                          </select>
                        </label>
                        <button
                          className={`filter-button ${filtersOpen || seatsOnly ? "selected" : ""}`}
                          onClick={() => setFiltersOpen(!filtersOpen)}
                          aria-expanded={filtersOpen}
                        >
                          <SlidersHorizontal size={15} />
                          <span>Filters</span>
                          {seatsOnly && <b>1</b>}
                        </button>
                      </>
                    )}
                  </div>
                  {choosingDate && view === "discover" && (
                    <label className="custom-date">
                      Lunch date
                      <input
                        type="date"
                        min={dateKey()}
                        onChange={(event) => {
                          if (event.target.value && event.target.validity.valid) {
                            setDay(event.target.value);
                            setChoosingDate(false);
                          }
                        }}
                        autoFocus
                      />
                    </label>
                  )}
                  {filtersOpen && view === "discover" && (
                    <div className="advanced-filters">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={seatsOnly}
                          onChange={(event) => setSeatsOnly(event.target.checked)}
                        />
                        Only tables with open seats
                      </label>
                    </div>
                  )}
                  {view === "discover" && !choosingDate && (
                    <div className="today-availability">
                      <Clock3 size={16} aria-hidden="true" />
                      <span>
                        <strong>Lunch {day === today ? "today" : friendlyDate(day)}</strong>
                        {availability ? (
                          <small role="status">{availability === weeklyWindow ? "Weekly break" : "Showing lunches that fit"} {availability.start}–{availability.end}</small>
                        ) : <small>Find a table that fits your break.</small>}
                      </span>
                      <button className="text-button weekly-link" onClick={() => setModal("hours")}>
                        <CalendarDays size={15} /> Weekly hours
                      </button>
                      <button
                        type="button"
                        className="button secondary"
                        aria-expanded={timePickerOpen}
                        aria-controls="lunch-time-picker"
                        onClick={() => setTimePickerOpen(!timePickerOpen)}
                      >
                        {availability ? "Change time" : "Set a time"}
                        <ChevronDown size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {timePickerOpen && view === "discover" && !choosingDate && (
                    <form id="lunch-time-picker" className="advanced-filters lunch-window" onSubmit={matchDay}>
                      <label>
                        From
                        <select
                          aria-label="From"
                          value={startTime}
                          onChange={(event) => {
                            setStartTime(event.target.value);
                            setWindowError("");
                          }}
                        >
                          {LUNCH_TIMES.map((time) => <option key={time}>{time}</option>)}
                        </select>
                      </label>
                      <label>
                        Finish by
                        <select
                          aria-label="Finish by"
                          value={finishBy}
                          onChange={(event) => {
                            setFinishBy(event.target.value);
                            setWindowError("");
                          }}
                        >
                          {LUNCH_ENDS.map((time) => (
                            <option key={time}>{time}</option>
                          ))}
                        </select>
                      </label>
                      <button className="button primary" type="submit">{day === today ? "Match today" : "Match this day"}</button>
                      <button
                        className="text-button"
                        type="button"
                        onClick={resetTimeWindow}
                      >
                        {weeklyWindow ? "All times" : "Reset"}
                      </button>
                      {weeklyWindow && availability !== weeklyWindow && (
                        <button className="text-button" type="button" onClick={() => {
                          if (day === today) setState({ ...state, availability: null });
                          else setOtherWindow(null);
                        }}>Use weekly hours</button>
                      )}
                      {windowError && <p className="form-error" role="alert">{windowError}</p>}
                    </form>
                  )}
                  {view === "discover" && (
                    <div
                      className="category-filters"
                      role="group"
                      aria-label="Lunch topics"
                    >
                      {(["All lunches", ...CATEGORIES] as const).map((item) => {
                        const Icon =
                          item === "All lunches"
                            ? UtensilsCrossed
                            : categoryIcons[item];
                        return (
                          <button
                            key={item}
                            className={
                              category === item
                                ? "category-chip selected"
                                : "category-chip"
                            }
                            onClick={() => setCategory(item)}
                            aria-pressed={category === item}
                          >
                            <Icon size={14} />
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className="results-heading">
                    <span>
                      {onlyPlans ? "Your plans" : (
                        <>
                          <b>{visibleLobbies.length}</b>{" "}
                          {visibleLobbies.length === 1 ? "lunch" : "lunches"}
                        </>
                      )}
                    </span>
                    <label className="sort-select">
                      <ArrowDownUp size={12} />
                      <select
                        value={sort}
                        aria-label="Sort lunches"
                        onChange={(event) => setSort(event.target.value)}
                      >
                        <option value="recommended">Recommended</option>
                        <option value="default">All tables</option>
                        <option value="earliest">Earliest first</option>
                        <option value="seats">Most open seats</option>
                      </select>
                      <ChevronDown size={12} />
                    </label>
                  </div>
                  {visibleLobbies.length > 0 || onlyPlans ? (
                    <div className="lobby-grid">
                      {(onlyPlans ? plans : visibleLobbies).map((lobby) => (
                        <LobbyCard
                          key={lobby.id}
                          lobby={lobby}
                          saved={state.saved.includes(lobby.id)}
                          user={state.user}
                          match={view === "discover" ? matchesById.get(lobby.id) : undefined}
                          onSave={() => save(lobby.id)}
                          onOpen={() => openDetails(lobby)}
                          conflict={hasOverlap(state.lobbies, lobby, [DEMO_USER.id])}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={
                        view === "saved"
                          ? Bookmark
                          : view === "lunches"
                            ? CalendarDays
                            : Soup
                      }
                      title={
                        alternative
                          ? "Can you shift your break?"
                          : isFiltered
                            ? "No tables quite like that. Yet."
                            : view === "saved"
                              ? "Good things are worth keeping."
                              : view === "lunches"
                                ? "Your calendar has room for someone new."
                                : "No matching lunches yet."
                      }
                    >
                      {alternative
                        ? `${alternative.title} has room at ${alternative.time}.`
                        : view === "saved"
                          ? "Nothing on your shortlist just yet."
                          : view === "lunches"
                            ? "Try another tab or explore open tables."
                            : "Browse all tables or try a different lunch window."}
                      <span className="empty-actions">
                        {alternative && (
                          <button
                            className="button secondary"
                            onClick={() => applyWindow(alternative.time, timeEnd(alternative.time))}
                          >
                            Try {alternative.time}–{timeEnd(alternative.time)}
                          </button>
                        )}
                        {isFiltered && (
                          <button
                            className="button secondary"
                            onClick={clearDiscoveryFilters}
                          >
                            Clear filters
                          </button>
                        )}
                        {view === "discover" && sort === "recommended" && !alternative && (
                          <button
                            className="button secondary"
                            onClick={() => {
                              clearDiscoveryFilters();
                              setSort("default");
                            }}
                          >
                            Browse all tables
                          </button>
                        )}
                        <button
                          className="button primary"
                          onClick={
                            view === "discover"
                              ? openCreate
                              : () => {
                                  setQuery("");
                                  navigate("discover");
                                }
                          }
                        >
                          {view === "discover" ? (
                            <>
                              <Plus size={16} />
                              Create lunch
                            </>
                          ) : (
                            <>
                              Explore lunches
                              <ArrowRight size={16} />
                            </>
                          )}
                        </button>
                      </span>
                    </EmptyState>
                  )}
                  <button
                    className="invite-entry"
                    onClick={() => {
                      setInviteError("");
                      setModal("invite");
                    }}
                  >
                    <LockKeyhole size={15} />
                    Got a lunch invite?
                    <span>
                      Enter your code
                      <ArrowRight size={14} />
                    </span>
                  </button>
                </section>
                <aside
                  className="right-rail"
                  aria-label="Your campus at a glance"
                >
                  <section className="plans-section">
                    <div className="rail-heading">
                      <h3>Your next lunch</h3>
                      <CalendarDays size={16} />
                    </div>
                    {upcoming.length ? (
                      <button
                        className="upcoming-lunch"
                        onClick={() => openDetails(upcoming[0])}
                      >
                        <span className="upcoming-date">
                          <small>
                            {new Date(
                              `${upcoming[0].date}T12:00:00`,
                            ).toLocaleDateString("en", { month: "short" })}
                          </small>
                          <b>{Number(upcoming[0].date.slice(-2))}</b>
                        </span>
                        <strong>{upcoming[0].title}</strong>
                        <span>
                          <Clock3 size={13} />
                          {friendlyDate(upcoming[0].date)}, {upcoming[0].time}
                        </span>
                        <span>
                          <MapPin size={13} />
                          Table {upcoming[0].tableNumber} · 1. OG
                        </span>
                        <span className="upcoming-link">
                          See who's coming
                          <ArrowRight size={13} />
                        </span>
                      </button>
                    ) : (
                      <div className="no-plans">
                        <span className="plans-illustration">
                          <Coffee size={29} strokeWidth={1.4} />
                          <span>
                            <Sparkles size={15} />
                          </span>
                        </span>
                        <h4>
                          Your next good
                          <br />
                          conversation awaits.
                        </h4>
                        <p>
                          No plans yet.
                          <br />
                          Plenty of possibilities.
                        </p>
                        <button
                          className="text-button"
                          onClick={() => {
                            navigate("discover");
                            boardRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          }}
                        >
                          Find a table
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    )}
                  </section>
                  <section className="pilot-section">
                    <span className="rail-eyebrow">
                      <span />
                      STARTING SMALL, TOGETHER
                    </span>
                    <h3>The Garching chapter.</h3>
                    <p>
                      A little experiment in making
                      <br className="desktop-break" /> campus feel more like
                      home.
                    </p>
                    <ul className="pilot-facts">
                      <li>
                        <span>
                          <MapPin size={16} />
                        </span>
                        <div>
                          <strong>Mensa Garching</strong>
                          <small>Our first meeting spot</small>
                        </div>
                      </li>
                      <li>
                        <span>
                          <Clock3 size={16} />
                        </span>
                        <div>
                          <strong>11:00 - 14:00</strong>
                          <small>A break from the everyday</small>
                        </div>
                      </li>
                      <li>
                        <span>
                          <ShieldCheck size={17} />
                        </span>
                        <div>
                          <strong>Students, just like you</strong>
                          <small>A TUM campus community</small>
                        </div>
                      </li>
                    </ul>
                    <button
                      className="text-button"
                      onClick={() => setModal("pilot")}
                    >
                      A little about the pilot
                      <ArrowRight size={14} />
                    </button>
                  </section>
                  <section className="kindness-section">
                    <span className="kindness-icon">
                      <Heart size={17} />
                    </span>
                    <p>
                      You don't need a perfect
                      <br />
                      introduction. Just a hello.
                    </p>
                    <span>YOU ALREADY BELONG HERE.</span>
                  </section>
                </aside>
              </div>
            )}
            <footer className="page-footer">
              <span>
                <Leaf size={14} />A little less scrolling. A little more
                belonging.
              </span>
              <span>
                Made for students, by students.
                <Heart size={12} />
              </span>
            </footer>
          </main>
        </div>
      </div>
      <Dialog.Root
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) {
            setModal(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="dialog-backdrop" />
          <Dialog.Popup
            ref={popupRef}
            className={`dialog ${modal === "create" || modal === "edit" || modal === "detail" ? "dialog-wide" : ""} ${showingSign ? "sign-dialog" : ""}`}
          >
            <Dialog.Close
              className="icon-button dialog-close"
              aria-label="Close dialog"
            >
              <X size={20} />
            </Dialog.Close>
            <div className={showingSign ? "sr-only" : "dialog-heading"}>
              <span className="dialog-kicker">
                {modal === "detail" && isJoined && !isPast ? "YOU’RE GOING" : "LUNCHLINK CAMPUS CLUB"}
              </span>
              <Dialog.Title>{modal ? modalTitles[modal] : ""}</Dialog.Title>
              <Dialog.Description className="dialog-description">
                {modal ? modalDescriptions[modal] : ""}
              </Dialog.Description>
            </div>
            {showingSign && selected && (
              <TableSign lunch={selected} onBack={() => openDetails(selected)} />
            )}
            {modal === "create" && (
              <LunchForm
                lobbies={state.lobbies}
                initialTable={initialTable}
                initialDate={view === "discover" ? day : today}
                initialTopic={view === "discover" && category !== "All lunches" ? category : state.preferences?.topics[0]}
                availability={view === "discover" ? availability : state.availability}
                weeklyHours={state.weeklyHours}
                defaultLanguage={state.preferences?.languages[0]}
                onSubmit={submitLunch}
              />
            )}
            {modal === "edit" && selected && isHost && !isPast && (
              <LunchForm
                key={selected.id}
                lunch={selected}
                lobbies={state.lobbies}
                onSubmit={(input, frequency) => submitLunch(input, frequency, selected)}
              />
            )}
            {modal === "detail" && selected && (
              <div className="lobby-detail">
                <TableLocator key={selected.id} lunch={selected} />
                {!isPast && selected.series && (
                  <>
                    <SeriesSummary lunches={remaining} />
                    {!isHost && remaining.length > 1 && bookedDates.length < remaining.length && (
                      <button
                        className="button secondary full-width series-join"
                        disabled={!!conflict || (!isJoined && selected.members.length >= selected.capacity)}
                        onClick={() => join(selected, inviteCode, true)}
                      >
                        <CalendarDays size={16} /> {isJoined ? `Join remaining dates (${remaining.length - bookedDates.length})` : `Join all ${remaining.length} dates`}
                      </button>
                    )}
                  </>
                )}
                {isJoined && !isPast && (
                  <Meetup key={selected.id} lunch={selected} onSign={() => showSign(selected)} />
                )}
                <div className="detail-tags">
                  <span
                    className={`topic-label ${categoryClasses[selected.category]}`}
                  >
                    {(() => {
                      const Icon = categoryIcons[selected.category];
                      return <Icon size={16} />;
                    })()}
                    {selected.category}
                  </span>
                  <span className="badge">
                    {selected.visibility === "private" ? (
                      <LockKeyhole size={12} />
                    ) : (
                      <Globe2 size={12} />
                    )}
                    {selected.visibility === "private"
                      ? "Invite only"
                      : "Open table"}
                  </span>
                  {isHost && (
                    <span className="badge host-badge">You're hosting</span>
                  )}
                </div>
                <p className="detail-description">
                  {selected.description ||
                    "A shared table, a good lunch, and a few new faces. Come as you are."}
                </p>
                <div className="detail-facts">
                  <span>
                    <CalendarDays size={19} />
                    <span>
                      <small>WHEN</small>
                      <strong>
                        {friendlyDate(selected.date)}, {selected.time} -{" "}
                        {timeEnd(selected.time)}
                      </strong>
                    </span>
                  </span>
                  <span>
                    <MapPin size={19} />
                    <span>
                      <small>WHERE</small>
                      <strong>Mensa Garching</strong>
                    </span>
                  </span>
                  <span>
                    <Globe2 size={19} />
                    <span>
                      <small>LANGUAGES</small>
                      <strong>{selected.languages.join(", ")}</strong>
                    </span>
                  </span>
                  <span>
                    <Users size={19} />
                    <span>
                      <small>AT THE TABLE</small>
                      <strong>
                        {selected.members.length} of {selected.capacity} seats
                        taken
                      </strong>
                    </span>
                  </span>
                </div>
                <div className="detail-members">
                  <h3>
                    A few faces at your table
                    <span>
                      {selected.members.length}/{selected.capacity}
                    </span>
                  </h3>
                  <div className="member-list">
                    {selected.members.map((member) => (
                      <div key={member.id}>
                        <Avatar member={member} />
                        <span>
                          {member.id === state.user?.id ? "You" : member.name}
                          {member.id === selected.host.id && (
                            <small>Host</small>
                          )}
                        </span>
                      </div>
                    ))}
                    {!isPast && Array.from(
                      { length: selected.capacity - selected.members.length },
                      (_, index) => (
                        <div key={`empty-${index}`} className="open-seat">
                          <span className="seat-avatar">
                            <Plus size={17} />
                          </span>
                          <span>Open seat</span>
                        </div>
                      ),
                    )}
                  </div>
                </div>
                {isJoined && isPast && (
                  <section className="detail-members">
                    <h3>Keep in touch</h3>
                    <FriendRows
                      members={selected.members.filter(({ id }) => id !== state.user?.id)}
                      friends={state.friends}
                      onToggle={changeFriend}
                    />
                  </section>
                )}
                {isJoined && !isPast && (
                  <InviteFriends lunch={selected} friends={friends} lobbies={state.lobbies}
                    invites={state.invitations} onInvite={inviteFriend} onOpenFriends={() => setModal("friends")} />
                )}
                {isJoined && !isPast && (
                  <div className="invite-box">
                    <label htmlFor="share-code">
                      {selected.visibility === "private"
                        ? "Your private invite code"
                        : "Bring a friend along"}
                    </label>
                    <div>
                      <input
                        id="share-code"
                        value={selected.inviteCode}
                        readOnly
                      />
                      <button
                        className="button secondary"
                        onClick={() => copyInvite(selected)}
                      >
                        <Copy size={14} />
                        Copy invite
                      </button>
                    </div>
                    <small>
                      Demo invites work with lunches saved in this browser.
                      Cross-device sharing needs the live backend.
                    </small>
                  </div>
                )}
                {!isPast && <div className={isJoined ? "detail-actions" : "detail-actions join-actions"}>
                  {isJoined ? (
                    <>
                      <button
                        className="button secondary"
                        onClick={() => exportCalendar(selected)}
                      >
                        <CalendarPlus size={16} />
                        Add to calendar
                      </button>
                      {isHost && (
                        <button className="button secondary" onClick={() => setModal("edit")}>
                          Edit lunch
                        </button>
                      )}
                      <button
                        className="text-button danger-text"
                        onClick={() => setModal(isHost ? "cancel" : "leave")}
                      >
                        {isHost ? "Cancel lunch" : "Leave lunch"}
                      </button>
                    </>
                  ) : (
                    <button
                      className="button primary full-width"
                      disabled={conflict || selected.members.length >= selected.capacity}
                      onClick={() => join(selected, inviteCode)}
                    >
                      {conflict ? "Overlaps another lunch" : selected.members.length >= selected.capacity ? (
                        "This table is full"
                      ) : (
                        <>
                          {remaining.length > 1 ? "Join this date only" : `Join table ${selected.tableNumber}`}
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  )}
                  <button
                    className={`icon-button detail-save ${state.saved.includes(selected.id) ? "is-saved" : ""}`}
                    onClick={() => save(selected.id)}
                    title="Save lunch"
                    aria-label="Save this lunch"
                    aria-pressed={state.saved.includes(selected.id)}
                  >
                    <Bookmark
                      size={20}
                      fill={
                        state.saved.includes(selected.id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                </div>}
                <button
                  className="report-link"
                  onClick={() => setModal("report")}
                >
                  Something not right? Let us know.
                </button>
              </div>
            )}
            {modal === "invite" && (
              <form className="invite-form" onSubmit={redeem}>
                <span className="invite-illustration">
                  <LockKeyhole size={31} strokeWidth={1.5} />
                </span>
                <label>
                  Your invite code
                  <input
                    placeholder="LL-XXXXXXXX"
                    value={inviteCode}
                    onChange={(event) => {
                      setInviteCode(event.target.value.toUpperCase());
                      setInviteError("");
                    }}
                    required
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="characters"
                    maxLength={32}
                  />
                </label>
                {inviteError && (
                  <p className="form-error" role="alert">
                    {inviteError}
                  </p>
                )}
                <p className="muted-note">
                  Invites work within this browser. Try the sample code{" "}
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => {
                      setInviteCode(DEMO_INVITE_CODE);
                      setInviteError("");
                    }}
                  >
                    {DEMO_INVITE_CODE}
                  </button>
                  .
                </p>
                <button className="button primary full-width" type="submit">
                  Find my table
                  <ArrowRight size={17} />
                </button>
              </form>
            )}
            {modal === "pilot" && (
              <div className="about-content">
                <div className="about-icon">
                  <Soup size={34} strokeWidth={1.5} />
                  <Heart size={19} />
                </div>
                <p>A new city can feel big. A lunch table doesn't have to.</p>
                <p>
                  LunchLink brings TUM students together for small, welcoming
                  lunch groups, starting right here at Mensa Garching.
                </p>
                <div className="about-rules">
                  <span>
                    <MapPin size={19} />
                    <span>
                      <strong>One campus, one meeting spot</strong>Mensa
                      Garching, Boltzmannstra&szlig;e 19
                    </span>
                  </span>
                  <span>
                    <Clock3 size={19} />
                    <span>
                      <strong>A proper lunch break</strong>45-minute lunches,
                      between 11:00 and 14:00
                    </span>
                  </span>
                  <span>
                    <Users size={19} />
                    <span>
                      <strong>Small enough to feel at home</strong>2-8 people.
                      Every background welcome.
                    </span>
                  </span>
                  <span>
                    <Heart size={19} />
                    <span>
                      <strong>A welcoming table is everyone's job</strong>Be
                      kind, respect boundaries, and include every voice.
                    </span>
                  </span>
                </div>
                <p className="muted-note">
                  There is no reserved seating or Mensa partnership in place.
                  Use the demo table map to find your group. This is
                  a local demo, not an official TUM service.
                </p>
                <div className="about-footer">
                  <button
                    className="button secondary"
                    onClick={() => setModal("feedback")}
                  >
                    <MessageCircle size={16} />
                    Share a thought
                  </button>
                  <button
                    className="button primary"
                    onClick={() => {
                      setModal(null);
                      navigate("discover");
                    }}
                  >
                    Find a table
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}
            {modal === "feedback" && (
              <form className="feedback-form" onSubmit={submitFeedback}>
                <label>How did it feel?</label>
                <div
                  className="rating-stars"
                  role="group"
                  aria-label="Rate your lunch"
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                      aria-pressed={rating === value}
                      onClick={() => {
                        setRating(value);
                        setFeedbackError("");
                      }}
                    >
                      <Star
                        size={31}
                        fill={value <= rating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>
                <label>
                  What should we keep, change, or try?
                  <textarea
                    name="message"
                    placeholder="The good, the awkward, the unexpectedly lovely..."
                    maxLength={1500}
                    rows={5}
                  />
                </label>
                {feedbackError && (
                  <p className="form-error" role="alert">
                    {feedbackError}
                  </p>
                )}
                <p className="muted-note">
                  Feedback is saved on this device for the MVP preview. It is
                  not sent to a server.
                </p>
                <button className="button primary full-width" type="submit">
                  Send a little feedback
                  <ArrowRight size={16} />
                </button>
              </form>
            )}
            {modal === "notifications" && (
              <div className="notifications-content">
                <span className="notification-label">CAMPUS NOTES</span>
                <div className="notification-item">
                  <span className="notification-icon">
                    <Leaf size={20} />
                  </span>
                  <div>
                    <strong>A fresh start in Garching.</strong>
                    <p>
                      The first chapter of LunchLink starts with a few new faces
                      and a lunch break.
                    </p>
                    <button
                      className="text-button"
                      onClick={() => setModal("pilot")}
                    >
                      About the pilot
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
                {upcoming.length > 0 && (
                  <div className="notification-item">
                    <span className="notification-icon">
                      <CalendarDays size={20} />
                    </span>
                    <div>
                      <strong>A good conversation is on your calendar.</strong>
                      <p>
                        {upcoming[0].title} &middot;{" "}
                        {friendlyDate(upcoming[0].date)}, {upcoming[0].time}
                      </p>
                      <button
                        className="text-button"
                        onClick={() => openDetails(upcoming[0])}
                      >
                        View lunch
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                )}
                <p className="all-caught-up">
                  <CheckCheck size={16} />
                  You're all caught up.
                </p>
              </div>
            )}
            {modal === "hours" && <HoursEditor hours={state.weeklyHours} onSave={saveHours} />}
            {modal === "friends" && (
              <div>
                <FriendInbox friends={friends} lobbies={state.lobbies} invites={state.invitations}
                  onRespond={answerInvite} />
                <section className="detail-members">
                  <h3>Your friends</h3>
                  {friends.length ? (
                    <FriendRows members={friends} friends={state.friends} onToggle={changeFriend} />
                  ) : <p className="muted-note">You haven’t added any friends yet.</p>}
                </section>
                {otherPastMates.length > 0 && (
                  <section className="detail-members">
                    <h3>Past lunch-mates</h3>
                    <FriendRows members={otherPastMates} friends={state.friends} onToggle={changeFriend} />
                  </section>
                )}
              </div>
            )}
            {modal === "profile" && (
              <div className="profile-content">
                <Avatar member={state.user ?? DEMO_USER} />
                <h3>Alex Morgan</h3>
                <p>Informatics &middot; TUM Garching</p>
                <span className="badge">
                  <GraduationCap size={14} />
                  Demo student account
                </span>
                <div className="profile-stats">
                  <span>
                    <b>{myLunches.length}</b>Lunch plans
                  </span>
                  <span>
                    <b>{state.saved.length}</b>Saved lunches
                  </span>
                  <span>
                    <b>
                      {
                        myLunches.filter(
                          (lobby) => lobby.host.id === state.user?.id,
                        ).length
                      }
                    </b>
                    Tables hosted
                  </span>
                </div>
                <p className="muted-note">
                  This profile is a demo. Enrollment is not verified. Your lunch
                  plans and feedback are stored only in this browser.
                </p>
                <button
                  className="button primary full-width"
                  onClick={() => {
                    setModal(null);
                    setRegistering(true);
                  }}
                >
                  Edit preferences
                </button>
                <button className="button secondary full-width" onClick={() => setModal("hours")}>
                  <CalendarDays size={16} /> Weekly hours
                </button>
                <button
                  className="button secondary full-width"
                  onClick={() => {
                    setState((current) => ({ ...current, user: null }));
                    setModal(null);
                    toast("You have signed out of the demo.");
                  }}
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            )}
            {(modal === "leave" || modal === "cancel") && selected && isJoined && !isPast && (
              <div className="cancel-content">
                <p>
                  <strong>{selected.title}</strong> · {friendlyDate(selected.date)}, {selected.time}.
                  {isHost ? " Cancelling frees everyone’s seats and can’t be undone." : " Leaving frees your seat."}
                </p>
                <div className="booking-actions">
                  <button className="button secondary" onClick={() => setModal("detail")}>
                    {isHost ? "Keep the lunch" : "Keep my seat"}
                  </button>
                  <button className="button danger" onClick={() => endBookings([selected], !!isHost)}>
                    {bookedDates.length > 1 ? `${isHost ? "Cancel" : "Leave"} this date only` :
                      isHost ? "Yes, cancel lunch" : "Yes, leave lunch"}
                  </button>
                  {bookedDates.length > 1 && (
                    <button className="button danger" onClick={() => endBookings(bookedDates, !!isHost)}>
                      {isHost ? "Cancel" : "Leave"} this and later dates ({bookedDates.length})
                    </button>
                  )}
                </div>
              </div>
            )}
            {modal === "report" && (
              <form
                className="feedback-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  setState((current) => ({
                    ...current,
                    feedback: [
                      ...current.feedback,
                      {
                        rating: 0,
                        message: `REPORT ${selected?.id ?? ""}: ${reportText.trim()}`,
                        date: new Date().toISOString(),
                      },
                    ],
                  }));
                  setReportText("");
                  setModal(null);
                  toast.success("Your concern has been saved on this device.", {
                    description:
                      "This demo has no live moderation team. For immediate danger, call 112.",
                  });
                }}
              >
                <label>
                  What happened?
                  <textarea
                    value={reportText}
                    onChange={(event) => setReportText(event.target.value)}
                    minLength={10}
                    maxLength={1500}
                    rows={5}
                    required
                    placeholder="Tell us what made you uncomfortable..."
                  />
                </label>
                <p className="muted-note">
                  This preview saves reports locally only. No live moderator
                  will receive this report. For immediate danger, call 112. For
                  campus support, contact the TUM student advisory service.
                </p>
                <button className="button primary full-width" type="submit">
                  Save report
                  <ShieldCheck size={16} />
                </button>
              </form>
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          style: { fontFamily: "DM Sans, sans-serif", borderRadius: "8px" },
        }}
      />
    </>
  );
}
