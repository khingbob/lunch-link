import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mic, Sparkles, Square } from "lucide-react";
import { examples, makeUseConcierge, type ConciergeProps } from "../packages/lunch-core/src/useConcierge";
import { speechProvider, startSpeech } from "./speech";
import "./concierge.css";

const useConcierge = makeUseConcierge({ useRef, useState, useEffect });

export function Concierge(props: ConciergeProps) {
  const assistant = useConcierge(props);
  const { query, phase, change, error, lunch, result, language } = assistant;
  const cancel = useRef<() => void>(() => {});
  const field = useRef<HTMLTextAreaElement>(null);
  const Recognition = speechProvider();
  useEffect(() => () => cancel.current(), []);

  function microphone() {
    if (phase === "listening") {
      cancel.current();
      change(query);
    } else if (Recognition) {
      assistant.setPhase("listening");
      try {
        cancel.current = startSpeech(new Recognition(), language, text => {
          change(text);
          field.current?.focus();
        }, assistant.failed);
      } catch { assistant.failed(); }
    }
  }

  return <form className="concierge" onSubmit={event => { event.preventDefault(); void assistant.search(); }}>
    {phase === "searching" ? <div className="matching" role="status">
      <div className="soup-orbit" aria-hidden="true">
        <i/><i/><i/><i/><span className="soup-bowl"><b/><b/></span>
      </div>
      <strong>Finding your table…</strong>
      <span>Checking your breaks and open seats</span>
      <button type="button" className="text-button" onClick={() => change(query)}>Cancel</button>
    </div> : <>
      <div className="concierge-field">
        <textarea value={query} ref={field} maxLength={500} aria-label="Lunch request" rows={3}
          placeholder="I’m free tomorrow at one. Find me a table." readOnly={phase === "listening"}
          onChange={event => change(event.target.value)} onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault(); void assistant.search();
            }
          }}/>
        <div className="concierge-tools">
          {Recognition ? <>
            <button type="button" className="dictate" onClick={microphone} aria-pressed={phase === "listening"}>
              {phase === "listening" ? <><Square size={15}/> Listening…</> : <><Mic size={17}/> Speak</>}
            </button>
            <select aria-label="Speech language" value={language} disabled={phase !== "ready"}
              onChange={e => assistant.setLanguage(e.target.value === "de-DE" ? "de-DE" : "en-US")}>
              <option value="en-US">English</option><option value="de-DE">Deutsch</option>
            </select>
          </> : <small>Use your keyboard’s microphone to dictate.</small>}
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {result ? <section className="concierge-result" role="status">
        <small>{result.source === "local" ? "Local match" : "AI-assisted search"}</small>
        {lunch && <h3>{lunch.title}</h3>}
        <p>{result.reason}</p>
        {lunch && <button className="button primary full-width" type="button" onClick={() => props.onOpen(lunch)}>
          View lunch <ArrowRight size={17}/></button>}
        <button type="button" className="text-button" onClick={() => { change(""); field.current?.focus(); }}>Ask again</button>
      </section> : <>
        <button className="button primary full-width" disabled={!query.trim() || phase !== "ready"}>
          <Sparkles size={17}/> Find my lunch
        </button>
        <div className="concierge-examples">
          {examples.map(example => <button key={example} type="button" disabled={phase !== "ready"}
            onClick={() => { change(example); field.current?.focus(); }}>{example}</button>)}
        </div>
        <small>Voice uses your device’s speech service. Only the text you submit goes to the demo server and, when enabled, OpenAI.</small>
      </>}
    </>}
    <button className="text-button" type="button" onClick={props.back}>Back to Explore</button>
  </form>;
}
