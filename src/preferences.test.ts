import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER, dateKey, restoreDemo } from "./model";
import { InterestOptions, MensaSelector, PreferenceForm } from "./PreferenceForm";
import { TableSign } from "./LunchPicks";

describe("registration preferences UI", () => {
  it("starts by choosing a Mensa from every Studierendenwerk venue, then languages and interests", () => {
    const { lobbies } = restoreDemo(null);
    const markup = renderToStaticMarkup(createElement(PreferenceForm, {
      lobbies,
      userId: DEMO_USER.id,
      friends: [],
      availability: null,
      onSave() {},
      onBack() {},
    }));
    expect(markup).toContain("Where do you usually have lunch?");
    expect(markup).toContain('aria-label="Search Mensas"');
    expect(markup).toContain('aria-label="StuBistroMensas"');
    expect(markup).toContain("Mensa Leopoldstraße");
    expect(markup).toContain('aria-current="step"');
    expect(markup).toContain("Languages");
    expect(markup).toContain("Interests");
    expect(markup).toContain("Skip setup");
    expect(markup).toContain("at Garching today");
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
    expect(arcisMarkup).toMatch(/aria-checked="true"[^>]*>[\s\S]{0,200}Mensa Arcisstraße/);
    expect(arcisMarkup).toContain("Cancel");
    expect(arcisMarkup).not.toContain("Skip setup");
    expect(arcisMarkup).not.toContain('aria-label="Campus Mensa"');

    const chips = renderToStaticMarkup(createElement(InterestOptions, {
      selected: ["Formula Student"],
      onChange() {},
    }));
    expect(chips).toContain('aria-label="Search or add an interest"');
    expect(chips).toContain("Formula Student");
    expect(chips).toContain("Browse by topic");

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
