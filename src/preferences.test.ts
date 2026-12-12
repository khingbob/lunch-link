import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER, dateKey, restoreDemo } from "./model";
import { InterestOptions, MensaSelector, PreferenceForm } from "./PreferenceForm";
import { TableSign } from "./LunchPicks";

describe("registration preferences UI", () => {
  it("starts onboarding with Mensa selection and live match counts for that venue", () => {
    const { lobbies } = restoreDemo(null);
    const markup = renderToStaticMarkup(createElement(PreferenceForm, {
      lobbies,
      userId: DEMO_USER.id,
      friends: [],
      availability: null,
      onSave() {},
      onBack() {},
    }));
    expect(markup).toContain("Which Mensa do you eat at?");
    expect(markup).toContain("Mensa Garching");
    expect(markup).toContain("Mensa Arcisstraße");
    expect(markup).toContain("Mensa Weihenstephan");
    expect(markup).toContain("lunches match your choices at Garching today");
  });

  it("renders searchable interest chips and preserves selected Mensa", () => {
    const { lobbies } = restoreDemo(null);
    const arcisMarkup = renderToStaticMarkup(createElement(PreferenceForm, {
      preferences: { mensa: "Mensa Arcisstraße", languages: ["English"], topics: [], interests: ["AI & machine learning"] },
      lobbies,
      userId: DEMO_USER.id,
      friends: [],
      availability: null,
      onSave() {},
      onBack() {},
    }));
    expect(arcisMarkup).toContain("at Arcisstraße today");

    const chips = renderToStaticMarkup(createElement(InterestOptions, {
      selected: ["Formula Student"],
      onChange() {},
    }));
    expect(chips).toContain('aria-label="Search or add an interest"');
    expect(chips).toContain("Formula Student");
    expect(chips).toContain("Show all interests");

    const selector = renderToStaticMarkup(createElement(MensaSelector, {
      selected: "Mensa Weihenstephan",
      onSelect() {},
    }));
    expect(selector).toContain("Maximus-von-Imhof-Forum 5");
  });

  it("renders the selected Mensa and floor on the table sign", () => {
    const sign = renderToStaticMarkup(createElement(TableSign, {
      lunch: {
        id: "arcis-1",
        title: "Coffee & thesis ideas",
        description: "",
        category: "Tech & ideas",
        languages: ["English"],
        capacity: 5,
        date: dateKey(),
        time: "12:00",
        location: "Mensa Arcisstraße",
        meetingSpot: "Foyer stairs",
        visibility: "public",
        inviteCode: "LL-ARCIS1",
        host: DEMO_USER,
        members: [DEMO_USER],
      },
      onBack() {},
    }));
    expect(sign).toContain("LunchLink · Mensa Arcisstraße");
    expect(sign).toContain("Foyer stairs");
    expect(sign).toContain("Foyer");
    expect(sign).not.toContain("Mensa Garching");
  });
});
