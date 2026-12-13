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
type Hooks = Pick<typeof React, "useRef" | "useState"> & {
  useEffect: (effect: () => void | (() => void), deps: unknown[]) => void;
};

export function makeUseConcierge({ useRef, useState, useEffect }: Hooks) {
  return function useConcierge({ state, base }: ConciergeProps) {
    const [query, setQuery] = useState("");
    const [language, setLanguage] = useState<"de-DE" | "en-US">("en-US");
    const [result, setResult] = useState<Awaited<ReturnType<typeof askConcierge>>>();
    const [phase, setPhase] = useState<"ready" | "listening" | "searching">("ready");
    const [error, setError] = useState("");
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    function change(text: string) {
      request.current?.abort();
      setQuery(text.slice(0, 500));
      setResult(undefined);
      setError("");
      setPhase("ready");
    }
    function failed() {
      setPhase("ready");
      setError("Couldn’t hear you. Check microphone access or type your request.");
    }
    async function search() {
      if (!query.trim() || phase !== "ready") return;
      const task = new AbortController();
      request.current = task;
      setPhase("searching");
      setResult(undefined);
      setError("");
      try {
        // Keep the short matching transition visible even when the local answer is instant.
        const [answer] = await Promise.all([askConcierge(state, query, base, task.signal),
          new Promise(resolve => setTimeout(resolve, 780))]);
        if (!task.signal.aborted) setResult(answer);
      } catch {
        if (!task.signal.aborted) setError("Couldn’t search. Try another request.");
      } finally {
        if (!task.signal.aborted) setPhase("ready");
      }
    }
    const lunch = result?.lunch && state.lobbies.find(l => l.id === result.lunch?.id);
    return { query, phase, setPhase, error, result, lunch, language, setLanguage, failed, search, change };
  };
}
