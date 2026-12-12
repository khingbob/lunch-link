import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, MapPin } from "lucide-react";
import {
  CATEGORIES,
  DEFAULT_MENSA,
  INTEREST_CATALOG,
  LANGUAGES,
  MENSAS,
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
  type TimeWindow,
} from "./model";

type ChipOption = { label: string; searchText?: string };

function SearchableChips({
  selected,
  catalog,
  initialCount,
  searchLabel,
  groupLabel,
  emptyHint,
  showAllLabel,
  showFewerLabel,
  normalize,
  onChange,
}: {
  selected: string[];
  catalog: readonly ChipOption[];
  initialCount: number;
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
  const catalogNames = catalog.map((item) => item.label);
  const allItems: ChipOption[] = [
    ...catalog,
    ...selected
      .filter((item) => !catalogNames.some((name) => name.toLowerCase() === item.toLowerCase()))
      .map((label) => ({ label })),
  ];
  const suggestions = term
    ? allItems.filter((item) =>
        item.label.toLowerCase().includes(term) ||
        (item.searchText?.toLowerCase().includes(term) ?? false),
      )
    : allItems.filter((item, index) =>
        expanded || index < initialCount || selected.some((s) => s.toLowerCase() === item.label.toLowerCase()),
      );
  const custom = normalize([query])[0];
  const options = suggestions.length ? suggestions.map((item) => item.label) : custom ? [custom] : [];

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
              {suggestions.length ? name : `Add ${name}`}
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
      catalog={LANGUAGES.map((label) => ({ label }))}
      initialCount={7}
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

const INTEREST_OPTIONS: ChipOption[] = INTEREST_CATALOG.map((item) => ({
  label: item.name,
  searchText: item.category,
}));

export function InterestOptions({ selected, onChange }: {
  selected: string[];
  onChange: (interests: string[]) => void;
}) {
  return (
    <SearchableChips
      selected={selected}
      catalog={INTEREST_OPTIONS}
      initialCount={10}
      searchLabel="Search or add an interest"
      groupLabel="Lunch interests"
      emptyHint="Enter an interest name."
      showAllLabel="Show all interests"
      showFewerLabel="Show fewer interests"
      normalize={normalizeInterests}
      onChange={onChange}
    />
  );
}

const STEPS = [
  { label: "Mensa", title: "Which Mensa do you eat at?" },
  { label: "Languages", title: "What languages do you speak?" },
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
    <div className="mensa-grid" role="group" aria-label="Campus Mensa">
      {MENSAS.map((venue) => {
        const active = venue.name === selected;
        return (
          <button
            key={venue.name}
            type="button"
            className={active ? "mensa-option selected" : "mensa-option"}
            aria-pressed={active}
            onClick={() => onSelect(venue.name)}
          >
            <div className="mensa-option-head">
              <MapPin size={16} aria-hidden="true" />
              <strong>{venue.name}</strong>
              {active && <Check size={16} aria-hidden="true" />}
            </div>
            <span>{venue.campus} · {venue.address}</span>
            <small>{venue.hasTableMap ? "Meeting spots & 96-table demo map" : `Meeting spots (${venue.floor})`}</small>
          </button>
        );
      })}
    </div>
  );
}

export function PreferenceForm({
  preferences, lobbies, userId, friends, availability, onSave, onBack,
}: {
  preferences?: Preferences | null;
  lobbies: Lobby[];
  userId: string;
  friends: string[];
  availability: TimeWindow | null;
  onSave: (preferences: Preferences) => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState(0);
  const [mensa, setMensa] = useState<Mensa>(preferences ? userMensa(preferences) : DEFAULT_MENSA);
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
            {label}
          </button>
        ))}
      </nav>
      <section className="registration-step" key={step} aria-labelledby="registration-heading">
        <h1 id="registration-heading" ref={heading} tabIndex={-1}>{STEPS[step].title}</h1>
        {step === 0 && (
          <>
            <p>Discovery and hosting will focus on this Mensa. You can switch any time.</p>
            <MensaSelector selected={mensa} onSelect={setMensa} />
          </>
        )}
        {step === 1 && (
          <>
            <p>Pick any languages you’re comfortable chatting in. You can skip this.</p>
            <LanguageOptions selected={languages} onChange={setLanguages} />
          </>
        )}
        {step === 2 && (
          <>
            <p>Search or add your interests. Matching lunches rank higher in your results.</p>
            <InterestOptions selected={interests} onChange={setInterests} />
          </>
        )}
      </section>
      <p className="registration-count" aria-live="polite">
        {matches.length} {matches.length === 1 ? "lunch matches" : "lunches match"} your choices at {venue.shortName} today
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
            ? onSave({ mensa, languages, topics, interests })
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
