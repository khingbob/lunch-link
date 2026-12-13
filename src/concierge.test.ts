import { Readable } from "node:stream";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { dateKey, DEMO_USER, restoreDemo, type Demo } from "./model";
import { askConcierge } from "../packages/lunch-core/src/concierge";
import { conciergeMiddleware } from "../server/concierge";

function demo(): Demo {
  return { ...restoreDemo(null), user: DEMO_USER, preferences: {
    languages: ["English"], topics: [], interests: ["Side projects"],
  } };
}

beforeEach(() => vi.stubGlobal("fetch", async () => new Response(null, { status: 204 })));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it.each([
  ["Side projects in English after noon", "lunch-2"],
  ["A quiet lunch at 12:30", "lunch-4"],
  ["Meet new people at noon", "lunch-1"],
  ["Heute um halb eins auf Deutsch zum Wandern", "lunch-4"],
  ["Lunch from twelve to one", "lunch-2"],
  ["Zwischen zwölf und dreizehn Uhr über KI reden", "lunch-2"],
  ["English before 1 pm, first-timer friendly", "lunch-1"],
  ["I'm free 12:30–13:15", "lunch-4"],
  ["Lunch at one with Spanish speakers", "lunch-5"],
  ["A quiet table at half past twelve", "lunch-4"],
  ["The day after tomorrow at one", "campus-day-" + dateKey(2) + "-1"],
  ["Tomorrow at one", "campus-day-" + dateKey(1) + "-1"],
  ["Übermorgen um dreizehn Uhr", "campus-day-" + dateKey(2) + "-1"],
  ["Morgen um 13 Uhr", "campus-day-" + dateKey(1) + "-1"],
])("finds one local table for %s", async (text, id) => {
  const state = demo();
  const original = structuredClone(state);
  const match = await askConcierge(state, text, "");
  expect(match).toMatchObject({ source: "local", lunch: { id } });
  expect(state).toEqual(original);
});

it.each([
  "Board games", "At 11:15", "Lunch after 1:15 pm", "Lunch at 12:00 in German",
  "A quiet table at noon", "With my friends", "12:30 to 1", "Nur 30 Minuten",
  "Lunch at 12 am", "Nur dreißig Minuten", "Tell me about AI at noon", "A 30-minute break",
  "At one with English speakers", "Only half an hour", "AI before 12:59", "Lunch at Arcisstraße", "After 14:00",
])("does not substitute an unrelated or unavailable table for %s", async text => {
  const result = await askConcierge(demo(), text, "");
  expect(result.lunch).toBeUndefined();
  expect(result.reason).toBeTruthy();
});

it("explains the minimum length of a break", async () => {
  for (const query of ["I have 30 minutes at noon", "A 30-minute break", "Nur dreißig Minuten"])
    expect((await askConcierge(demo(), query, "")).reason).toContain("45");
});

it("checks actual friendships and leaves names out of the explanation", async () => {
  const result = await askConcierge({ ...demo(), friends: ["sophie"] }, "With a friend", "");
  expect(result.lunch?.id).toBe("lunch-1");
  expect(result.reason).toMatch(/friend/i);
  expect(result.reason).not.toMatch(/sophie|daniel|alex/i);
});

it("uses the chosen Mensa and recognized languages", async () => {
  const state = demo();
  state.preferences!.mensa = "Mensa Arcisstraße";
  expect((await askConcierge(state, "Brettspiele auf Spanisch", "")).lunch?.id).toBe("arcis-3");
});

it("requires the whole lunch to fit manual breaks or the overriding imported timetable", async () => {
  const state = demo();
  const date = dateKey(1);
  state.dayBreaks[date] = { date, start: "11:00", end: "12:15" };
  const ask = () => askConcierge(state, "Tomorrow at 11:45", "");
  expect((await ask()).lunch).toBeUndefined();
  state.timetable[date] = [{ date, start: "11:45", end: "12:30" }];
  expect((await ask()).lunch?.date).toBe(date);
  state.timetable[date] = [];
  expect((await ask()).lunch).toBeUndefined();
});

it("checks bookings at other venues and excludes reserved or waitlisted seats", async () => {
  const state = demo();
  const slot = state.lobbies.find(l => l.id === "lunch-2")!;
  const ask = () => askConcierge(state, "AI today", "");
  slot.reserved = true;
  expect((await ask()).lunch).toBeUndefined();
  slot.reserved = false;
  slot.waitlist = { position: 1, offered: true };
  expect((await ask()).lunch).toBeUndefined();
  delete slot.waitlist;
  state.lobbies.find(l => l.id === "arcis-1")!.members.push(DEMO_USER);
  expect((await ask()).lunch).toBeUndefined();
});

const filters = { day: 1, start: "13:00", end: null, interest: null, language: null, mood: null, friends: false };

it("sends only the entered text and applies extracted filters locally", async () => {
  const text = "Late in the day following this one";
  const request = vi.fn(async () => Response.json(filters));
  vi.stubGlobal("fetch", request);
  const result = await askConcierge(demo(), text, "http://example.test");
  expect(request).toHaveBeenCalledWith("http://example.test/api/concierge",
    expect.objectContaining({ body: JSON.stringify({ text }) }));
  expect(result).toMatchObject({ source: "ai", lunch: { date: dateKey(1), time: "13:00" } });
});

it("never lets model output replace explicit times, bookings or venue constraints", async () => {
  vi.stubGlobal("fetch", async () => Response.json(filters));
  const result = await askConcierge(demo(), "Today at noon", "");
  expect(result.lunch?.id).toBe("lunch-1");
  const state = demo();
  state.timetable[dateKey(1)] = [];
  expect((await askConcierge(state, "Late tomorrow", "")).lunch).toBeUndefined();
});

it("falls back on malformed responses, HTTP errors or offline devices", async () => {
  for (const response of [
    async () => Response.json({ ...filters, start: "27:12" }),
    async () => Response.json({ lunch: { id: "fake" } }),
    async () => Response.json(filters, { status: 503 }),
    async () => { throw new Error("offline"); },
  ]) {
    vi.stubGlobal("fetch", response);
    expect(await askConcierge(demo(), "Quiet lunch", "")).toMatchObject({
      source: "local", lunch: { id: "lunch-4" },
    });
  }
});

it("falls back locally when the remote service times out", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", (_: string, { signal }: RequestInit) =>
    new Promise((_, reject) => signal!.addEventListener("abort", () => reject(new Error("timeout")))));
  const result = askConcierge(demo(), "Quiet lunch", "");
  await vi.advanceTimersByTimeAsync(10_000);
  expect(await result).toMatchObject({ source: "local", lunch: { id: "lunch-4" } });
});

it("returns no suggestion after cancellation", async () => {
  const controller = new AbortController();
  const result = askConcierge(demo(), "Lunch", "", controller.signal);
  controller.abort();
  expect((await result).lunch).toBeUndefined();
});

async function post(body: unknown) {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    url: "/api/concierge", method: "POST", headers: { "content-type": "application/json" },
  });
  const reply = { statusCode: 200, setHeader() {}, body: "", end(data = "") { this.body = data; } };
  await conciergeMiddleware()(req as never, reply as never, () => { throw Error("Unexpected route"); });
  return reply;
}

it("does no provider work without a key or for oversized input", async () => {
  const provider = vi.fn();
  vi.stubGlobal("fetch", provider);
  vi.stubEnv("OPENAI_API_KEY", "");
  expect((await post({ text: "Late lunch" })).statusCode).toBe(204);
  vi.stubEnv("OPENAI_API_KEY", "test-only");
  expect((await post({ text: "x".repeat(9000) })).statusCode).toBe(400);
  expect(provider).not.toHaveBeenCalled();
});

it("returns only validated structured filters from the provider", async () => {
  vi.stubEnv("OPENAI_API_KEY", "test-only");
  vi.stubEnv("OPENAI_MODEL", "test-model");
  const upstream = (data: unknown) => Response.json({ output: [
    { type: "reasoning" },
    { type: "message", content: [{ type: "output_text", text: JSON.stringify(data) }] },
  ] });
  const provider = vi.fn<typeof fetch>().mockResolvedValueOnce(upstream(filters))
    .mockResolvedValueOnce(upstream({ ...filters, action: "book" }));
  vi.stubGlobal("fetch", provider);
  const reply = await post({ text: "Late tomorrow", contacts: ["Private"] });
  expect(JSON.parse(reply.body)).toEqual(filters);
  const payload = JSON.parse(String(provider.mock.calls[0][1]!.body));
  expect(payload).toMatchObject({ model: "test-model", input: "Late tomorrow", store: false,
    text: { format: { type: "json_schema", strict: true } } });
  expect(JSON.stringify(payload)).not.toContain("Private");
  expect((await post({ text: "Lunch" })).statusCode).toBe(204);
});
