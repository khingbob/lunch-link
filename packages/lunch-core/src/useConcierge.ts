import type * as React from "react";
import type { Demo } from "./bookings";
import { askConcierge } from "./concierge";
import type { Lobby } from "./lunch";

export type ConciergeProps = {
  state: Demo;
  base: string;
  back: () => void;
  onOpen: (lunch: Lobby) => void;
};

export const examples = ["Side projects after noon", "A quiet lunch at 12:30", "Morgen um 13 Uhr"];
export const voiceNotice = "Speak uses your device’s speech service and searches automatically when you finish.";
export const textNotice = "Search text goes to the demo server and, if enabled, OpenAI.";

type Hooks = Pick<typeof React, "useRef" | "useState"> & {
  useEffect: (effect: () => void | (() => void), deps: unknown[]) => void;
};

type Capture = (
  done: (transcript: string) => void, failed: () => void, preview: (text: string) => void,
) => () => void;

export function makeUseConcierge({ useRef, useState, useEffect }: Hooks) {
  return function useConcierge({ state, base }: ConciergeProps) {
    const [query, setQuery] = useState("");
    const [partial, setPartial] = useState("");
    const [language, setLanguage] = useState<"de-DE" | "en-US">("en-US");
    const [result, setResult] = useState<Awaited<ReturnType<typeof askConcierge>>>();
    const [phase, setPhase] = useState<"ready" | "listening" | "searching">("ready");
    const [error, setError] = useState("");
    // A single task owns both dictation and its search. Cancel also drops delayed native replies.
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    function change(text: string) {
      request.current?.abort();
      setQuery(text.slice(0, 500));
      setResult(undefined);
      setError("");
      setPhase("ready");
    }
    function begin() {
      request.current?.abort();
      const task = new AbortController();
      request.current = task;
      setResult(undefined);
      setError("");
      return task;
    }
    async function run(text: string, task: AbortController) {
      setQuery(text);
      setPhase("searching");
      try {
        const [answer] = await Promise.all([askConcierge(state, text, base, task.signal),
          new Promise(resolve => setTimeout(resolve, 780))]);
        if (!task.signal.aborted) setResult(answer);
      } catch {
        if (!task.signal.aborted) setError("Couldn’t search. Try another request.");
      } finally {
        if (!task.signal.aborted) setPhase("ready");
      }
    }
    function search() {
      if (query.trim() && phase === "ready") void run(query.trim(), begin());
    }
    function speak(capture: Capture) {
      if (phase !== "ready") return;
      const task = begin();
      setPartial("");
      setPhase("listening");
      let complete = false;
      function finish(text: string, failed = false) {
        if (complete || task.signal.aborted) return;
        complete = true;
        if (text.trim()) void run(text.trim().slice(0, 500), task);
        else {
          setPhase("ready");
          if (failed) setError("Couldn’t hear you. Check microphone access or type your request.");
        }
      }
      try {
        const cancel = capture(finish, () => finish("", true), text => {
          if (!complete && !task.signal.aborted) setPartial(text.slice(0, 500));
        });
        task.signal.addEventListener("abort", () => { if (!complete) cancel(); }, { once: true });
      } catch { finish("", true); }
    }
    const lunch = result?.lunch && state.lobbies.find(l => l.id === result.lunch?.id);
    return { query, phase, error, result, lunch, language, setLanguage, search, change, speak, partial };
  };
}
