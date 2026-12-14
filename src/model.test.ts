import {
  createSeries, assertNoOverlap, assertTableFree, tablePlace, TABLE_NUMBERS, TABLE_ZONES,
  occupiedTables, createLobby, dateKey, DEMO_INVITE_CODE, DEMO_USER, getPastLunchMates,
  initialState, joinLobby, leaveLobby, normalizeLanguages, normalizeInterests, nearestOpening,
  recommendLunches, restoreState, restoreDemo, restoreStudent, openDay, suggestedStart, timeEnd, updateLobby, validWindow,
  MENSAS, DEFAULT_MENSA, userMensa, meetingSpotsFor, INTEREST_CATALOG, interestChoices,
  type NewLobby,
} from "./model";
import { describe, expect, it } from "vitest";

describe("demo discovery", () => {
  it("suggests the smallest time adjustment, keeping recommendation order for ties", () => {
    const [noon, quarterPast, halfPast, , one] = initialState().lobbies;
    const window = { date: dateKey(), start: "12:45", end: "13:30" };
    expect(nearestOpening([noon, quarterPast, one], window)).toBe(one);
    expect(nearestOpening([halfPast, one], window)).toBe(halfPast);
    expect(nearestOpening([], window)).toBeUndefined();
  });
  it("adds public tables for the next Mensa days to existing sessions only once", () => {
    const restored = restoreStudent(JSON.stringify(initialState()));
    for (const date of [openDay(1), openDay(2)]) {
      const tables = restored.lobbies.filter((lunch) => lunch.date === date);
      expect(tables.length).toBeGreaterThan(1);
      expect(tables.every((lunch) => lunch.visibility === "public" &&
        lunch.members.some(({ id }) => id === lunch.host.id))).toBe(true);
    }
    const future = restored.lobbies.find((lunch) => lunch.date === openDay(1))!;
    future.members.push(DEMO_USER);
    expect(restoreStudent(JSON.stringify(restored)).lobbies).toEqual(restored.lobbies);
  });
  it("offers a host a start within their break, avoiding days they already have lunch", () => {
    const booking = joinLobby(initialState().lobbies[0], DEMO_USER);
    const availability = { date: openDay(1), start: "12:15", end: "14:00" };
    expect(suggestedStart([booking], booking.date, { ...availability, date: booking.date })).toBeUndefined();
    expect(suggestedStart([booking], openDay(1), availability)).toBe("12:15");
    expect(suggestedStart([booking], openDay(2), availability)).toBe("12:00");
  });
});

const input: NewLobby = {
  title: "Lunch with new friends",
  tableNumber: 1,
  description: "A relaxed lunch.",
  category: "Just chatting",
  languages: ["English"],
  capacity: 4,
  date: dateKey(),
  time: "12:00",
  visibility: "public",
};

describe("Mensa tables", () => {
  it("lets groups meet without assigning or blocking a table, including after reload", () => {
    const { tableNumber, ...withoutTable } = input;
    const series = createSeries([], withoutTable, DEMO_USER, "weekly");
    const another = createLobby(withoutTable, initialState().lobbies[0].host);
    const joined = joinLobby(another, initialState().lobbies[1].host);
    expect(() => assertTableFree(series, joined)).not.toThrow();
    expect(occupiedTables([...series, joined], input).size).toBe(0);
    const state = restoreDemo(JSON.stringify({ ...initialState(), lobbies: [...series, joined] }));
    for (const lunch of [...series, joined]) {
      const restored = state.lobbies.find(item => item.id === lunch.id)!;
      expect(restored.tableNumber).toBeUndefined();
      expect(restored.members).toEqual(lunch.members);
    }
    const numbered = updateLobby(series[0], { ...input, tableNumber }, DEMO_USER);
    expect(occupiedTables([numbered], input)).toContain(tableNumber);
    const cleared = updateLobby(numbered, withoutTable, DEMO_USER);
    expect(cleared.tableNumber).toBeUndefined();
  });

  it("maps 96 meeting points to distinct rows and positions in four sections", () => {
    expect(TABLE_NUMBERS).toHaveLength(96);
    expect(TABLE_ZONES).toHaveLength(4);
    const places = TABLE_NUMBERS.map(tablePlace);
    expect(new Set(places.map(({ zone, row, seat }) => [zone.name, row, seat].join("-"))).size).toBe(96);
    expect(places[95]).toMatchObject({ row: 4, seat: 6 });
    expect(createLobby({ ...input, tableNumber: 96 }, DEMO_USER).tableNumber).toBe(96);
  });
  it("keeps the host’s table through joining, leaving, editing and restoring", () => {
    const state = initialState();
    const host = createLobby({ ...input, tableNumber: 16 }, DEMO_USER);
    const guest = state.lobbies[1].host;
    const joined = joinLobby(host, guest);
    expect(joined.tableNumber).toBe(16);
    expect(leaveLobby(joined, guest.id).tableNumber).toBe(16);
    const moved = updateLobby(joined, { ...input, tableNumber: 2 }, DEMO_USER);
    state.lobbies.push(moved);
    expect(restoreState(JSON.stringify(state)).lobbies.at(-1)).toMatchObject({
      tableNumber: 2, members: joined.members,
    });
  });
  it.each([0, 97, 1.5])("rejects invalid table %s", (tableNumber) => {
    expect(() => createLobby({ ...input, tableNumber }, DEMO_USER)).toThrow(/table/i);
  });
  it("keeps a table for one group per day, including invite-only lunches, and allows edits", () => {
    const original = createLobby({ ...input, visibility: "private" }, DEMO_USER);
    const other = { ...original, id: "another", time: "12:30" };
    expect(occupiedTables([original], other)).toContain(1);
    expect(() => assertTableFree([original], other)).toThrow(/table/i);
    expect(() => assertTableFree([original], { ...other, time: "13:15" })).toThrow(/table/i);
    expect(() => assertTableFree([original], { ...other, date: openDay(1) })).not.toThrow();
    expect(() => assertTableFree([original], original)).not.toThrow();
  });
  it("upgrades old sessions without losing bookings or assigning conflicting tables", () => {
    const state = initialState();
    state.lobbies[0] = joinLobby(state.lobbies[0], DEMO_USER);
    const old = state.lobbies.map(({ tableNumber, ...rest }) => rest);
    const upgraded = restoreDemo(JSON.stringify({ ...state, lobbies: old }));
    expect(upgraded.lobbies[0].members).toContainEqual(DEMO_USER);
    for (const lunch of upgraded.lobbies) {
      if (lunch.location === DEFAULT_MENSA) {
        expect(lunch.tableNumber).toBeGreaterThanOrEqual(1);
        expect(lunch.tableNumber).toBeLessThanOrEqual(96);
      } else {
        expect(lunch.tableNumber).toBeUndefined();
      }
      expect(() => assertTableFree(upgraded.lobbies, lunch)).not.toThrow();
    }
    expect(restoreDemo(JSON.stringify(upgraded))).toEqual(upgraded);
  });
});

describe("lunch membership", () => {
  it("joins once and frees a seat when leaving", () => {
    const lobby = initialState().lobbies[0];
    const joined = joinLobby(lobby, DEMO_USER);
    expect(joined.members).toHaveLength(lobby.members.length + 1);
    expect(joinLobby(joined, DEMO_USER)).toBe(joined);
    expect(leaveLobby(joined, DEMO_USER.id).members).toEqual(lobby.members);
  });
  it("never overfills a table", () => {
    expect(() => joinLobby(initialState().lobbies[5], DEMO_USER)).toThrow(
      "full",
    );
  });
  it("requires an invite for private lunches", () => {
    const lobby = {
      ...initialState().lobbies[0],
      visibility: "private" as const,
    };
    expect(() => joinLobby(lobby, DEMO_USER)).toThrow("invite");
    expect(() => joinLobby(lobby, DEMO_USER, "wrong")).toThrow("invite");
    expect(
      joinLobby(lobby, DEMO_USER, lobby.inviteCode.toLowerCase()).members,
    ).toHaveLength(5);
  });
  it("provides an invite-only fixture that is joinable with the demo code", () => {
    const lunch = initialState().lobbies.find((lobby) => lobby.inviteCode === DEMO_INVITE_CODE)!;
    expect(lunch.visibility).toBe("private");
    expect(() => joinLobby(lunch, DEMO_USER)).toThrow("invite");
    expect(joinLobby(lunch, DEMO_USER, DEMO_INVITE_CODE).members).toContain(DEMO_USER);
  });
  it("keeps hosts from silently leaving their lunch", () => {
    const lobby = createLobby(input, DEMO_USER);
    expect(() => leaveLobby(lobby, DEMO_USER.id)).toThrow("hosting");
  });
});

describe("Garching pilot rules", () => {
  it("creates a lunch with the host and a unique invite", () => {
    const lobby = createLobby(input, DEMO_USER);
    expect(lobby.location).toBe("Mensa Garching");
    expect(lobby.members).toEqual([DEMO_USER]);
    expect(lobby.inviteCode).toMatch(/^LL-/);
  });
  it("requires a conversation language when hosting", () => {
    expect(() => createLobby({ ...input, languages: [] }, DEMO_USER)).toThrow("language");
  });
  it("uses 45-minute slots with a final start of 13:15", () => {
    const lunch = createLobby({ ...input, time: "13:15" }, DEMO_USER);
    expect(timeEnd(lunch.time)).toBe("14:00");
    expect(timeEnd("12:00")).toBe("12:45");
  });
  it.each(["10:45", "13:30", "13:45", "14:00", "25:00"])(
    "rejects a start time of %s",
    (time) => {
      expect(() => createLobby({ ...input, time }, DEMO_USER)).toThrow(
        "start time",
      );
    },
  );
  it.each([1, 9, 3.5])("rejects a capacity of %s", (capacity) => {
    expect(() => createLobby({ ...input, capacity }, DEMO_USER)).toThrow(
      "between 2 and 8",
    );
  });
  it("rejects empty names and past dates", () => {
    expect(() => createLobby({ ...input, title: "   " }, DEMO_USER)).toThrow(
      "title",
    );
    expect(() =>
      createLobby({ ...input, date: "2020-01-01" }, DEMO_USER),
    ).toThrow("future");
  });
  it("keeps one lunch per day because lunches have no fixed end", () => {
    const lunch = createLobby(input, DEMO_USER);
    expect(() =>
      assertNoOverlap([lunch], { ...input, time: "13:15" }, [DEMO_USER.id]),
    ).toThrow("already have a lunch that day");
    expect(() =>
      assertNoOverlap([lunch], { ...input, date: openDay(1) }, [DEMO_USER.id]),
    ).not.toThrow();
    expect(() => assertNoOverlap([lunch], lunch, [DEMO_USER.id])).not.toThrow();
  });
  it("keeps an edited lunch's members, identity, and invitation", () => {
    const lunch = createLobby(input, DEMO_USER);
    const updated = updateLobby(lunch, { ...input, time: "11:00" }, DEMO_USER);
    expect(updated).toMatchObject({
      id: lunch.id,
      members: lunch.members,
      inviteCode: lunch.inviteCode,
      time: "11:00",
    });
    expect(() => updateLobby(lunch, input, { ...DEMO_USER, id: "guest" })).toThrow("host");
  });
});

describe("recommendations", () => {
  it("prioritizes topic matches and otherwise sorts shared languages by time", () => {
    const matches = recommendLunches(
      initialState().lobbies,
      { languages: ["English"], topics: ["Outdoors"] },
      DEMO_USER.id,
    );
    expect(matches.map((match) => match.lobby.id)).toEqual(["lunch-4", "lunch-1", "lunch-2"]);
    expect(matches[0]).toMatchObject({ topicMatch: true, sharedLanguages: ["English"] });
  });
  it("updates suggestions when the language or topic changes", () => {
    const { lobbies } = initialState();
    expect(recommendLunches(lobbies, { languages: ["Spanish"], topics: [] }, DEMO_USER.id)
      .map((match) => match.lobby.id)).toEqual(["lunch-5"]);
    expect(recommendLunches(lobbies, { languages: ["English"], topics: [] }, DEMO_USER.id)[0].lobby.id).toBe("lunch-1");
    expect(recommendLunches(lobbies, { languages: ["Ukrainian"], topics: [] }, DEMO_USER.id)).toEqual([]);
  });
  it("excludes past and overlapping lunches and lunches already joined", () => {
    const { lobbies } = initialState();
    lobbies[0] = joinLobby(lobbies[0], DEMO_USER);
    lobbies.push({ ...lobbies[1], id: "past", date: dateKey(-1) });
    const matches = recommendLunches(lobbies, { languages: ["English"], topics: [] }, DEMO_USER.id);
    expect(matches).toEqual([]);
  });
  it("uses only today's lunches that fit the whole 45-minute slot", () => {
    const { lobbies } = initialState();
    const window = { start: "12:45", end: "13:45" };
    expect(validWindow(window)).toBe(true);
    expect(validWindow({ start: "12:45", end: "13:15" })).toBe(false);
    const future = { ...lobbies[4], id: "tomorrow", date: dateKey(1) };
    const matches = recommendLunches([...lobbies, future], { languages: [], topics: [] }, DEMO_USER.id, { availability: window });
    expect(matches.map((match) => match.lobby.id)).toEqual(["lunch-5"]);
  });
  it("elevates familiar lunch-mates ahead of earlier times within the same interest tier", () => {
    const { lobbies } = initialState();
    const first = { ...lobbies[3], time: "11:00" };
    const familiar = { ...lobbies[1], time: "12:00" };
    const past = lobbies.find((lunch) => lunch.id === "demo-past-1")!;
    const sessions = [first, familiar, past];
    expect(getPastLunchMates(sessions, DEMO_USER.id).map((person) => person.name)).toEqual(["Sophie", "Daniel"]);
    const matches = recommendLunches(sessions, { languages: ["English"], topics: [] }, DEMO_USER.id);
    expect(matches.map((match) => match.lobby.id)).toEqual([familiar.id, first.id]);
    expect(matches[0].pastLunchMates.map((person) => person.name)).toEqual(["Daniel"]);
  });
  it("uses saved friends to rank lunches that both include a past lunch-mate", () => {
    const { lobbies } = initialState();
    const past = lobbies.find((lunch) => lunch.id === "demo-past-1")!;
    const earlier = { ...lobbies[0], members: [past.members[0]], time: "11:00" };
    const later = { ...lobbies[1], members: [past.members[1]], time: "12:00" };
    const sessions = [earlier, later, past];
    const preferences = { languages: ["English"], topics: [] };
    expect(recommendLunches(sessions, preferences, DEMO_USER.id)[0].lobby.id).toBe(earlier.id);
    expect(recommendLunches(sessions, preferences, DEMO_USER.id, { friends: ["daniel"] })[0].lobby.id).toBe(later.id);
  });
  it("accepts custom conversation languages and matches without case sensitivity", () => {
    expect(normalizeLanguages(["English", "english", "Catalan", " catalan ", "%%%"])).toEqual(["English", "Catalan"]);
    const lobby = { ...initialState().lobbies[0], languages: ["Catalan"] };
    expect(recommendLunches([lobby], { languages: ["catalan"], topics: [] }, DEMO_USER.id)).toHaveLength(1);
  });
});

describe("local persistence", () => {
  it("restores memberships and saved lunches", () => {
    const state = initialState();
    state.user = DEMO_USER;
    state.saved = ["lunch-2"];
    state.lobbies[0] = joinLobby(state.lobbies[0], DEMO_USER);
    expect(restoreState(JSON.stringify(state))).toEqual(state);
  });
  it("stores preferences without resetting existing demo data", () => {
    const state = initialState();
    state.user = DEMO_USER;
    state.preferences = { languages: ["English", "German"], topics: ["Outdoors"] };
    state.saved = ["lunch-3"];
    expect(restoreState(JSON.stringify(state))).toEqual(state);
  });
  it("restores past lunch-mate friends and discards yesterday's availability", () => {
    const state = initialState();
    state.friends = ["sophie", "never-met", "sophie"];
    state.availability = { start: "12:00", end: "13:15", date: dateKey(-1) };
    const restored = restoreState(JSON.stringify(state));
    expect(restored.friends).toEqual(["sophie"]);
    expect(restored.availability).toBeNull();
    state.availability.date = dateKey();
    expect(restoreState(JSON.stringify(state)).availability).toEqual(state.availability);
  });
  it("refreshes unbooked fictional lunches for a later demo day", () => {
    const state = initialState();
    state.lobbies[0].date = dateKey(-1);
    state.lobbies[1] = { ...joinLobby(state.lobbies[1], DEMO_USER), date: dateKey(-1) };
    const restored = restoreState(JSON.stringify(state));
    expect(restored.lobbies[0].date).toBe(dateKey());
    expect(restored.lobbies[1].date).toBe(dateKey(-1));
  });
  it("updates the legacy language fixture without losing its membership", () => {
    const state = initialState();
    const previous = {
      ...joinLobby(state.lobbies[2], DEMO_USER),
      category: "Languages",
      title: "Old language table",
      language: "German & English",
    };
    const restored = restoreState(JSON.stringify({
      ...state,
      lobbies: state.lobbies.map((lobby) => lobby.id === previous.id ? previous : lobby),
    }));
    expect(restored.lobbies[2]).toMatchObject({
      title: "What's good around campus?",
      category: "Campus life",
      members: previous.members,
    });
    expect(restored.lobbies[2]).not.toHaveProperty("language");
  });
  it.each([null, "broken", "{}", '{"lobbies":[{}],"saved":[],"feedback":[]}'])(
    "recovers safely from malformed storage: %s",
    (raw) => {
      expect(restoreState(raw).lobbies).toHaveLength(initialState().lobbies.length);
    },
  );
});

describe("meeting landmarks", () => {
  it("defaults older bookings to a known landmark, independent of the table", () => {
    const raw = initialState();
    const lobbies = raw.lobbies.map(lunch => ({ ...lunch, meetingSpot: "Unknown" }));
    expect(restoreState(JSON.stringify({ ...raw, lobbies })).lobbies[0].meetingSpot).toBe("Main stairs");
    expect(createLobby(input, DEMO_USER).meetingSpot).toBe("Main stairs");
  });
  it("keeps the landmark through repeat bookings, reloads and table changes", () => {
    let count = 0;
    const series = createSeries([], { ...input, meetingSpot: "Courtyard" }, DEMO_USER, "weekly",
      bytes => String(++count).padStart(bytes * 2, "0"));
    expect(series[0].inviteCode).toBe("LL-00000002");
    const saved = restoreDemo(JSON.stringify({ ...initialState(), lobbies: series }));
    for (const lunch of series) {
      expect(saved.lobbies.find(item => item.id === lunch.id)?.meetingSpot).toBe("Courtyard");
    }
    const moved = updateLobby(series[0], { ...input, meetingSpot: "Windows", tableNumber: undefined }, DEMO_USER);
    expect(moved.meetingSpot).toBe("Windows");
    expect(moved.tableNumber).toBeUndefined();
  });
});

describe("campus Mensa scoping and migration", () => {
  it("defaults older preferences and lobbies without a Mensa to Mensa Garching", () => {
    expect(DEFAULT_MENSA).toBe("Mensa Garching");
    expect(userMensa(null)).toBe("Mensa Garching");
    expect(userMensa({ languages: ["English"], topics: ["Outdoors"] })).toBe("Mensa Garching");

    const legacy = initialState();
    legacy.lobbies = legacy.lobbies.filter((l) => l.location === "Mensa Garching");
    legacy.lobbies[0] = joinLobby(legacy.lobbies[0], DEMO_USER);
    const stripped = {
      ...legacy,
      preferences: { languages: ["English"], topics: ["Tech & ideas"] },
      lobbies: legacy.lobbies.map(({ location: _loc, tags: _tags, ...rest }) => rest),
    };
    const restored = restoreDemo(JSON.stringify(stripped));
    expect(userMensa(restored.preferences)).toBe("Mensa Garching");
    expect(restored.lobbies.find((l) => l.id === "lunch-1")?.members).toContainEqual(DEMO_USER);
    expect(restored.lobbies.find((l) => l.id === "lunch-1")?.location).toBe("Mensa Garching");
    expect(restored.lobbies.some((l) => l.location === "Mensa Arcisstraße")).toBe(true);
  });

  it("scopes discovery and hosting to the selected Mensa while keeping table conflicts venue-local", () => {
    const arcis = MENSAS.find((m) => m.name === "Mensa Arcisstraße")!;
    expect(meetingSpotsFor(arcis.name).length).toBeGreaterThan(0);

    const hosted = createLobby({
      ...input,
      location: arcis.name,
      meetingSpot: meetingSpotsFor(arcis.name)[1].name,
      tableNumber: undefined,
      tags: ["Startups & entrepreneurship"],
    }, DEMO_USER);
    expect(hosted.location).toBe("Mensa Arcisstraße");
    expect(hosted.meetingSpot).toBe(meetingSpotsFor(arcis.name)[1].name);

    const garchingMatches = recommendLunches(
      [hosted, ...initialState().lobbies],
      { languages: ["English"], topics: [], mensa: "Mensa Garching" },
      "other-user",
    );
    expect(garchingMatches.every((m) => m.lobby.location === "Mensa Garching")).toBe(true);

    const arcisMatches = recommendLunches(
      [hosted, ...initialState().lobbies],
      { languages: ["English"], topics: [], mensa: "Mensa Arcisstraße" },
      "other-user",
    );
    expect(arcisMatches.length).toBeGreaterThan(0);
    expect(arcisMatches.every((m) => m.lobby.location === "Mensa Arcisstraße")).toBe(true);
    expect(arcisMatches.some((m) => m.lobby.id === hosted.id)).toBe(true);
  });
});

describe("searchable interests and ranking", () => {
  it("normalizes custom interests and ships an expanded curated catalog", () => {
    expect(INTEREST_CATALOG.length).toBeGreaterThanOrEqual(24);
    expect(normalizeInterests(["Hiking & Alps", "hiking & alps", "Formula Student", "  formula student ", "???"])).toEqual([
      "Hiking & Alps",
      "Formula Student",
    ]);
  });

  it("ranks exact interest matches above broad topic matches and orders by shared interest count", () => {
    const base = initialState().lobbies[0];
    const twoHits: typeof base = {
      ...base,
      id: "two-hits",
      time: "13:00",
      category: "Tech & ideas",
      tags: ["AI & machine learning", "Robotics & hardware"],
    };
    const oneHit: typeof base = {
      ...base,
      id: "one-hit",
      time: "12:00",
      category: "Tech & ideas",
      tags: ["AI & machine learning"],
    };
    const categoryOnly: typeof base = {
      ...base,
      id: "cat-only",
      time: "11:15",
      category: "Tech & ideas",
      title: "General coding chat",
      description: "Chat about coursework.",
      tags: ["Student clubs"],
    };
    const unrelated: typeof base = {
      ...base,
      id: "unrelated",
      time: "11:00",
      category: "Gaming",
      title: "Chess at noon",
      description: "Bring a board.",
      tags: ["Chess & strategy"],
    };

    const ranked = recommendLunches(
      [unrelated, categoryOnly, oneHit, twoHits],
      {
        languages: ["English"],
        topics: [],
        interests: ["AI & machine learning", "Robotics & hardware"],
      },
      DEMO_USER.id,
    );
    expect(ranked.map((m) => m.lobby.id)).toEqual(["two-hits", "one-hit", "cat-only", "unrelated"]);
    expect(ranked[0].sharedInterests).toEqual(["AI & machine learning", "Robotics & hardware"]);
    expect(ranked[2].topicMatch).toBe(true);
    expect(ranked[2].sharedInterests).toEqual([]);
  });
});

it("offers varied suggestions and searchable custom interests across every topic", () => {
  expect(new Set(INTEREST_CATALOG.map(i => i.name)).size).toBeGreaterThanOrEqual(54);
  expect(new Set(interestChoices([], "").map(name => INTEREST_CATALOG.find(i => i.name === name)?.category)).size).toBe(9);
  expect(interestChoices([], "tech")).toContain("Tech & ideas");
  expect(interestChoices(["Urban gardening"], "")[0]).toBe("Urban gardening");
  expect(interestChoices([], "", "Gaming")).toContain("Chess & strategy");
  expect(interestChoices([], "music")).toContain("Live music & concerts");
});
