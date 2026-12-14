import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, MapPin } from "lucide-react";
import {
  CATEGORIES,
  interestChoices,
  LANGUAGES,
  MENSAS,
  MENSA_KINDS,
  dateKey,
  mensaInfo,
  normalizeInterests,
  normalizeLanguages,
  recommendLunches,
  userMensa,
  type Category,
  type Lobby,
  type Mensa,
  type Preferences,
  type LunchHours,
} from "./model";

function SearchableChips({
  selected,
  interests = false,
  searchLabel,
  groupLabel,
  emptyHint,
  showAllLabel,
  showFewerLabel,
  normalize,
  onChange,
}: {
  selected: string[];
  interests?: boolean;
  searchLabel: string;
  groupLabel: string;
  emptyHint: string;
  showAllLabel: string;
  showFewerLabel: string;
  normalize: (input: unknown) => string[];
  onChange: (values: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const term = query.trim().toLowerCase();
  const [category, setCategory] = useState<Category>("Tech & ideas");
  const suggestions = interests
    ? interestChoices(selected, term, expanded ? category : undefined)
    : [...new Set([...LANGUAGES, ...selected])].filter((name, index) =>
        term ? name.toLowerCase().includes(term) : expanded || index < 7 || selected.includes(name));
  const custom = normalize([query])[0];
  const canAdd = custom && (!suggestions.length ||
    (interests && !suggestions.some(item => item.toLowerCase() === custom.toLowerCase())));
  const options = canAdd ? [...suggestions, custom] : suggestions;

  function choose(name: string) {
    const chosen = selected.some((item) => item.toLowerCase() === name.toLowerCase());
    onChange(chosen
      ? selected.filter((item) => item.toLowerCase() !== name.toLowerCase())
      : normalize([...selected, name]));
    setQuery("");
  }

  return (
    <div className="preference-options">
      <input
        type="search"
        aria-label={searchLabel}
        placeholder={searchLabel}
        maxLength={45}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (options.length === 1) choose(options[0]);
          }
        }}
      />
      {interests && expanded && !term && (
        <select aria-label="Browse interests by topic" value={category}
          onChange={event => setCategory(event.target.value as Category)}>
          {CATEGORIES.map(topic => <option key={topic}>{topic}</option>)}
        </select>
      )}
      <div className="category-filters" role="group" aria-label={groupLabel}>
        {options.map((name) => {
          const picked = selected.some((item) => item.toLowerCase() === name.toLowerCase());
          return (
            <button
              key={name}
              type="button"
              className={picked ? "category-chip selected" : "category-chip"}
              aria-label={picked ? `Remove ${name}` : undefined}
              aria-pressed={picked}
              onClick={() => choose(name)}
            >
              {picked && <Check size={14} aria-hidden="true" />}
              {canAdd && name === custom ? `Add ${name}` : name}
            </button>
          );
        })}
      </div>
      {term && options.length === 0 && <p className="muted-note">{emptyHint}</p>}
      {!term && (
        <button
          type="button"
          className="text-button language-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? showFewerLabel : showAllLabel}
        </button>
      )}
    </div>
  );
}

export function LanguageOptions({ selected, onChange }: {
  selected: string[];
  onChange: (languages: string[]) => void;
}) {
  return (
    <SearchableChips
      selected={selected}
      searchLabel="Search or add a language"
      groupLabel="Languages"
      emptyHint="Enter a language name."
      showAllLabel="Show all languages"
      showFewerLabel="Show fewer languages"
      normalize={normalizeLanguages}
      onChange={onChange}
    />
  );
}

export function InterestOptions({ selected, onChange }: {
  selected: string[];
  onChange: (interests: string[]) => void;
}) {
  return (
    <SearchableChips
      selected={selected}
      interests
      searchLabel="Search or add an interest"
      groupLabel="Lunch interests"
      emptyHint="Enter an interest name."
      showAllLabel="Browse by topic"
      showFewerLabel="Back to suggestions"
      normalize={normalizeInterests}
      onChange={onChange}
    />
  );
}

function MensaOptions({ selected, onChange }: {
  selected: Mensa;
  onChange: (mensa: Mensa) => void;
}) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const shown = MENSAS.filter(venue => !term ||
    `${venue.name} ${venue.address} ${venue.campus}`.toLowerCase().includes(term));
  return (
    <div className="preference-options">
      <input type="search" aria-label="Search Mensas" placeholder="Search by name, street or area"
        value={query} onChange={event => setQuery(event.target.value)}/>
      {MENSA_KINDS.map(kind => {
        const venues = shown.filter(venue => venue.kind === kind);
        return venues.length > 0 && (
          <div key={kind} className="mensa-options" role="radiogroup" aria-label={kind === "Mensa" ? "Mensas" : "StuBistroMensas"}>
            <h2>{kind === "Mensa" ? "Mensas" : "StuBistroMensas"}</h2>
            {venues.map(venue => (
              <button key={venue.name} type="button" role="radio" aria-checked={venue.name === selected}
                className={venue.name === selected ? "selected" : ""} onClick={() => onChange(venue.name)}>
                <span><strong>{venue.name}</strong><small>{venue.address}</small></span>
                {venue.name === selected && <Check size={16} aria-hidden="true"/>}
              </button>
            ))}
          </div>
        );
      })}
      {!shown.length && <p className="muted-note">No Mensa matches “{query.trim()}”.</p>}
    </div>
  );
}

const STEPS = [
  { label: "Mensa", title: "Where do you usually have lunch?" },
  { label: "Languages", title: "Which languages do you speak?" },
  { label: "Interests", title: "What do you like talking about?" },
] as const;

export function MensaSelector({
  selected,
  onSelect,
}: {
  selected: Mensa;
  onSelect: (mensa: Mensa) => void;
}) {
  return (
    <label className="campus-switch">
      <MapPin size={16} aria-hidden/>
      <span>{mensaInfo(selected).shortName}</span>
      <select aria-label="Campus Mensa" value={selected} onChange={event => onSelect(mensaInfo(event.target.value).name)}>
        {MENSA_KINDS.map(kind => (
          <optgroup key={kind} label={kind === "Mensa" ? "Mensas" : "StuBistroMensas"}>
            {MENSAS.filter(venue => venue.kind === kind).map(venue =>
              <option key={venue.name} value={venue.name}>{venue.name} · {venue.address}</option>)}
          </optgroup>
        ))}
      </select>
      <ChevronDown size={14} aria-hidden/>
    </label>
  );
}

export function PreferenceForm({
  preferences, lobbies, userId, friends, availability, onSave, onBack,
}: {
  preferences?: Preferences | null;
  lobbies: Lobby[];
  userId: string;
  friends: string[];
  availability: LunchHours;
  onSave: (preferences: Preferences) => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState(0);
  const [mensa, setMensa] = useState<Mensa>(() => userMensa(preferences));
  const [languages, setLanguages] = useState<string[]>(preferences?.languages ?? []);
  const [interests, setInterests] = useState<string[]>(() =>
    preferences?.interests?.length ? preferences.interests : (preferences?.topics ?? []),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const today = dateKey();
  const topics = interests.filter((item): item is Category => CATEGORIES.includes(item as Category));
  const matches = recommendLunches(
    lobbies,
    { languages, topics, interests, mensa },
    userId,
    { today, availability, friends },
  ).filter(({ lobby }) => lobby.date === today);
  const venue = mensaInfo(mensa);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  return (
    <div className="registration-flow">
      <nav className="registration-steps" aria-label="Lunch preferences">
        {STEPS.map(({ label }, index) => (
          <button
            type="button"
            key={label}
            aria-current={index === step ? "step" : undefined}
            onClick={() => setStep(index)}
          >
            <span aria-hidden="true">{index + 1}</span> {label}
          </button>
        ))}
      </nav>
      <section className="registration-step" key={step} aria-labelledby="registration-heading">
        <h1 id="registration-heading" ref={heading} tabIndex={-1}>{STEPS[step].title}</h1>
        {step === 0 ? (
          <>
            <p>Pick the Mensa or StuBistroMensa you eat at most. You can switch any time.</p>
            <MensaOptions selected={mensa} onChange={next => { setMensa(next); setStep(1); }} />
          </>
        ) : step === 1 ? (
          <>
            <p>Pick any you’d like to chat in, or leave this open.</p>
            <LanguageOptions selected={languages} onChange={setLanguages} />
          </>
        ) : (
          <>
            <p>Choose a few interests or add your own. Shared interests come first.</p>
            <InterestOptions selected={interests} onChange={setInterests} />
          </>
        )}
      </section>
      <p className="registration-count" aria-live="polite">
        {matches.length} open {matches.length === 1 ? "lunch" : "lunches"} at {venue.shortName} today
      </p>
      <div className="registration-actions">
        <button
          type="button"
          className="button secondary"
          onClick={() => step === 0 ? onBack() : setStep(step - 1)}
        >
          <ArrowLeft size={16} aria-hidden="true" /> {step === 0 && preferences ? "Cancel" : "Back"}
        </button>
        <button
          type="button"
          className="button primary"
          onClick={() => step === STEPS.length - 1
            ? onSave({ ...preferences, mensa, languages, topics, interests })
            : setStep(step + 1)}
        >
          {step < STEPS.length - 1 ? "Continue" : preferences ? "Save preferences" : "Find my lunch"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      {!preferences && (
        <div className="registration-skip">
          <button
            type="button"
            className="text-button"
            onClick={() => onSave({ mensa, languages: [], topics: [], interests: [] })}
          >
            Skip setup
          </button>
        </div>
      )}
    </div>
  );
}
