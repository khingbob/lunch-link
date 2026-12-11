import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, X } from "lucide-react";
import {
  CATEGORIES,
  LANGUAGES,
  dateKey,
  normalizeLanguages,
  recommendLunches,
  timeEnd,
  type Category,
  type Lobby,
  type Preferences,
  type TimeWindow,
} from "./model";

export function LanguageOptions({ selected, onChange }: {
  selected: string[];
  onChange: (languages: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const suggestions = term
    ? LANGUAGES.filter((name) => name.toLowerCase().includes(term))
    : LANGUAGES.slice(0, 7);
  const own = normalizeLanguages([query])[0];
  const options = suggestions.length ? suggestions : own ? [own] : [];

  function choose(name: string) {
    const chosen = selected.some((item) => item.toLowerCase() === name.toLowerCase());
    onChange(chosen
      ? selected.filter((item) => item.toLowerCase() !== name.toLowerCase())
      : normalizeLanguages([...selected, name]));
    setQuery("");
  }

  return (
    <div className="preference-options">
      <input
        type="search"
        aria-label="Search or add a language"
        placeholder="Search or add a language"
        maxLength={40}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (options.length === 1) choose(options[0]);
          }
        }}
      />
      <div className="category-filters" role="group" aria-label="Languages">
        {options.map((name) => {
          const picked = selected.some((item) => item.toLowerCase() === name.toLowerCase());
          return (
            <button
              key={name}
              type="button"
              className={picked ? "category-chip selected" : "category-chip"}
              aria-pressed={picked}
              onClick={() => choose(name)}
            >
              {picked && <Check size={14} aria-hidden="true" />}
              {suggestions.length ? name : `Add ${name}`}
            </button>
          );
        })}
      </div>
      {term && options.length === 0 && <p className="muted-note">Enter a language name.</p>}
      {selected.length > 0 && (
        <div className="category-filters chosen-language" role="group" aria-label="Selected languages">
          {selected.map((name) => (
            <button
              key={name}
              type="button"
              className="category-chip selected"
              aria-label={`Remove ${name}`}
              onClick={() => choose(name)}
            >
              {name} <X size={14} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const STEPS = [
  { label: "Languages", title: "What languages do you speak?" },
  { label: "Interests", title: "What do you like talking about?" },
  { label: "Matches", title: "Your lunch matches" },
] as const;

export function PreferenceForm({
  preferences, lobbies, userId, friends, availability, onSave, onBack,
}: {
  preferences?: Preferences | null;
  lobbies: Lobby[];
  userId: string;
  friends: string[];
  availability: TimeWindow | null;
  onSave: (preferences: Preferences, browseAll?: boolean) => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState(0);
  const [languages, setLanguages] = useState<string[]>(preferences?.languages ?? []);
  const [topics, setTopics] = useState<Category[]>(preferences?.topics ?? []);
  const heading = useRef<HTMLHeadingElement>(null);
  const today = dateKey();
  const matches = recommendLunches(lobbies, { languages, topics }, userId, { today, availability, friends })
    .filter(({ lobby }) => lobby.date === today);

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
            <p>Pick any languages you’re comfortable chatting in. You can skip this.</p>
            <LanguageOptions selected={languages} onChange={setLanguages} />
          </>
        )}
        {step === 1 && (
          <>
            <p>Choose any interests. Lunches about those topics will appear higher in your results.</p>
            <div className="category-filters" role="group" aria-label="Lunch interests">
              {CATEGORIES.map((topic) => {
                const picked = topics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    className={picked ? "category-chip selected" : "category-chip"}
                    aria-pressed={picked}
                    onClick={() => setTopics(picked ? topics.filter((item) => item !== topic) : [...topics, topic])}
                  >
                    {picked && <Check size={14} aria-hidden="true" />}
                    {topic}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p>{matches.length
              ? "Here’s what’s open today with your choices."
              : "No open tables fit these choices today. You can adjust your preferences or browse all tables."}</p>
            {matches.length > 0 && (
              <ul className="registration-matches">
                {matches.slice(0, 3).map(({ lobby, sharedLanguages, topicMatch }) => (
                  <li key={lobby.id}>
                    <div className="registration-match-time">
                      <Clock3 size={15} aria-hidden="true" /> {lobby.time}–{timeEnd(lobby.time)}
                    </div>
                    <strong>{lobby.title}</strong>
                    <small>
                      {topicMatch ? `Matches your interest in ${lobby.category}` : lobby.category}
                      {sharedLanguages.length > 0 && ` · ${sharedLanguages.join(", ")}`}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
      {step < 2 && (
        <p className="registration-count" aria-live="polite">
          {matches.length} {matches.length === 1 ? "lunch matches" : "lunches match"} your choices today
        </p>
      )}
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
          onClick={() => step === 2 ? onSave({ languages, topics }, !preferences && matches.length === 0) : setStep(step + 1)}
        >
          {step === 0 ? "Continue" : step === 1 ? "Preview matches" : preferences ? "Save preferences" : matches.length ? "See lunches" : "Browse all tables"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      {!preferences && (
        <div className="registration-skip">
          <button
            type="button"
            className="text-button"
            onClick={() => onSave({ languages: [], topics: [] })}
          >
            Skip setup
          </button>
        </div>
      )}
    </div>
  );
}
