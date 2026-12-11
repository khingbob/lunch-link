import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { CATEGORIES, LANGUAGES, normalizeLanguages, recommendLunches, type Category, type Lobby, type Preferences } from "./model";

export function LanguageOptions({ selected, onChange }: { selected: string[]; onChange: (languages: string[]) => void }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const suggestions = term ? LANGUAGES.filter((name) => name.toLowerCase().includes(term)) : LANGUAGES.slice(0, 7);
  const own = normalizeLanguages([query])[0];
  const options = suggestions.length ? suggestions : own ? [own] : [];
  function choose(name: string) {
    const chosen = selected.some((item) => item.toLowerCase() === name.toLowerCase());
    onChange(chosen ? selected.filter((item) => item.toLowerCase() !== name.toLowerCase()) : normalizeLanguages([...selected, name]));
    setQuery("");
  }
  return (
    <div className="preference-options">
      <input type="search" aria-label="Search or add a language" placeholder="Search or add a language" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (options.length === 1) choose(options[0]);
        }
      }} />
      <div className="category-filters" role="group" aria-label="Languages">
        {options.map((name) => (
          <button key={name} type="button" className={selected.includes(name) ? "category-chip selected" : "category-chip"} aria-pressed={selected.includes(name)} onClick={() => choose(name)}>
            {suggestions.length ? name : `Add ${name}`}
          </button>
        ))}
      </div>
      {selected.length > 0 && <div className="category-filters chosen-language" role="group" aria-label="Selected languages">
        {selected.map((name) => <button key={name} type="button" className="category-chip selected" aria-label={`Remove ${name}`} onClick={() => choose(name)}>{name} ×</button>)}
      </div>}
    </div>
  );
}

export function PreferenceForm({ preferences, lobbies, userId, onSave, onBack }: {
  preferences?: Preferences | null;
  lobbies: Lobby[];
  userId: string;
  onSave: (preferences: Preferences) => void;
  onBack: () => void;
}) {
  const [languages, setLanguages] = useState<string[]>(preferences?.languages ?? []);
  const [topics, setTopics] = useState<Category[]>(preferences?.topics ?? []);
  const first = recommendLunches(lobbies, { languages, topics }, userId)[0];
  return (
    <form className="lobby-form" onSubmit={(event) => { event.preventDefault(); onSave({ languages, topics }); }}>
      <h2>Lunch preferences</h2>
      <p className="muted-note">Choose languages and topics to help find lunches you’d enjoy. Both are optional.</p>
      <fieldset className="visibility-field">
        <legend>Languages you speak</legend>
        <LanguageOptions selected={languages} onChange={setLanguages} />
      </fieldset>
      <fieldset className="visibility-field">
        <legend>Interests</legend>
        <div className="category-filters" role="group" aria-label="Lunch interests">
          {CATEGORIES.map((topic) => {
            const picked = topics.includes(topic);
            return <button key={topic} type="button" className={picked ? "category-chip selected" : "category-chip"} aria-pressed={picked} onClick={() => setTopics(picked ? topics.filter((item) => item !== topic) : [...topics, topic])}>
              {picked && <Check size={14} aria-hidden="true" />} {topic}
            </button>;
          })}
        </div>
      </fieldset>
      <p className="muted-note" aria-live="polite">
        {first ? `First suggestion: ${first.lobby.title}` : "No matching lunches. You can still browse all tables."}
      </p>
      <div className="form-footer">
        <button type="button" className="button secondary" onClick={onBack}>{preferences ? "Cancel" : "Back"}</button>
        <button type="submit" className="button primary">{preferences ? "Save preferences" : "See lunches"} <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
    </form>
  );
}
