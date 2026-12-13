type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal?: boolean };

export type Recognizer = {
  interimResults?: boolean;
  lang: string;
  start: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export function speechProvider() {
  type Provider = new () => Recognizer;
  const browser = globalThis as { SpeechRecognition?: Provider; webkitSpeechRecognition?: Provider };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function startSpeech(recognition: Recognizer, language: string, receive: (text: string) => void, failed: () => void, preview?: (text: string) => void) {
  let active = true;
  const timeout = setTimeout(() => finish(), 25000);
  function finish(text?: string, cancelled = false) {
    if (!active) return;
    active = false;
    clearTimeout(timeout);
    recognition.onend = recognition.onerror = recognition.onresult = null;
    try { recognition.abort(); } catch { /* Already stopped by the browser. */ }
    if (!cancelled) {
      if (text) receive(text);
      else failed();
    }
  }
  recognition.lang = language;
  recognition.interimResults = !!preview;
  recognition.onresult = event => {
    if (!active) return;
    const result = event.results[0];
    const text = result?.[0]?.transcript.trim();
    if (result?.isFinal === false) preview?.(text ?? "");
    else finish(text);
  };
  recognition.onend = recognition.onerror = () => finish();
  try { recognition.start(); } catch { finish(); }
  return () => finish(undefined, true);
}
