import { useRef, useState, type FormEvent } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { ChoiceList } from "./PreferencesForm";
import { CATEGORIES, LANGUAGES, LUNCH_TIMES, dateKey, timeEnd, type Category, type Language, type Lobby, type NewLobby } from "./model";

export function LunchForm({
  lunch,
  preferredLanguage,
  onSubmit,
}: {
  lunch?: Lobby;
  preferredLanguage?: Language;
  onSubmit: (input: NewLobby) => void;
}) {
  const [languages, setLanguages] = useState<Language[]>(
    lunch?.languages ?? (preferredLanguage ? [preferredLanguage] : []),
  );
  const [error, setError] = useState("");
  const languagePicker = useRef<HTMLDetailsElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      onSubmit({
        title: String(data.get("title")),
        description: String(data.get("description")),
        category: data.get("category") as Category,
        languages,
        date: String(data.get("date")),
        time: String(data.get("time")),
        capacity: Number(data.get("capacity")),
        visibility: data.get("visibility") === "private" ? "private" : "public",
      });
    } catch (issue) {
      if (!languages.length && languagePicker.current) languagePicker.current.open = true;
      setError((issue as Error).message);
    }
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <label className="field">
        Lunch name
        <input name="title" defaultValue={lunch?.title} placeholder="e.g. Lunch for new students" minLength={5} maxLength={70} required />
      </label>
      <label className="field">
        <span>Description <span className="muted">(optional)</span></span>
        <textarea name="description" rows={2} maxLength={500} defaultValue={lunch?.description} />
      </label>
      <div className="form-grid">
        <label className="field">
          Topic
          <select name="category" defaultValue={lunch?.category}>
            {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="field">
          Seats, including you
          <select name="capacity" defaultValue={lunch?.capacity ?? 6}>
            {Array.from({ length: 7 }, (_, index) => index + 2)
              .filter((seats) => seats >= (lunch?.members.length ?? 2))
              .map((seats) => <option key={seats}>{seats}</option>)}
          </select>
        </label>
        <label className="field">
          Date
          <input type="date" name="date" min={dateKey()} defaultValue={lunch?.date ?? dateKey()} required />
        </label>
        <label className="field">
          Start time
          <select name="time" defaultValue={lunch?.time ?? "12:00"}>
            {LUNCH_TIMES.map((time) => <option key={time} value={time}>{time}–{timeEnd(time)}</option>)}
          </select>
        </label>
      </div>
      <details className="language-picker" ref={languagePicker}>
        <summary>
          <span>Conversation languages <small>{languages.join(", ") || "Choose languages"}</small></span>
          <ChevronDown size={16} />
        </summary>
        <fieldset>
          <legend className="sr-only">Conversation languages</legend>
          <ChoiceList options={LANGUAGES} selected={languages} onChange={setLanguages} />
        </fieldset>
      </details>
      <label className="field">
        Who can join?
        <select name="visibility" defaultValue={lunch?.visibility ?? "public"}>
          <option value="public">Anyone browsing the demo</option>
          <option value="private">Invite only</option>
        </select>
      </label>
      <p className="muted inline-icon"><MapPin size={16} /> Meet at the Mensa Garching main entrance.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" type="submit">{lunch ? "Save changes" : "Create lunch"}</button>
    </form>
  );
}
