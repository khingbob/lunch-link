import { expect, test, vi } from "vitest";

const loadNative = vi.hoisted(() => vi.fn());
vi.mock("expo", () => ({ requireOptionalNativeModule: loadNative }));

async function loadVoice(native: unknown) {
  vi.resetModules();
  loadNative.mockImplementation((name: string) => name === "LunchVoice" ? native : null);
  return import("../../voice");
}

test("Expo Go can use the keyboard without a linked voice module", async () => {
  const voice = await loadVoice(null);
  expect(voice.supportsVoice()).toBe(false);
  voice.cancelVoice();
  await expect(voice.listen("en-US")).rejects.toThrow();
});

test("checking availability never starts dictation", async () => {
  const listen = vi.fn(async (language: string) => language === "de-DE" ? "  Heute um eins  " : "Today");
  const voice = await loadVoice({ isAvailable: () => true, listen });
  expect(voice.supportsVoice()).toBe(true);
  expect(listen).not.toHaveBeenCalled();
  expect(await voice.listen("de-DE")).toBe("Heute um eins");
});

test("a missing speech provider disables dictation even with a linked module", async () => {
  const voice = await loadVoice({ isAvailable: () => false });
  expect(voice.supportsVoice()).toBe(false);
});

test("cancel drops transcripts already in transit from the device", async () => {
  const cancel = vi.fn(async () => {});
  const voice = await loadVoice({ isAvailable: () => true, listen: async () => "Today", cancel });
  const result = voice.listen("en-US");
  voice.cancelVoice();
  expect(await result).toBe("");
  expect(cancel).toHaveBeenCalledOnce();
});

test("only the current request can report a provider error", async () => {
  const voice = await loadVoice({
    isAvailable: () => true,
    listen: async () => { throw new Error("Permission denied"); },
  });
  const previous = voice.listen("en-US");
  const current = voice.listen("de-DE");
  expect(await previous).toBe("");
  await expect(current).rejects.toThrow("Permission denied");
});
