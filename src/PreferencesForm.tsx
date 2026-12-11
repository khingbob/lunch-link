import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CATEGORIES, LANGUAGES, type Category, type Language, type Preferences } from "./model";

export function ChoiceList<Option extends string>({
  options,
  selected,
  onChange,
}: {
  options: readonly Option[];
  selected: Option[];
  onChange: (selected: Option[]) => void;
}) {
  return (
    <div className="choice-grid">
      {options.map((option) => (
        <label className="choice" key={option}>
          <input
            type="checkbox"
            checked={selected.includes(option)}
            onChange={(event) => onChange(
              event.target.checked
                ? [...selected, option]
                : selected.filter((item) => item !== option),
            )}
          />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

export function PreferencesForm({
  existing,
  onComplete,
  onCancel,
}: {
  existing?: Preferences | null;
  onComplete: (preferences: Preferences) => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [languages, setLanguages] = useState<Language[]>(existing?.languages ?? []);
  const [topics, setTopics] = useState<Category[]>(existing?.topics ?? []);
  const [error, setError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { heading.current?.focus(); }, [step]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 2) {
      onComplete({ languages, topics });
    } else if (languages.length) {
      setStep(2);
    } else {
      setError(true);
    }
  }

  return (
    <form className="preferences-form" onSubmit={submit}>
      <p className="step-count">Step {step} of 2</p>
      <h2 ref={heading} tabIndex={-1}>
        {step === 1 ? "Which languages do you speak?" : "What do you like talking about?"}
      </h2>
      <p className="muted">
        {step === 1
          ? "Pick at least one language you’re comfortable chatting in over lunch."
          : "Pick any topics you enjoy. You can also leave this blank."}
      </p>
      {step === 1 ? (
        <fieldset aria-describedby={error ? "language-error" : undefined}>
          <legend className="sr-only">Spoken languages</legend>
          <ChoiceList options={LANGUAGES} selected={languages} onChange={(value) => {
            setLanguages(value);
            if (value.length) setError(false);
          }} />
          {error && <p className="form-error" id="language-error" role="alert">Pick at least one language to continue.</p>}
        </fieldset>
      ) : (
        <fieldset>
          <legend className="sr-only">Topics you like</legend>
          <ChoiceList options={CATEGORIES} selected={topics} onChange={setTopics} />
        </fieldset>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={() => step === 1 ? onCancel() : setStep(1)}>
          <ArrowLeft size={16} /> {step === 1 && existing ? "Cancel" : "Back"}
        </button>
        <button type="submit" className="button primary">
          {step === 1 ? "Continue" : existing ? "Save preferences" : "Show my lunches"}
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  );
}
