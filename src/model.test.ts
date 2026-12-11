import { describe, expect, it } from "vitest";
import {
  assertNoOverlap,
  createLobby,
  dateKey,
  DEMO_INVITE_CODE,
  DEMO_USER,
  initialState,
  joinLobby,
  leaveLobby,
  restoreState,
  timeEnd,
  updateLobby,
  type NewLobby,
} from "./model";

const input: NewLobby = {
  title: "Lunch with new friends",
  description: "A relaxed lunch.",
  category: "Just chatting",
  capacity: 4,
  date: dateKey(),
  time: "12:00",
  visibility: "public",
};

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
  it("allows back-to-back bookings and rejects overlaps", () => {
    const lunch = createLobby(input, DEMO_USER);
    expect(() =>
      assertNoOverlap([lunch], { ...input, time: "12:30" }, [DEMO_USER.id]),
    ).toThrow("overlaps");
    expect(() =>
      assertNoOverlap([lunch], { ...input, time: "12:45" }, [DEMO_USER.id]),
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

describe("local persistence", () => {
  it("restores memberships and saved lunches", () => {
    const state = initialState();
    state.user = DEMO_USER;
    state.saved = ["lunch-2"];
    state.lobbies[0] = joinLobby(state.lobbies[0], DEMO_USER);
    expect(restoreState(JSON.stringify(state))).toEqual(state);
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
