import { expect, it, vi } from "vitest";
import { startSpeech, type Recognizer } from "./speech";

it("captures a single editable utterance on demand and drops events after cancel", () => {
  const receive = vi.fn(), failed = vi.fn();
  const fake: Recognizer = { lang: "", start: vi.fn(), abort: vi.fn(), onresult: null, onerror: null, onend: null };
  const cancel = startSpeech(fake, "de-DE", receive, failed);
  expect(fake.lang).toBe("de-DE");
  expect(fake.start).toHaveBeenCalledOnce();
  const late = fake.onresult!;
  late({ results: [[{ transcript: "  Morgen um eins  " }]] });
  expect(receive).toHaveBeenCalledWith("Morgen um eins");
  cancel();
  late({ results: [[{ transcript: "Late" }]] });
  expect(receive).toHaveBeenCalledOnce();
  expect(failed).not.toHaveBeenCalled();
});

it("recovers from an unavailable microphone and an empty result", () => {
  const failed = vi.fn();
  const fake: Recognizer = { lang: "", start: () => { throw Error(); }, abort: vi.fn(), onresult: null, onerror: null, onend: null };
  startSpeech(fake, "en-US", vi.fn(), failed);
  fake.start = vi.fn();
  startSpeech(fake, "en-US", vi.fn(), failed);
  fake.onend!();
  expect(failed).toHaveBeenCalledTimes(2);
});
