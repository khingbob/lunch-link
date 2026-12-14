import { campusNow, isPresentation } from "../packages/lunch-core/src/clock";
import { reunionDraft } from "../packages/lunch-core/src/reunionDraft";
import { exploreOptions } from "../packages/lunch-core/src/explore";
import { hostSteps, inspectHostDraft } from "../packages/lunch-core/src/hosting";
import "./host.css";
import { canOffer, makeUseHungry } from "../packages/lunch-core/src/hungry";
import { Autopilot, pilotSummary } from "./Autopilot";
import { ReminderWatch, Reminders } from "./Reminders";
import { alarmMinutes } from "../packages/lunch-core/src/reminders";
import { LunchDNA } from "./LunchDNA";
import "./navigation.css";
import { PhonePreview, inPhoneFrame, usePhonePreview } from "./PhonePreview";
import { recap } from "../packages/lunch-core/src/recap";
import { Recap, Streak } from "./Recap";
import { Chat } from "./Chat";
import { chatEnd, lunchEnd } from "../packages/lunch-core/src/chat";
import { InviteQR, PlusOne } from "./InviteQR";
import { arrivals, canRelease, makeUseRooms, shared } from "../packages/lunch-core/src/useRooms";
import { Roulette } from "./Roulette";
import {
  useEffect,
  useRef,
  useCallback,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Toaster, toast } from "sonner";
import {
  ArrowDownUp,
  ArrowRight,
  Bell,
  Smartphone,
  Undo2,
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
  Flame,
  Globe2,
  GraduationCap,
  Heart,
  Leaf,
  LockKeyhole,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  MessagesSquare,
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
  withLunchNote, blindPreview, surprisePick, VARIETY, varietyHint, MOODS, type Mood, CATEGORIES, DEFAULT_MENSA, DEMO_INVITE_CODE, DEMO_USER, LUNCH_TIMES, lunchMeeting,
  meetingPoint, meetingSpotsFor, mensaInfo, type MeetingSpot, type Mensa, STORAGE_KEY,
  assertNoOverlap, assertTableFree, dateKey, ended, isOpenDay, lunchDay, lunchDayOver, nextOpenDay, fitsHours, friendlyDate, getPastLunchMates,
  hasOverlap, leaveLobby, nearestOpening, recommendLunches, restoreStudent, presentationStudent,
  suggestedStart, timeEnd, updateLobby, userMensa, type Category, type Lobby, type Member,
  type NewLobby, type Preferences, type TimeWindow, createSeries, joinSeries,
  seriesFrom, type Frequency, activeBreak, withWeeklyBreaks, withDayBreak, type WeeklyHours, respondInvite, sendInvite,
  withTimetable, lunchDates, lunchHours, hoursLabel, type LunchHours,
  type FriendInvite, browseOrder, lunchRound, type Match,
} from "./model";
import { InterestOptions, LanguageOptions, MensaSelector, PreferenceForm } from "./PreferenceForm";
import { Meetup, TableSign } from "./LunchPicks";

import { calendarFile } from "./calendar";
import { cadence, FrequencyPicker, HoursEditor, SeriesSummary } from "./ScheduleControls";
import { FriendInbox, InviteFriends } from "./FriendInvites";

import { LunchAgain } from "./LunchAgain";
import { BringFriend } from "./BringFriend";
import { Discover } from "./Discover";

type View = "discover" | "lunches" | "chat";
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
  | "history"
  | "streak"
  | "hours"
  | "friends"
  | "matching"
  | "hungry"
  | "autopilot"
  | "roulette"
  | "explore"
  | "cancel"
  | "leave"
  | "report"
  | null;
const exploreIcons = { hungry: Soup, roulette: Users, surprise: Sparkles, autopilot: CalendarDays, matching: SlidersHorizontal };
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

function ChatList({ lunches, onOpen, onBrowse }: {
  lunches: Lobby[];
  onOpen: (lunch: Lobby) => void;
  onBrowse: () => void;
}) {
  if (!lunches.length) return (
    <EmptyState icon={MessagesSquare} title="No group chats yet">
      Join a lunch to chat with your group before you meet.
      <span className="empty-actions">
        <button className="button primary" onClick={onBrowse}>Browse lunches</button>
      </span>
    </EmptyState>
  );
  return (
    <section className="chat-list" aria-label="Group chats">
      <p className="muted-note">One chat per upcoming lunch. Each chat closes when its lunch ends.</p>
      <ul>
        {lunches.map(lunch => (
          <li key={lunch.id}>
            <button onClick={() => onOpen(lunch)} aria-label={`Open chat for ${lunch.title}`}>
              <AvatarStack members={lunch.members}/>
              <span>
                <strong>{lunch.title}</strong>
                <small>{friendlyDate(lunch.date)} · {lunch.time} · {lunch.location}</small>
              </span>
              <ChevronRight size={17}/>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LobbyCard({
  lobby,
  conflict,
  blind,
  user,
  match,
  onOpen,
  onLeave,
}: {
  lobby: Lobby;
  blind?: boolean;
  conflict: boolean;
  user: Member | null;
  match?: Match;
  onOpen: () => void;
  onLeave?: () => void;
}) {
  const Icon = categoryIcons[lobby.category];
  const joined = lobby.members.some((member) => member.id === user?.id);
  const full = lobby.reserved || lobby.members.length >= lobby.capacity;
  const almostFull = lobby.capacity - lobby.members.length <= 2 && !full;
  const past = ended(lobby);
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
        {lobby.newcomers && <small className="welcome-note">New faces welcome</small>}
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
          {lobby.time}
        </span>
        {lobby.languages.length > 0 && <span><Globe2 size={14} /> {lobby.languages.join(", ")}</span>}
      </div>
      <div className="card-location">
        <MapPin size={14} />
        <span>{joined ? `${lobby.location} · ${meetingPoint(lobby)}` : lobby.location}</span>
        {lobby.visibility === "private" && (
          <span className="private-tag">
            <LockKeyhole size={11} /> Invite only
          </span>
        )}
      </div>
      <div className="card-bottom">
        <div className="card-members">
          {!blind && <AvatarStack members={lobby.members} />}
          <span>
            <b>{lobby.members.length}</b>/{lobby.capacity} joined
          </span>
        </div>
        {joined && !past && onLeave && (
          <button className="leave-link" onClick={onLeave}>
            {lobby.host.id === user?.id ? "Cancel" : "Leave"}
          </button>
        )}
        <button
          className={`join-button ${joined ? "joined" : ""}`}
          disabled={conflict && !joined && !past && !lobby.waitlist}
          onClick={onOpen}
        >
          {past ? "Past lunch" : joined ? (
            <>
              <Check size={14} /> Joined
            </>
          ) : lobby.waitlist ? (
            lobby.waitlist.offered ? "Seat offered" : "Waitlist · #" + lobby.waitlist.position
          ) : full ? (
            "Join waitlist"
          ) : conflict ? (
            "Booked that day"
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
  location = DEFAULT_MENSA,
  initialDate = lunchDay(),
  initialTopic,
  reunion,
  windowFor,
  defaultLanguage,
  onSubmit,
}: {
  lunch?: Lobby;
  lobbies: Lobby[];
  location?: Mensa;
  initialDate?: string;
  initialTopic?: Category;
  reunion?: NewLobby;
  windowFor: (date: string) => LunchHours;
  defaultLanguage?: string;
  onSubmit: (input: NewLobby, frequency: Frequency) => void;
}) {
  const venue = mensaInfo(lunch?.location ?? location);
  const spots = meetingSpotsFor(venue.name);
  const [draft, setDraft] = useState<NewLobby>(() => {
    if (reunion) return reunion;
    const date = lunch?.date ?? initialDate;
    return {
      location: venue.name,
      title: lunch?.title ?? "",
      description: lunch?.description ?? "",
      category: lunch?.category ?? initialTopic ?? CATEGORIES[0],
      tags: lunch?.tags ?? [],
      languages: lunch?.languages ?? [defaultLanguage ?? "English"],
      date,
      time: lunch?.time ?? suggestedStart(lobbies, date, windowFor(date)) ?? "",
      meetingSpot: lunch?.meetingSpot ?? spots[0].name,
      mood: lunch?.mood ?? MOODS[0],
      newcomers: !!lunch?.newcomers,
      capacity: lunch?.capacity ?? 6,
      visibility: lunch?.visibility ?? "public",
    };
  });
  const [frequency, setFrequency] = useState<Frequency>("once");
  const [step, setStep] = useState(0);
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLDivElement>(null);
  const { dates, issues } = inspectHostDraft(lobbies, draft, frequency, lunch);
  const { capacity, languages, date, time, meetingSpot, visibility } = draft;
  const last = step === hostSteps.length - 1;
  const issue = error || ((attempted || step === 1) ? issues[step] : "");

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest(".dialog")?.scrollTo(0, 0);
  }, [step]);

  function change(patch: Partial<NewLobby>) {
    setDraft(current => ({ ...current, ...patch }));
    setError("");
  }

  function goTo(next: number) {
    setError("");
    setAttempted(false);
    setStep(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const invalid = issues.findIndex((message, index) => index <= step && message);
    if (invalid >= 0) {
      goTo(invalid);
      setAttempted(true);
      return;
    }
    if (!last) return goTo(step + 1);
    setSaving(true);
    try {
      await onSubmit(draft, frequency);
    } catch (issue) {
      setError((issue as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="lobby-form host-flow" noValidate onSubmit={submit}>
      <div className="host-progress" ref={heading} tabIndex={-1} role="group"
        aria-label={`Step ${step + 1} of ${hostSteps.length} · ${hostSteps[step]}`}>
        {hostSteps.map((label, index) => (
          <button type="button" key={label} disabled={index >= step || saving}
            aria-current={index === step ? "step" : undefined} onClick={() => goTo(index)}>
            {index < step ? <Check size={15}/> : index + 1} {label}
          </button>
        ))}
      </div>
      <section key={step} className="host-step" aria-label={hostSteps[step]}>
        {step === 0 && <>
          <label>
            Give your lunch a name
            <input name="title" value={draft.title} placeholder="Coffee after class"
              onChange={event => change({ title: event.target.value })} minLength={5} maxLength={70} required/>
          </label>
          <label>
            Topic
            <select name="category" value={draft.category} onChange={event => change({ category: event.target.value as Category })}>
              {CATEGORIES.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label>
            Description <span className="optional">Optional</span>
            <textarea name="description" rows={2} maxLength={500} placeholder="What would you like to talk about?"
              value={draft.description} onChange={event => change({ description: event.target.value })}/>
          </label>
          <details className="lunch-languages">
            <summary>Interests &amp; tags{draft.tags?.length ? ` · ${draft.tags.join(", ")}` : " (optional)"}</summary>
            <InterestOptions selected={draft.tags ?? []} onChange={tags => change({ tags })}/>
          </details>
        </>}
        {step === 1 && <>
          <div className="form-grid">
            <label>
              Date
              <input type="date" name="date" min={dateKey()} value={date} required onChange={event => {
                let next = event.target.value;
                if (next && !isOpenDay(next)) {
                  next = nextOpenDay(next);
                  toast("Mensas are closed at weekends. Moved to " + friendlyDate(next) + ".");
                }
                change({ date: next, time: lunch || !next ? time : suggestedStart(lobbies, next, windowFor(next)) ?? "" });
              }}/>
            </label>
            <label>
              Start time
              <select name="time" value={time} onChange={event => change({ time: event.target.value })} required>
                {!time && <option value="" disabled>Choose a time</option>}
                {LUNCH_TIMES.map(slot => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </label>
          </div>
          {!lunch && <FrequencyPicker value={frequency} onChange={setFrequency} dates={dates}/>}
          <label>
            Meeting place · {venue.floor}
            <select name="meetingSpot" value={meetingSpot} onChange={event => change({ meetingSpot: event.target.value as MeetingSpot })}>
              {spots.map(spot => <option key={spot.name}>{spot.name}</option>)}
            </select>
            <small className="meeting-hint">{lunchMeeting(draft).directions}</small>
          </label>
        </>}
        {last && <>
          <div className="form-venue">
            <MapPin size={16} aria-hidden="true"/>
            <span><strong>{draft.title}</strong><br/>
              {friendlyDate(date)} · {time}{frequency !== "once" && ` · ${cadence[frequency]} × ${dates.length}`}
              <br/>{venue.name} · {meetingSpot}</span>
          </div>
          <div className="capacity-row">
            <div>
              <label htmlFor="capacity">Group size</label>
              <p>Including you</p>
            </div>
            <div className="stepper">
              <button type="button" aria-label="Fewer seats" disabled={capacity <= Math.max(2, lunch?.members.length ?? 0)}
                onClick={() => change({ capacity: capacity - 1 })}><Minus size={16}/></button>
              <output id="capacity" aria-live="polite">{capacity}</output>
              <button type="button" aria-label="More seats" disabled={capacity >= 8}
                onClick={() => change({ capacity: capacity + 1 })}><Plus size={16}/></button>
            </div>
          </div>
          <fieldset className="visibility-field">
            <legend>Who’s invited?</legend>
            <div className="visibility-options">
              {(["public", "private"] as const).map(value => (
                <label key={value} className={visibility === value ? "selected" : ""}>
                  <input type="radio" name="visibility" value={value} checked={visibility === value}
                    onChange={() => change({ visibility: value })}/>
                  {value === "public" ? <Globe2 size={17}/> : <LockKeyhole size={17}/>}
                  <b>{value === "public" ? "Open table" : "Invite only"}</b>
                  {visibility === value && <Check size={16}/>}
                </label>
              ))}
            </div>
          </fieldset>
          <details className="lunch-languages">
            <summary>Conversation languages · {languages.join(", ") || "Select a language"}</summary>
            <LanguageOptions selected={languages} onChange={values => change({ languages: values })}/>
          </details>
          <label>Social mood
            <select name="mood" value={draft.mood} onChange={event => change({ mood: event.target.value as Mood })}>
              {MOODS.map(mood => <option key={mood}>{mood}</option>)}
            </select>
          </label>
          <label className="host-welcome">
            <input type="checkbox" name="newcomers" checked={draft.newcomers}
              onChange={event => change({ newcomers: event.target.checked })}/>
            Save a warm seat for first-timers
          </label>
        </>}
      </section>
      {issue && <p className="form-error" role="alert">{issue}</p>}
      <div className="form-footer">
        {step > 0 && <button className="text-button" type="button" disabled={saving} onClick={() => goTo(step - 1)}>Back</button>}
        <button className="button primary" type="submit" disabled={saving || (step === 1 && !!issue)}>
          {last ? (lunch ? "Save changes" : "Create lunch") : <>Continue <ArrowRight size={17}/></>}
        </button>
      </div>
    </form>
  );
}

const useHungry = makeUseHungry({ useEffect, useState }, window.location.origin);
const useRooms = makeUseRooms({ useEffect, useRef, useState }, window.location.origin,
  () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"));

export default function App() {
  const [state, setState] = useState<ReturnType<typeof restoreStudent>>(() => {
    if (isPresentation()) return presentationStudent();
    try {
      return restoreStudent(localStorage.getItem(STORAGE_KEY));
    } catch {
      return restoreStudent(null);
    }
  });
  const [view, setView] = useState<View>("discover");
  const [reunion, setReunion] = useState<NewLobby>();
  const [modal, setModal] = useState<Modal>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | "All lunches">(
    "All lunches",
  );
  const [query, setQuery] = useState("");
  const [searchDay, setDay] = useState(dateKey);
  const [choosingDate, setChoosingDate] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [weeklyFirst, setWeeklyFirst] = useState(false);
  const [mood, setMood] = useState<Mood>();
  const [passed, setPassed] = useState<string[]>([]);
  const [expand, setExpand] = useState<"map" | "people">();
  const [returnToInvite, setReturnToInvite] = useState(false);
  const [detailView, setDetailView] = useState<"Overview" | "Chat" | "Invite" | "Manage">("Overview");
  const [regularOnly, setRegularOnly] = useState(false);
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [seatsOnly, setSeatsOnly] = useState(false);
  const [sort, setSort] = useState("default");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [phonePreview, setPhonePreview] = usePhonePreview();
  const closePhonePreview = useCallback(() => setPhonePreview(false), []);
  const [inviteCode, setInviteCode] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [rating, setRating] = useState(0);
  const [feedbackError, setFeedbackError] = useState("");
  const [lunchTab, setLunchTab] = useState<"all" | "mine">("all");
  const [hostingOnly, setHostingOnly] = useState(false);
  const [reportText, setReportText] = useState("");
  const storageWarning = useRef(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const activeMensa = userMensa(state.preferences);
  const venue = mensaInfo(activeMensa);
  const today = dateKey();
  const browsing = view === "lunches" && lunchTab === "all";
  // After service, and at weekends, For you looks ahead to the next Mensa day.
  const forYouDay = lunchDayOver() ? nextOpenDay(today) : today;
  const day = browsing ? searchDay : forYouDay;
  const availability = lunchHours(state, day);
  const selected = state.lobbies.find((lobby) => lobby.id === selectedId);
  const rooms = useRooms(state, setState, modal === "detail" ? selected : undefined, message => toast(message), modal === "friends");
  useEffect(() => {
    if (modal === "detail" && !selected) setModal(null);
  }, [modal, selected]);
  useEffect(() => {
    const offer = rooms.offered;
    if (offer && state.user) toast("Seat offered · " + offer.title, {
      action: { label: "View", onClick: () => openDetails(offer) },
    });
  }, [rooms.offered?.id]);
  const myLunches = state.lobbies.filter((lobby) =>
    lobby.members.some((member) => member.id === state.user?.id),
  );
  const upcoming = myLunches
    .filter((lobby) => !ended(lobby))
    .sort((first, second) =>
      `${first.date}${first.time}`.localeCompare(
        `${second.date}${second.time}`,
      ),
    );
  const pastMates = getPastLunchMates(state.lobbies, state.user?.id ?? DEMO_USER.id, today);
  const friends = pastMates.filter(({ id }) => state.friends.includes(id));
  const otherPastMates = pastMates.filter(({ id }) => !state.friends.includes(id));
  const isFiltered = Boolean(query.trim()) || (
    browsing ? regularOnly || friendsOnly || seatsOnly || category !== "All lunches" || (availability !== null && !Array.isArray(availability))
      : view === "lunches" && hostingOnly
  );

  useEffect(() => {
    try {
      if (isPresentation()) return;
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
      if (!isPresentation() && event.key === STORAGE_KEY) setState(restoreStudent(event.newValue));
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

  useEffect(() => {
    function followHistory() {
      setView("discover");
      setModal(null);
      setMobileMenu(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", followHistory);
    return () => window.removeEventListener("hashchange", followHistory);
  }, []);

  function navigate(next: View) {
    setChoosingDate(false);
    if (view !== next) setQuery("");
    if (next === "discover" && (!round.pick || day !== today)) setPassed([]);
    if (next === "lunches" && view !== "lunches") setDay(forYouDay);
    setView(next);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openCreate() {
    setReunion(undefined);
    setModal("create");
  }
  function openDetails(lobby: Lobby, reveal?: "map" | "people") {
    setExpand(reveal);
    setDetailView("Overview");
    setSelectedId(lobby.id);
    setModal("detail");
  }
  function openChat(lobby: Lobby) {
    openDetails(lobby);
    setDetailView("Chat");
    if (campusNow() < lunchEnd(lobby)) void rooms.connect(lobby);
  }
  function showSign(lobby: Lobby) {
    toast.dismiss();
    setSelectedId(lobby.id);
    setModal("sign");
  }
  function enterDemo(preferences: Preferences) {
    const code = !state.user ? new URLSearchParams(window.location.search).get("invite") : null;
    setInviteCode(code ?? "");
    setInviteError("");
    setModal(code ? "invite" : null);
    setRegistering(false);
    setDay(today);
    setSort("default");
    setPassed([]);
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
  async function answerInvite(invite: FriendInvite, accept: boolean, regular = false) {
    const friend = friends.find(friend => friend.id === invite.friendId);
    if (!friend) return;
    try {
      if (!await rooms.book({ ...state, ...respondInvite(state.lobbies, state.invitations, invite, friend, accept, regular) })) return;
      toast.success(`${friend.name} ${accept ? "joined the table" : "declined the invitation"}.`);
    } catch (issue) {
      toast.error((issue as Error).message);
    }
  }
  function chooseDay(date: string) {
    if (!isOpenDay(date)) {
      date = nextOpenDay(date);
      toast("Mensas are closed at weekends. Showing " + friendlyDate(date) + ".");
    }
    setDay(date);
    setChoosingDate(false);
    setPassed([]);
  }
  function editHours(weekly = false) {
    setWeeklyFirst(weekly);
    setModal("hours");
  }
  function saveHours(weeklyHours: WeeklyHours, appliedDays: number[]) {
    setState(current => withWeeklyBreaks(current, weeklyHours, appliedDays));
    setPassed([]);
    setModal(null);
    toast.success(Object.keys(weeklyHours).length ? "Weekly hours saved." : "Weekly hours cleared.");
  }
  function switchMensa(mensa: Mensa) {
    setState((current) => ({
      ...current,
      preferences: current.preferences
        ? { ...current.preferences, mensa }
        : { languages: [], topics: [], interests: [], mensa },
    }));
    setPassed([]);
    setModal(null);
    setQuery("");
    setCategory("All lunches");
    setRegularOnly(false);
    setFriendsOnly(false);
    toast.success(`Switched to ${mensa}.`);
  }
  function setBreak(value: TimeWindow | null) {
    setState(current => withDayBreak(current, day, value));
    setPassed([]);
    setModal(null);
  }
  function clearDiscoveryFilters() {
    setQuery("");
    setSeatsOnly(false);
    setRegularOnly(false);
    setFriendsOnly(false);
    setCategory("All lunches");
    setHostingOnly(false);
    if (browsing) {
      setSort("default");
      if (!state.timetable[day]) setBreak(null);
    }
  }
  function browse() {
    setSort("default");
    setQuery("");
    setCategory("All lunches");
    setSeatsOnly(false);
    setRegularOnly(false);
    setFriendsOnly(false);
    setHostingOnly(false);
    setFiltersOpen(false);
    setLunchTab("all");
    navigate("lunches");
  }
  function showLunchTab(tab: "all" | "mine") {
    setLunchTab(tab);
    setQuery("");
    setHostingOnly(false);
    setFiltersOpen(false);
    if (tab === "all") setDay(forYouDay);
  }
  function pass() {
    if (!round.pick) return;
    setPassed([...passed, round.pick.lobby.id]);
    if (passed.length + 1 >= round.total) browse();
  }
  function undoPass() {
    setPassed(passed.slice(0, -1));
    setQuery("");
    setView("discover");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function join(lobby: Lobby, code?: string, regular = false) {
    if (!state.user) return;
    if (ended(lobby)) return void toast.error("This lunch has ended.");
    try {
      const lobbies = joinSeries(state.lobbies, lobby, state.user, regular, shared(lobby) ? lobby.inviteCode : code);
      if (!await rooms.book({ ...state, lobbies })) return;
      openDetails(lobby);
    } catch (issue) {
      toast.error((issue as Error).message);
    }
  }
  async function submitLunch(input: NewLobby, frequency: Frequency, original?: Lobby) {
    if (!state.user) return;
    const created = original ? [updateLobby(original, input, state.user)] :
      createSeries(state.lobbies, input, state.user, frequency);
    const lunch = created[0];
    if (original) {
      assertTableFree(state.lobbies, lunch);
      if (original.date !== lunch.date || original.time !== lunch.time)
        assertNoOverlap(state.lobbies, lunch, lunch.members.map(({ id }) => id));
    }
    if (original && shared(original)) {
      if (!await rooms.run({ op: "edit", code: original.inviteCode, lunch })) return;
    } else setState((current) => ({
      ...current,
      lobbies: original
        ? current.lobbies.map((item) => item.id === lunch.id ? lunch : item)
        : [...created, ...current.lobbies],
    }));
    openDetails(lunch);
    chooseDay(lunch.date);
    setCategory("All lunches");
    setQuery("");
    setSeatsOnly(false);
  }
  async function endBookings(lunches: Lobby[], cancel: boolean) {
    if (!state.user) return;
    if (!await rooms.depart(lunches)) return;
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
        rooms.url || lobby.inviteCode,
      );
      toast.success(rooms.url ? "Invite link copied." : "Code copied.");
    } catch {
      toast.error(
        "Clipboard access is unavailable. Copy the invite code below instead.",
      );
    }
  }
  function exportCalendar(lunches: Lobby[]) {
    const text = calendarFile(lunches, alarmMinutes(state));
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/calendar;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = lunches.length > 1 ? "lunchlink-series.ics" : "lunchlink-lunch.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Your calendar invite is ready.");
  }
  async function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = inviteCode.trim().toUpperCase();
    if (code.startsWith("LL-R-")) {
      const room = await rooms.run({ op: "get", code });
      if (room && ended(room.lunch)) return setInviteError("This lunch has ended.");
      if (room) {
        window.history.replaceState(null, "", isPresentation() ? "?demo=1" : window.location.pathname);
        openDetails(room.lunch);
      } else setInviteError("Check the code and make sure you’re on the same Wi-Fi.");
      return;
    }
    const lobby = state.lobbies.find(
      (item) => item.inviteCode === inviteCode.trim().toUpperCase(),
    );
    if (!lobby) {
      setInviteError(
        "That invite was not found on this device. Check the code with your host.",
      );
      return;
    }
    if (ended(lobby)) return setInviteError("This lunch has ended.");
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
    { ...(state.preferences ?? { languages: [], topics: [] }), mood },
    state.user?.id ?? DEMO_USER.id,
    { friends: state.friends, variety: state.variety },
  );
  const hungry = useHungry(state, matches, rooms, modal === "hungry", openDetails, title =>
    toast("Open seat · " + title, { action: { label: "View", onClick: () => setModal("hungry") } }));
  const matchesById = new Map(matches.map((match) => [match.lobby.id, match]));
  let visibleLobbies = state.lobbies.filter(
    (lobby) =>
      lobby.visibility === "public" ||
      lobby.members.some((member) => member.id === state.user?.id),
  );
  if (browsing) {
    if (sort === "recommended") visibleLobbies = matches.map((match) => match.lobby);
    if (sort === "default") visibleLobbies = browseOrder(visibleLobbies, matches, passed);
    visibleLobbies = visibleLobbies.filter(
      (lobby) =>
        lobby.location === activeMensa &&
        lobby.date === day && !ended(lobby) &&
        (category === "All lunches" || lobby.category === category) &&
        fitsHours(lobby, availability) &&
        (!regularOnly || lobby.series) &&
        (!friendsOnly || lobby.members.some(member => state.friends.includes(member.id))) &&
        (!seatsOnly || (!lobby.reserved && lobby.members.length < lobby.capacity)),
    );
  }
  if (view === "lunches" && !browsing)
    visibleLobbies = [...rooms.waiting, ...upcoming].filter((lobby) =>
      !hostingOnly || lobby.host.id === state.user?.id);
  const search = query.trim().toLowerCase();
  function matchesSearch(lobby: Lobby) {
    return `${lobby.title} ${lobby.description} ${lobby.category} ${blindPreview(lobby, state.blind) ? "" : lobby.host.name} ${lobby.location} ${(lobby.tags ?? []).join(" ")}`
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
  if (browsing) {
    const yours = (lobby: Lobby) => lobby.members.some(member => member.id === state.user?.id);
    visibleLobbies = [...visibleLobbies.filter(yours), ...visibleLobbies.filter(lobby => !yours(lobby))];
  }
  const round = lunchRound(matches, day, availability, passed);
  const booking = upcoming.find(lobby =>
    lobby.location === activeMensa &&
    lobby.date === day &&
    fitsHours(lobby, availability),
  );
  const featured = booking ?? round.pick?.lobby;
  const alternative = availability && !Array.isArray(availability) && !featured ?
    nearestOpening(matches.map(({ lobby }) => lobby).filter(lobby => !passed.includes(lobby.id)), availability) : undefined;
  const titles = {
    discover: "For you",
    lunches: "Lunches",
    chat: "Chat",
  };
  const filterCount = browsing ? [regularOnly, friendsOnly, seatsOnly, category !== "All lunches"].filter(Boolean).length : Number(hostingOnly);
  const chats = upcoming.filter(lobby => campusNow() < chatEnd(lobby));
  const hasPlans = rooms.waiting.length + upcoming.length > 0;
  const pastLunches = myLunches.filter(lobby => ended(lobby))
    .sort((first, second) => `${second.date}${second.time}`.localeCompare(`${first.date}${first.time}`));
  const isJoined = selected?.members.some(
    (member) => member.id === state.user?.id,
  );
  const remaining = selected ? seriesFrom(state.lobbies, selected) : [];
  const bookedDates = remaining.filter(lunch => lunch.members.some(m => m.id === state.user?.id));
  const isHost = selected?.host.id === state.user?.id;
  const isPast = Boolean(selected && ended(selected));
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
    if (modal === "create" || modal === "edit") toast.dismiss();
    if (modal) popupRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [modal, selected, isJoined, isHost, showingSign, detailView, weeklyFirst]);
  const proposals = pilotSummary(state);
  const modalTitles: Record<Exclude<Modal, null>, string> = {
    create: reunion ? "Plan a reunion" : "Create a lunch",
    edit: "Edit your lunch",
    detail: selected?.title ?? "Lunch details",
    sign: "Table sign",
    invite: "Enter invite code",
    pilot: "Small tables. A big hello.",
    feedback: "How was your lunch break?",
    notifications: "A little campus catch-up.",
    profile: "Your profile",
    history: "Lunch history",
    streak: "Your streak",
    friends: "Your friends",
    matching: "Matching preferences",
    hungry: "I’m hungry",
    autopilot: "LunchLink Autopilot",
    roulette: "Lunch Roulette",
    explore: "Explore lunches",
    hours: weeklyFirst ? "Schedule settings" : "When are you free?",
    cancel: "Cancel this lunch?",
    leave: "Leave this lunch?",
    report: "Keep our tables welcoming.",
  };
  const modalDescriptions: Record<Exclude<Modal, null>, string> = {
    create: reunion ? `${reunion.location} · Starts invite-only. Invite people after creating the lunch.` : venue.name,
    edit: "Changes apply to this lunch date.",
    detail: selected
      ? `${friendlyDate(selected.date)} · ${selected.time} · ${selected.location}`
      : "Details for this lunch.",
    sign: "Show this sign to help your group find you.",
    invite: "Enter the code your host shared with you.",
    pilot: `Small-group lunches at ${venue.name}.`,
    feedback: "Share feedback about this prototype.",
    notifications: "Updates and upcoming lunch plans.",
    profile: "Demo student account",
    history: "Look back at your semester and the people you’ve met.",
    streak: "Meet someone new each week to build your streak.",
    matching: "Adjust your suggestions without changing your lunch hours.",
    hungry: "Last-minute lunches at " + activeMensa + ".",
    autopilot: "Your weekly plan at " + activeMensa + ".",
    roulette: "Meet two people who are free at the same time.",
    explore: "Choose how to find your next lunch.",
    hours: weeklyFirst ? "Set your usual lunch breaks or import a timetable." : friendlyDate(day) + " · Lunch takes 45 minutes.",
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
            availability={lunchHours(state, today)}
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
            Discover a small, welcoming lunch group at your campus Mensa, or
            invite others to your own table.
          </p>
          <button
            className="button primary"
            onClick={() => enterDemo(state.preferences ?? { languages: [], topics: [], interests: [] })}
          >
            Continue as a demo student <ArrowRight size={17} />
          </button>
          <button className="text-button register-link" onClick={() => setRegistering(true)}>
            Register with my preferences
          </button>
          <a className="text-button" href="?demo=1">Start presentation · 11:55</a>
          <p className="demo-landing-note">
            Student project prototype. Try fictional lunches without a TUM
            account or password. Shared lunches use the demo server.
          </p>
        </div>
        <img src="/lunch-friends.jpg" alt="Friends around a shared lunch table" fetchPriority="high" />
      </main>
    );
  }

  const weeks = recap(state).streak.current;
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
        {venue.campus}<span className="pilot-mini">DEMO</span>
      </div>
      <nav className="main-nav">
        <span className="nav-caption">A PLACE AT THE TABLE</span>
        <button
          className={view === "discover" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("discover")}
        >
          <Compass size={19} />
          For you
        </button>
        <button className={view === "lunches" ? "nav-item active" : "nav-item"} onClick={browse}>
          <CalendarDays size={19} />
          Lunches
          {upcoming.length > 0 && (
            <span className="nav-count">{upcoming.length}</span>
          )}
        </button>
        <button
          className="nav-item"
          onClick={() => {
            setMobileMenu(false);
            setReturnToInvite(false);
            setModal("friends");
          }}
        >
          <Users size={19} />
          Friends
        </button>
        <button className={view === "chat" ? "nav-item active" : "nav-item"} onClick={() => navigate("chat")}>
          <MessagesSquare size={19} />
          Chat
        </button>
        <span className="nav-caption second-caption">AROUND CAMPUS</span>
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
              {isPresentation() ? <button className="demo-reset" onClick={() => location.replace("?demo=1")}><Undo2 size={15}/> Reset demo · 11:55</button> : <span className="topbar-label">{view === "discover" ? "LunchLink · Campus demo" : venue.name}</span>}
              {!isPresentation() && <button className="mobile-brand" onClick={() => navigate("discover")}>lunchlink.</button>}
            </div>
            <div className="topbar-actions">
              {view === "discover" && <>
                <MensaSelector selected={activeMensa} onSelect={switchMensa}/>
                <span className="topbar-divider"/>
              </>}
              {weeks > 0 && <button className="streak-link" aria-label={`Lunch streak, ${weeks} ${weeks === 1 ? "week" : "weeks"}`}
                onClick={() => setModal("streak")}>
                <Flame size={18}/>{weeks}
              </button>}
              {!inPhoneFrame && <button
                className="icon-button phone-toggle"
                aria-label="Preview on a phone"
                title="Preview on a phone"
                onClick={() => setPhonePreview(true)}
              >
                <Smartphone size={19} />
              </button>}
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
          <main className={`main-content lunch-page view-${view}`}>
            <div className="page-heading">
              <h1>{titles[view]}<span>.</span></h1>
              <div className="lunch-actions">
                {view === "discover" && <button className="invite-action" aria-label="Enter invite code"
                  onClick={() => { setInviteError(""); setInviteCode(""); setModal("invite"); }}>
                  <LockKeyhole size={15}/><span>Invite code</span><span className="short-code">Code</span>
                </button>}
                <button className="button secondary host-lunch" aria-label="Create lunch" onClick={openCreate}>
                  <Plus size={17}/> Create<span> lunch</span>
                </button>
              </div>
            </div>
            {view === "lunches" && (
              <div className="view-tabs lunch-tabs" role="group" aria-label="Which lunches">
                {([["all", "All lunches"], ["mine", "My lunches"]] as const).map(([value, label]) => (
                  <button key={value} className={lunchTab === value ? "selected" : ""}
                    onClick={() => showLunchTab(value)} aria-pressed={lunchTab === value}>
                    {label}{value === "mine" && upcoming.length > 0 && ` · ${upcoming.length}`}
                  </button>
                ))}
              </div>
            )}
            {(view === "discover" || browsing) && (
              <div className={"discovery-tools" + (view === "discover" && !choosingDate ? " compact-tools" : "")}>
                {browsing && (choosingDate ? (
                  <input aria-label="Lunch date" type="date" min={today} defaultValue={day} autoFocus
                    onChange={event => {
                      if (event.target.value && event.target.validity.valid) chooseDay(event.target.value);
                    }} />
                ) : (
                  <label>
                    <CalendarDays size={16}/>
                    <select aria-label="Lunch day" value={day} onChange={e =>
                      e.target.value === "custom" ? setChoosingDate(true) : chooseDay(e.target.value)}>
                      {lunchDates(state.timetable, day).map(date =>
                        <option key={date} value={date}>{friendlyDate(date)}</option>)}
                      <option value="custom">Pick a date</option>
                    </select>
                  </label>
                ))}
                {choosingDate ? (
                  <button onClick={() => setChoosingDate(false)}>Cancel</button>
                ) : (
                  <button onClick={() => editHours()} aria-label="Lunch hours">
                    <Clock3 size={16}/>
                    {view === "discover" && <span className="today-label">Today · </span>}{hoursLabel(availability)}
                    <ChevronDown size={14}/>
                  </button>
                )}
                {view === "discover" && <button aria-label="Explore lunches" onClick={() => setModal("explore")}>
                  <Compass size={16}/>Explore
                </button>}
                {browsing && (
                  <button className="back-picks" onClick={passed.length && !booking ? undoPass : () => navigate("discover")}>
                    {passed.length && !booking ? <><Undo2 size={15}/> Undo pass</> : <><Sparkles size={15}/> For you</>}
                  </button>
                )}
              </div>
            )}
            {view === "discover" ? (
              <Discover
                afterHours={lunchDayOver()}
                weekend={!isOpenDay(today)}
                hours={availability}
                next={upcoming[0]}
                booking={booking}
                pick={round.pick}
                total={round.total}
                passed={passed.length}
                blind={!!state.blind && !booking}
                faces={lunch => !blindPreview(lunch, state.blind) && <AvatarStack members={lunch.members}/>}
                alternative={alternative}
                onPass={pass}
                onUndo={undoPass}
                onSearch={browse}
                onMyLunches={() => { browse(); setLunchTab("mine"); }}
                onPreferences={() => setRegistering(true)}
                onAdjust={lunch => setBreak({ start: lunch.time, end: timeEnd(lunch.time) })}
                onOpen={openDetails}
                onJoin={lunch => join(lunch)}
              />
            ) : view === "chat" ? (
              <ChatList lunches={chats} onOpen={openChat} onBrowse={browse}/>
            ) : (
              <section className="lobby-board" aria-label="Lunches">
                {view === "lunches" && !browsing && proposals && <button className="button secondary" onClick={() => setModal("autopilot")}>Autopilot · {proposals}</button>}
                {(browsing || hasPlans) && <>
                <div className="search-toolbar">
                  <div className="search-field">
                    <Search size={17} />
                    <input
                      type="search"
                      aria-label="Search lunches"
                      placeholder="Topic, lunch or host"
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
                  {view === "lunches" && (
                    <button
                      className={`filter-button ${filtersOpen || filterCount ? "selected" : ""}`}
                      onClick={() => setFiltersOpen(!filtersOpen)}
                      aria-expanded={filtersOpen}
                    >
                      <SlidersHorizontal size={16} /> Filters
                      {filterCount > 0 && <b>{filterCount}</b>}
                    </button>
                  )}
                </div>
                {filtersOpen && !browsing && (
                  <div className="browse-filters">
                    <label><input type="checkbox" checked={hostingOnly}
                      onChange={event => setHostingOnly(event.target.checked)} /> I'm hosting</label>
                    {filterCount > 0 && <button className="text-button" onClick={clearDiscoveryFilters}>Clear filters</button>}
                  </div>
                )}
                {filtersOpen && browsing && (
                  <div className="browse-filters">
                    <select aria-label="Topic" value={category}
                      onChange={event => setCategory(event.target.value as typeof category)}>
                      <option value="All lunches">All topics</option>
                      {CATEGORIES.map(topic => <option key={topic}>{topic}</option>)}
                    </select>
                    <label><input type="checkbox" checked={seatsOnly}
                      onChange={event => setSeatsOnly(event.target.checked)} /> Open seats</label>
                    <label><input type="checkbox" checked={regularOnly}
                      onChange={event => setRegularOnly(event.target.checked)} /> Regular lunches</label>
                    {!state.blind && <label><input type="checkbox" checked={friendsOnly}
                      onChange={event => setFriendsOnly(event.target.checked)} /> Friends going</label>}
                    {filterCount > 0 && <button className="text-button" onClick={clearDiscoveryFilters}>Clear filters</button>}
                  </div>
                )}
                <div className="results-heading">
                  <span>
                    <b>{visibleLobbies.length}</b> {visibleLobbies.length === 1 ? "lunch" : "lunches"}
                  </span>
                  {browsing && <label className="sort-select">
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
                  </label>}
                </div>
                </>}
                {visibleLobbies.length > 0 ? (
                  <div className="lobby-grid">
                    {visibleLobbies.map((lobby) => (
                      <LobbyCard
                        key={lobby.id}
                        lobby={lobby}
                        user={state.user}
                        blind={blindPreview(lobby, state.blind)}
                        match={browsing && !state.blind ? matchesById.get(lobby.id) : undefined}
                        onOpen={() => openDetails(lobby)}
                        onLeave={() => { openDetails(lobby); setModal(lobby.host.id === state.user?.id ? "cancel" : "leave"); }}
                        conflict={hasOverlap(state.lobbies, lobby, [DEMO_USER.id])}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={browsing ? Soup : CalendarDays}
                    title={isFiltered ? "No lunches match these filters" : browsing ? "No lunches here yet" : "No upcoming lunches"}
                  >
                    {!browsing ? "Join an open table or start a lunch of your own." :
                      friendsOnly && !friends.length ? "Add past lunch-mates in Friends to see their plans." :
                      "Try a different day or start a lunch of your own."}
                    <span className="empty-actions">
                      {isFiltered && <button className="button secondary" onClick={clearDiscoveryFilters}>Clear filters</button>}
                      {!browsing ? (
                        <button className="button primary" onClick={() => showLunchTab("all")}>Browse lunches</button>
                      ) : (
                        <button className="button primary" onClick={openCreate}>Create lunch</button>
                      )}
                    </span>
                  </EmptyState>
                )}
              </section>
            )}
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
            <div className={showingSign || modal === "profile" ? "sr-only" : modal === "explore" ? "dialog-heading explore-heading" : "dialog-heading"}>
              <span className="dialog-kicker" aria-live="polite">
                {modal === "detail" && selected ? (
                  isPast ? "PAST LUNCH" : isJoined ? (
                    bookedDates.length > 1 ? `YOU’RE GOING · ${bookedDates.length} DATES` : "YOU’RE GOING"
                  ) : [selected.category, selected.mood].filter(Boolean).join(" · ")
                ) : "LUNCHLINK CAMPUS CLUB"}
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
                reunion={reunion}
                location={reunion?.location ?? activeMensa}
                initialDate={view === "discover" || browsing ? day : today}
                initialTopic={browsing && category !== "All lunches" ? category : state.preferences?.topics[0]}
                windowFor={date => lunchHours(state, date)}
                defaultLanguage={state.preferences?.languages[0]}
                onSubmit={submitLunch}
              />
            )}
            {modal === "edit" && selected && isHost && !isPast && (
              <LunchForm
                key={selected.id}
                lunch={selected}
                windowFor={date => lunchHours(state, date)}
                lobbies={state.lobbies}
                onSubmit={(input, frequency) => submitLunch(input, frequency, selected)}
              />
            )}
            {modal === "detail" && selected && (
              <div className="lobby-detail">
                {isJoined && !isPast && (
                  <div className="booking-nav" role="group" aria-label="Lunch details">
                    {(["Overview", "Chat", "Invite", "Manage"] as const).map(tab => (
                      <button key={tab} aria-pressed={tab === detailView} onClick={() => { setExpand(undefined); setDetailView(tab);
                        if (tab === "Chat" && !rooms.reply && campusNow() < chatEnd(selected)) void rooms.connect(selected); }}>
                        {tab}
                      </button>
                    ))}
                  </div>
                )}
                {(detailView === "Overview" || !isJoined || isPast) && (
                  <>
                    {!isPast && (
                      <div className="meeting-spot">
                        <MapPin size={20} aria-hidden="true"/>
                        <div>
                          <strong>Meet by the {lunchMeeting(selected).name.toLowerCase()} · {mensaInfo(selected.location).floor}</strong>
                          <p>{lunchMeeting(selected).directions}</p>
                        </div>
                      </div>
                    )}
                    {isJoined && !isPast && (
                      <>
                        <Meetup lunch={selected} onSign={() => showSign(selected)} />
                        <fieldset className="arrival-controls">
                          <legend>Share your arrival</legend>
                          <div>
                            {arrivals.map(status => {
                              const active = rooms.reply?.statuses.you === status;
                              return <button key={status} aria-pressed={active}
                                onClick={() => rooms.act(selected, { op: "arrival", status: active ? "" : status })}>
                                {active && <Check size={14} aria-hidden="true"/>}{status}
                              </button>;
                            })}
                          </div>
                        </fieldset>
                        {rooms.error && <p role="status" className="muted-note">{rooms.error}</p>}
                        <LunchDNA lunch={selected} state={state}/>
                      </>
                    )}
                    {!isJoined && rooms.error && <p role="status" className="muted-note">{rooms.error}</p>}
                    {blindPreview(selected, state.blind) ? (
                      <div className="lunch-group">
                        <Users size={20}/>
                        <span><strong>Meet your group after joining</strong>
                          <small>{selected.members.length} of {selected.capacity} going · {selected.languages.join(", ")}</small>
                        </span>
                      </div>
                    ) : isPast && isJoined ? (
                      <section className="detail-members">
                        <button className="button secondary full-width" onClick={() => {
                                                setReunion(reunionDraft(state, selected));
                          setModal("create");
                        }}><CalendarPlus size={17}/> Plan a reunion</button>
                        <details className="personal-note">
                          <summary>{state.lunchNotes?.[selected.id] ? "My note" : "Add a note"}</summary>
                          <p>Only on this device. Anyone using this demo profile can see it.</p>
                          <textarea aria-label="My lunch note" rows={3} maxLength={400}
                            placeholder="What would you like to pick up next time?"
                            value={state.lunchNotes?.[selected.id] ?? ""}
                            onChange={event => {
                              const value = event.currentTarget.value;
                              setState(current => withLunchNote(current, selected.id, value));
                            }}/>
                          {!!state.lunchNotes?.[selected.id] && <button className="text-button" onClick={() =>
                            setState(current => withLunchNote(current, selected.id, ""))}>Delete note</button>}
                        </details>
                        <h3>Keep in touch</h3>
                        <FriendRows members={selected.members.filter(({ id }) => id !== state.user?.id)}
                          friends={state.friends} onToggle={changeFriend} />
                      </section>
                    ) : (
                      <details className="group-names lunch-roster" open={expand === "people"}>
                        <summary className="lunch-group">
                          <AvatarStack members={selected.members}/>
                          <span>
                            <strong>{isHost ? "You’re hosting" : `Hosted by ${selected.host.name}`}</strong>
                            <small>{selected.members.length} of {selected.capacity} going · {isJoined ? "View arrivals" : selected.languages.join(", ")}</small>
                          </span>
                          <ChevronDown size={16} aria-hidden="true"/>
                        </summary>
                        <div className={isJoined ? "member-list arrival-roster" : "member-list"}>
                          {selected.members.map(member => (
                            <div key={member.id}>
                              <Avatar member={member}/>
                              <span>{member.id === state.user?.id ? "You" : member.name}</span>
                              {isJoined && rooms.reply?.statuses[member.id] && <small>{rooms.reply.statuses[member.id]}</small>}
                            </div>
                          ))}
                        </div>
                        {isJoined && <>
                          <p className="lunch-note">{selected.category} · {selected.visibility === "private" ? "Invite only" : "Open table"} · {selected.languages.join(", ")}</p>
                          {!!selected.tags?.length && <p className="lunch-note">Interests: {selected.tags.join(", ")}</p>}
                          {selected.description && <p className="lunch-note">{selected.description}</p>}
                        </>}
                      </details>
                    )}
                    {isJoined && !isPast && (
                      <button className="button secondary full-width leave-button" onClick={() => setModal(isHost ? "cancel" : "leave")}>
                        {isHost ? "Cancel lunch" : "Leave lunch"}
                      </button>
                    )}
                    {!isJoined && selected.newcomers && <p className="welcome-note">First time? You’ll be warmly welcomed. This table saves a seat for new faces.</p>}
                    {!isJoined && selected.description && <p className="lunch-note">{selected.description}</p>}
                    {!isJoined && !!selected.tags?.length && (
                      <p className="muted-note">Interests: {selected.tags.join(", ")}</p>
                    )}
                    {!isJoined && !isPast && (selected.waitlist || selected.reserved || selected.members.length >= selected.capacity) && (
                      <div className="explore-options">
                        {selected.waitlist ? <>
                          <strong role="status">{selected.waitlist.offered ? "A seat is yours if you want it." :
                            "You’re #" + selected.waitlist.position + " on the waitlist."}</strong>
                          {selected.waitlist.offered && <button className="button primary full-width" disabled={conflict}
                            onClick={() => join(selected)}>{conflict ? "You have lunch that day" : "Accept seat"}</button>}
                          <button className="button secondary full-width" onClick={() => rooms.act(selected, { op: "withdraw" })}>
                            {selected.waitlist.offered ? "Decline seat" : "Leave waitlist"}
                          </button>
                          {canRelease(selected) && <button className="text-button" onClick={() => rooms.act(selected, { op: "release" })}>
                            Simulate a cancellation
                          </button>}
                        </> : <>
                          <p>Full for now. We’ll offer seats in order under My lunches.</p>
                          <button className="button primary full-width" disabled={conflict}
                            onClick={() => rooms.act(selected, { op: "wait" })}>{conflict ? "You have lunch that day" : "Join waitlist"}</button>
                        </>}
                      </div>
                    )}
                    {!isJoined && !isPast && !selected.waitlist && !selected.reserved && selected.members.length < selected.capacity && (
                      <>
                        {!conflict && selected.capacity - selected.members.length >= 2 &&
                          <BringFriend key={selected.id} state={state} lunch={selected} code={shared(selected) ? selected.inviteCode : inviteCode}
                            onJoined={async next => { if (await rooms.book(next)) openDetails(selected); }}/>}
                        {selected.series && <SeriesSummary lunches={remaining}/>}
                        <div className="join-choices">
                          {remaining.length > 1 && (
                            <button className="button secondary full-width"
                              disabled={conflict || selected.members.length >= selected.capacity}
                              onClick={() => join(selected, inviteCode, true)}>
                              <CalendarDays size={16} /> Join all {remaining.length} dates
                            </button>
                          )}
                          <button
                            className="button primary full-width"
                            disabled={conflict || selected.members.length >= selected.capacity}
                            onClick={() => join(selected, inviteCode)}
                          >
                            {conflict ? "You have lunch that day" : selected.members.length >= selected.capacity ? (
                              "This table is full"
                            ) : (
                              <>
                                {remaining.length > 1 ? "Join this date only" : "Join lunch"}
                                <ArrowRight size={17} />
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
                {isJoined && !isPast && detailView === "Chat" && <Chat lunch={selected} rooms={rooms}/>}
                {isJoined && !isPast && detailView === "Invite" && (
                  <>
                    <InviteFriends lunch={selected} friends={friends} lobbies={state.lobbies}
                      invites={state.invitations} onInvite={inviteFriend} onOpenFriends={() => {
                        setReturnToInvite(true);
                        setModal("friends");
                      }} />
                    {canOffer(selected) && <button className="button secondary full-width"
                      onClick={() => rooms.act(selected, { op: "broadcast", selected: !rooms.reply?.broadcasting })}>
                      {rooms.reply?.broadcasting ? "Stop offering seats" : "Invite students free now"}
                    </button>}
                    <PlusOne key={selected.id} lunch={selected} rooms={rooms}/>
                    {rooms.url && !rooms.error ? <InviteQR url={rooms.url}/> :
                      <button className="button secondary full-width" onClick={() => rooms.connect(selected)}>
                        {rooms.error ? "Reconnect QR invite" : "Create QR invite"}
                      </button>}
                    <div className="invite-box">
                      <label htmlFor="share-code">Invite code</label>
                      <div>
                        <input id="share-code" value={selected.inviteCode} readOnly/>
                        <button className="button secondary" onClick={() => copyInvite(selected)}>
                          <Copy size={14} /> {rooms.url ? "Copy invite" : "Copy code"}
                        </button>
                      </div>
                      <small>{rooms.url ? "Share this date on the same Wi-Fi." : "Create a QR invite to share across devices."}</small>
                    </div>
                  </>
                )}
                {isJoined && !isPast && detailView === "Manage" && (
                  <>
                    {selected.series && (
                      <>
                        <SeriesSummary lunches={remaining} />
                        {!isHost && bookedDates.length < remaining.length && (
                          <button
                            className="button secondary full-width series-join"
                            onClick={() => join(selected, inviteCode, true)}
                          >
                            <CalendarDays size={16} /> {`Join remaining dates (${remaining.length - bookedDates.length})`}
                          </button>
                        )}
                      </>
                    )}
                    <div className="booking-actions">
                      <button
                        className="button secondary"
                        onClick={() => exportCalendar([selected])}
                      >
                        <CalendarPlus size={16} />
                        Add to calendar
                      </button>
                      {bookedDates.length > 1 && (
                        <button className="button secondary" onClick={() => exportCalendar(bookedDates)}>
                          <CalendarPlus size={16} /> Export {bookedDates.length} dates
                        </button>
                      )}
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
                    </div>
                  </>
                )}
                {(!isJoined || isPast || detailView === "Manage") && (
                  <button className="report-link" onClick={() => setModal("report")}>Report a concern</button>
                )}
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
                  Use a shared QR code or try the sample code{" "}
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
                  lunch groups, starting right here at {venue.name}.
                </p>
                <div className="about-rules">
                  <span>
                    <MapPin size={19} />
                    <span>
                      <strong>Campus meeting spot</strong>{venue.name}, {venue.address}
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
                <Reminders state={state} onChange={setState}/>
                <span className="notification-label">CAMPUS NOTES</span>
                <div className="notification-item">
                  <span className="notification-icon">
                    <Leaf size={20} />
                  </span>
                  <div>
                    <strong>Welcome to {venue.name}.</strong>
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
            {modal === "hours" && (
              <HoursEditor key={weeklyFirst ? "schedule" : day} onSettings={() => editHours(true)} matches={matches} hours={state.weeklyHours} onSave={saveHours}
                date={day} current={activeBreak(state, day)} onDay={setBreak} weeklyFirst={weeklyFirst}
                timetable={{ saved: state.timetable, onApply: changes => {
                  setState(current => withTimetable(current, changes));
                  chooseDay(changes && browsing ? Object.keys(changes).sort()[0] : day);
                  setModal(null);
                  toast.success(changes ? "Timetable breaks saved." : "Timetable cleared. Manual hours restored.");
                } }} />
            )}
            {modal === "hungry" && (
              <div className="explore-options">
                {hungry.lunch ? <>
                  <span>{hungry.label} · {friendlyDate(hungry.lunch.date)} at {hungry.lunch.time}</span>
                  <h3>{hungry.lunch.title}</h3>
                  <button className="button primary full-width" onClick={hungry.review}>View lunch <ArrowRight size={17}/></button>
                </> : <p>No open lunches fit right now. Try another break or host your own.</p>}
                <div>
                  <p>Free for a spontaneous lunch?</p>
                  <p className="hungry-copy">Keep LunchLink open for invitations. Your schedule stays private. You decide whether to join.</p>
                  {hungry.active ? <button className="button secondary full-width" onClick={() => hungry.watch(0)}>
                    Stop looking · {hungry.remaining} min left</button> :
                    <div className="time-watch">{[15,30,60].map(minutes =>
                      <button key={minutes} onClick={() => hungry.watch(minutes)}>{minutes} min</button>)}</div>}
                  {hungry.offline && <p role="status">Live invitations unavailable. Reconnecting…</p>}
                </div>
                <button className="text-button" onClick={() => setModal("explore")}>Back to Explore</button>
              </div>
            )}
            {modal === "autopilot" && <Autopilot state={state} onChange={setState} onHost={openCreate}
              onAccept={lunch => { chooseDay(lunch.date); void join(lunch); }}/> }
            {modal === "roulette" && <Roulette state={state} date={day} hours={availability}
              onCancel={() => setModal("explore")} onConfirm={lunch => {
                setState({ ...state, lobbies: [lunch, ...state.lobbies] });
                openDetails(lunch);
              }}/>}
            {modal === "explore" && (
              <div className="explore-menu">
                {exploreOptions.map(({ id, title, hint }) => {
                  const Icon = exploreIcons[id];
                  const badge = id === "autopilot" ? proposals : id === "hungry" && hungry.active ? hungry.remaining + " min left" : "";
                  return <button key={id} aria-label={title} aria-describedby={"explore-" + id} onClick={() => {
                    if (id !== "surprise") return setModal(id);
                    const extra = surprisePick(matches, day, availability, passed, featured?.id);
                    if (extra) openDetails(extra.lobby);
                    else toast("No new topics fit this break. Try another time.");
                  }}>
                    <Icon size={20}/>
                    <span>{title}{badge && <em> · {badge}</em>}<small id={"explore-" + id}>{hint}</small></span>
                    <ChevronRight size={17}/>
                  </button>;
                })}
              </div>
            )}
            {modal === "matching" && (
              <div className="explore-options">
                <div className="match-variety">
                  <strong>Familiarity</strong>
                  <input type="range" min={0} max={2} step={1} aria-label="Familiarity"
                    aria-valuetext={state.variety ?? "Balanced"} value={VARIETY.indexOf(state.variety ?? "Balanced")}
                    onChange={event => {
                      setPassed([]);
                      setState({ ...state, variety: VARIETY[event.target.valueAsNumber] });
                    }}/>
                  <div>{VARIETY.map(value => <button key={value} aria-pressed={value === (state.variety ?? "Balanced")}
                    onClick={() => { setPassed([]); setState({ ...state, variety: value }); }}>{value}</button>)}</div>
                  <p className="muted-note">{varietyHint[state.variety ?? "Balanced"]}</p>
                </div>
                <label className="blind-choice">
                  <input type="checkbox" checked={!!state.blind} onChange={event => {
                    setFriendsOnly(false);
                    setState({ ...state, blind: event.target.checked });
                  }}/>
                  <span><strong>Blind matching</strong><small>Hide names and photos until you join.</small></span>
                </label>
                <div>
                  <p className="muted-note">Choose a mood to put matching groups first.</p>
                  <div className="category-filters" role="group" aria-label="Social mood">
                  {[undefined, ...MOODS].map(value => (
                    <button className={value === mood ? "category-chip selected" : "category-chip"}
                      key={value ?? "any"} aria-pressed={mood === value} onClick={() => {
                        setMood(value); setPassed([]);
                      }}>{value ?? "Any mood"}</button>
                  ))}
                  </div>
                </div>
                <button className="button primary full-width" onClick={() => setModal(null)}>Show matches</button>
                <button className="text-button" onClick={() => setModal("explore")}>Back to Explore</button>
              </div>
            )}
            {modal === "friends" && (
              <div>
                {returnToInvite && selected && isJoined && !isPast && (
                  <button className="button secondary full-width" onClick={() => setModal("detail")}>
                    Back to invitations
                  </button>
                )}
                <FriendInbox friends={friends} lobbies={state.lobbies} invites={state.invitations}
                  onRespond={answerInvite} />
                <details className="group-names">
                  <summary>Lunch again?</summary>
                  <LunchAgain rooms={rooms} state={state} onChange={setState}/>
                </details>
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
            {modal === "streak" && <Streak state={state}/>}
            {modal === "history" && <>
              <Recap state={state}/>
              {pastLunches.length > 0 && (
                <section className="detail-members">
                  <h3>Past lunches</h3>
                  <ul className="friend-rows past-lunches">
                    {pastLunches.map(lobby => (
                      <li key={lobby.id}>
                        <span>{lobby.title}<small>{friendlyDate(lobby.date)} · {lobby.location}</small></span>
                        <button className="button secondary" aria-label={`Open ${lobby.title}`}
                          onClick={() => openDetails(lobby)}>Open</button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <button className="text-button" onClick={() => setModal("profile")}>Back to profile</button>
            </>}
            {modal === "profile" && (
              <div className="account-menu">
                <div className="account-identity">
                  <Avatar member={state.user}/>
                  <div><h3>{state.user.name}</h3><span>Informatics · Demo student</span></div>
                </div>
                <div className="profile-stats">
                  <span><b>{myLunches.length}</b>Lunch plans</span>
                  <span><b>{friends.length}</b>Friends</span>
                  <span><b>{myLunches.filter(l => l.host.id === state.user?.id).length}</b>Hosted</span>
                </div>
                <button onClick={() => { setModal(null); setRegistering(true); }}>
                  <SlidersHorizontal/> Edit preferences <ChevronRight/>
                </button>
                <button onClick={() => editHours(true)}>
                  <CalendarDays/> Schedule settings <ChevronRight/>
                </button>
                <button onClick={() => setModal("notifications")}>
                  <Bell/> Smart reminders <ChevronRight/>
                </button>
                <button onClick={() => setModal("history")}>
                  <Sparkles/> Lunch history <ChevronRight/>
                </button>
                <button onClick={() => location.assign(isPresentation() ? location.pathname : "?demo=1")}>
                  <Clock3/> {isPresentation() ? "Exit presentation" : "Start presentation · 11:55"} <ChevronRight/>
                </button>
                {!isPresentation() && <button className="account-exit" onClick={() => {
                  navigate("discover");
                  setState(current => ({ ...current, user: null }));
                  setModal(null);
                  toast("You have signed out of the demo.");
                }}><LogOut/> Sign out</button>}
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
      {phonePreview && <PhonePreview onClose={closePhonePreview}/>}
      {state.user && !isPresentation() && <ReminderWatch state={state} onOpen={openDetails}/>}
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          style: { fontFamily: "DM Sans Variable, sans-serif", borderRadius: "8px" },
        }}
      />
    </>
  );
}
