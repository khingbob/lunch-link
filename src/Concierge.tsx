import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Mic, Pencil, X } from "lucide-react";
import { examples, makeUseConcierge, textNotice, voiceNotice, type ConciergeProps } from "../packages/lunch-core/src/useConcierge";
import { userMensa } from "./model";
import { speechProvider, startSpeech } from "./speech";
import "./concierge.css";

const useConcierge = makeUseConcierge({ useRef, useState, useEffect });

function VoiceBubble() {
  return <div className="voice-bubble" aria-hidden="true">
    <i/><i/><i/><i/><i/>
  </div>;
}

function Bowl({ searching }: { searching: boolean }) {
  return <div className="soup-orbit" data-searching={searching} aria-hidden="true">
    <i/><i/><i/><i/><span className="soup-bowl"><b/><b/></span>
  </div>;
}

export function Concierge(props: ConciergeProps) {
  const assistant = useConcierge(props);
  const { query, phase, change, error, lunch, result, language, search, partial, speak } = assistant;
  const field = useRef<HTMLTextAreaElement>(null);
  const Recognition = speechProvider();
  const listening = phase === "listening";
  const busy = phase !== "ready";
  const focusOnReturn = useRef(false);

  function edit(text: string) {
    focusOnReturn.current = true;
    change(text);
  }
  useEffect(() => {
    if (focusOnReturn.current && field.current) {
      field.current.focus();
      focusOnReturn.current = false;
    }
  });

  return <section className="concierge" aria-labelledby="concierge-title" onKeyDown={event => {
    if (event.key === "Escape" && busy) edit(query);
  }}>
    <div className="concierge-nav">
      <button className="text-button" onClick={props.back}><ArrowLeft size={17}/> Back to For you</button>
      <span><MapPin size={15}/> {userMensa(props.state.preferences)}</span>
    </div>

    <header className="concierge-intro">
      {listening ? <VoiceBubble/> : <Bowl searching={phase === "searching"}/>}
      <h1 id="concierge-title">Lunch concierge</h1>
      {!busy && !result && <p>Tell me when you’re free and what you’re in the mood for.</p>}
    </header>

    {busy ? <div className="concierge-progress">
      <h2 role="status">{listening ? "Listening…" : "Finding your table…"}</h2>
      <p>{listening ? partial || "Speak naturally. I’ll search when you finish." : "“" + query + "”"}</p>
      <button className="text-button" autoFocus onClick={() => edit(query)}><X size={17}/> Cancel</button>
    </div> : result ? <section className="concierge-result">
      <p className="concierge-quote">“{query}”</p>
      <div role="status">
        <small>{result.source === "local" ? "Local match" : "AI-assisted search"}</small>
        <h2>{lunch?.title ?? "No match this time"}</h2>
        <p>{result.reason}</p>
      </div>
      {lunch && <button className="button primary" onClick={() => props.onOpen(lunch)}>
        View lunch <ArrowRight size={17}/></button>}
      <div className="concierge-retry">
        <button className="text-button" onClick={() => edit(query)}><Pencil size={15}/> Edit request</button>
        <button className="text-button" onClick={() => edit("")}>Ask again</button>
      </div>
    </section> : <form onSubmit={event => { event.preventDefault(); search(); }}>
      <div className="concierge-field">
        <textarea value={query} ref={field} maxLength={500} aria-label="Lunch request" rows={2}
          placeholder="I’m free tomorrow at one. Find me a table."
          onChange={event => change(event.target.value)} onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault(); search();
            }
          }}/>
        <div className="concierge-tools">
          {Recognition && <div>
            <button type="button" className="dictate" aria-describedby="voice-notice"
              onClick={() => speak((done, fail, preview) => startSpeech(new Recognition(), language, done, fail, preview))}>
              <Mic size={17}/> Speak
            </button>
            <select aria-label="Speech language" value={language}
              onChange={e => assistant.setLanguage(e.target.value === "de-DE" ? "de-DE" : "en-US")}>
              <option value="en-US">English</option><option value="de-DE">Deutsch</option>
            </select>
          </div>}
          <button className="button primary" disabled={!query.trim()}>Find my lunch <ArrowRight size={17}/></button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <p id="voice-notice">{Recognition ? voiceNotice : "Use your keyboard’s microphone to dictate."} {textNotice}</p>
      <div className="concierge-examples">
        {examples.map(example => <button key={example} type="button" onClick={() => edit(example)}>
          {example} <ArrowUpRight size={15}/>
        </button>)}
      </div>
    </form>}
  </section>;
}
