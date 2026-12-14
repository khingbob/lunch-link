import { describe, expect, it } from "vitest";
import {
  createLobby, DEMO_USER, type NewLobby, createSeries, joinSeries, seriesDates, seriesFrom,
} from "./model";

const lunch: NewLobby = {
  title: "Friday catch-up",
  description: "",
  languages: ["English"],
  category: "Campus life",
  time: "12:00",
  date: "2099-12-18",
  tableNumber: 8,
  capacity: 2,
  visibility: "public",
};
const host = { id: "host", name: "Sam", avatar: 3 };

describe("regular lunches", () => {
  it("counts four weeks from the selected date, including the first day", () => {
    expect(seriesDates("2099-12-18", "weekly")).toEqual([
      "2099-12-18", "2099-12-25", "2100-01-01", "2100-01-08",
    ]);
    expect(seriesDates("2099-12-18", "fortnightly")).toEqual(["2099-12-18", "2100-01-01"]);
    // Daily lunches skip weekends, when the Mensa is closed.
    const days = seriesDates("2028-02-28", "daily");
    expect(days).toHaveLength(20);
    expect(days.slice(0, 3)).toEqual(["2028-02-28", "2028-02-29", "2028-03-01"]);
    expect(days).not.toContain("2028-03-04");
    expect(days.at(-1)).toBe("2028-03-24");
    expect(seriesDates("2099-12-19", "weekly")).toEqual([]);
  });

  it("allows a cleared date field without silently scheduling an invalid date", () => {
    expect(seriesDates("", "weekly")).toEqual([]);
    expect(() => createSeries([], { ...lunch, date: "2099-02-30" }, host, "daily")).toThrow(/date/i);
  });

  it("keeps single lunches separate and returns only new dates", () => {
    const other = createLobby({ ...lunch, time: "11:15", tableNumber: 9 }, { id: "other", name: "Ana", avatar: 4 });
    const created = createSeries([other], lunch, host, "once");
    expect(created).toHaveLength(1);
    expect(created[0].date).toBe(lunch.date);
    expect(created[0].series).toBeUndefined();
    expect(seriesFrom([other, ...created], created[0])).toEqual(created);
  });

  it("keeps one group and table with distinct booking IDs and links for each date", () => {
    const dates = createSeries([], lunch, host, "weekly");
    expect(dates).toHaveLength(4);
    expect(new Set(dates.map((item) => item.id)).size).toBe(4);
    expect(new Set(dates.map((item) => item.inviteCode)).size).toBe(4);
    for (const date of dates) {
      expect(date.series).toEqual({ frequency: "weekly", id: dates[0].series?.id });
      expect(date.tableNumber).toBe(8);
      expect(date.members).toEqual([host]);
    }
  });

  it("refuses a table conflict or host conflict even on the last date", () => {
    const taken = createLobby({ ...lunch, date: "2100-01-08", time: "12:30" }, DEMO_USER);
    expect(() => createSeries([taken], lunch, host, "weekly")).toThrow(/table 8/i);
    expect(() => createSeries([taken], { ...lunch, tableNumber: 7 }, DEMO_USER, "weekly")).toThrow(/already have a lunch/i);
  });

  it("orders the remaining dates and excludes another series with the same title", () => {
    const dates = createSeries([], lunch, host, "weekly");
    const other = createSeries([], { ...lunch, time: "13:00" }, host, "weekly");
    expect(seriesFrom([...other, ...dates].reverse(), dates[1])).toEqual(dates.slice(1));
  });

  it("can join once then upgrade to all later dates, preserving the earlier group", () => {
    const dates = createSeries([], lunch, host, "weekly");
    const once = joinSeries(dates, dates[1], DEMO_USER, false);
    expect(once.map((date) => date.members.length)).toEqual([1, 2, 1, 1]);
    const regular = joinSeries(once, once[1], DEMO_USER, true);
    expect(regular.map((date) => date.members.length)).toEqual([1, 2, 2, 2]);
    expect(dates.map((date) => date.members.length)).toEqual([1, 1, 1, 1]);
  });

  it("checks all dates before committing any seats", () => {
    const dates = createSeries([], lunch, host, "weekly");
    const conflict = createLobby({ ...lunch, date: "2100-01-08", tableNumber: 3 }, DEMO_USER);
    expect(() => joinSeries([...dates, conflict], dates[0], DEMO_USER, true)).toThrow(/already have a lunch/i);
    dates[3].members.push({ id: "friend", name: "Ben", avatar: 6 });
    expect(() => joinSeries(dates, dates[0], DEMO_USER, true)).toThrow(/full/i);
    expect(dates.map((date) => date.members.length)).toEqual([1, 1, 1, 2]);
  });

  it("requires a valid invitation for the selected private date to join a private series", () => {
    const dates = createSeries([], { ...lunch, visibility: "private" }, host, "weekly");
    expect(() => joinSeries(dates, dates[1], DEMO_USER, true, dates[0].inviteCode)).toThrow(/code/i);
    const joined = joinSeries(dates, dates[1], DEMO_USER, true, dates[1].inviteCode);
    expect(joined.map((date) => date.members.length)).toEqual([1, 2, 2, 2]);
  });

  it("does not grant private access from a public date", () => {
    const dates = createSeries([], lunch, host, "weekly");
    dates[2].visibility = "private";
    expect(() => joinSeries(dates, dates[1], DEMO_USER, true)).toThrow(/code/i);
  });
});
