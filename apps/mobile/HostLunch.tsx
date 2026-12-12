import { useState } from "react";
import {
  Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import {
  MOODS, CATEGORIES, suggestedStart, type LunchHours, DEMO_USER, friendlyDate, hasOverlap, LANGUAGES, LUNCH_TIMES,
  lunchMeeting, meetingSpotsFor, mensaInfo, occupiedTables, TABLE_NUMBERS, tableZone, timeEnd,
  type Lobby, type Mensa, type NewLobby,
} from "@lunchlink/core";

import { InterestOptions } from "./Preferences";

const repeats = { once: "One time", daily: "Daily", weekly: "Weekly", fortnightly: "Every two weeks" };
type Frequency = keyof typeof repeats;

type Props = {
  date: string;
  start: string;
  days: string[];
  windowFor: (date: string) => LunchHours;
  language: string;
  location: Mensa;
  lobbies: Lobby[];
  onCancel: () => void;
  onSubmit: (input: NewLobby, frequency: Frequency) => void;
};

function Chip({ label, selected, onPress }: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [s.chip, selected && s.selected, pressed && s.pressed]}
    >
      <Text style={[s.action, selected && s.white]}>{label}</Text>
    </Pressable>
  );
}

export function HostLunch({ date, start, days, windowFor, language, location, lobbies, onCancel, onSubmit }: Props) {
  const venue = mensaInfo(location);
  const spots = meetingSpotsFor(venue.name);
  const [draft, setDraft] = useState<NewLobby>({
    mood: MOODS[0], title: "", description: "", category: CATEGORIES[0], tags: [], languages: [language || "English"],
    date, time: start, capacity: 6, visibility: "public",
    location: venue.name, meetingSpot: spots[0].name,
  });
  const [frequency, setFrequency] = useState<Frequency>("once");
  const [expanded, setExpanded] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [number, setNumber] = useState("");
  const [error, setError] = useState("");
  const tableNumber = venue.hasTableMap && number.length ? Number(number) : undefined;
  const tableIssue = tableNumber === undefined ? "" :
    !TABLE_NUMBERS.includes(tableNumber) ? `Choose a number from 1 to ${TABLE_NUMBERS.length}.` :
    occupiedTables(lobbies, { ...draft, location: venue.name }).has(tableNumber) ? "This table is in use. Change or remove it." : "";
  const conflict = !draft.time || hasOverlap(lobbies, draft, [DEMO_USER.id]);
  const issue = !draft.time ? "No free lunch slot. Pick a different day or choose a time manually." :
    tableIssue || (conflict ? "You already have lunch then. Choose another time." : error);

  function change(patch: Partial<NewLobby>) {
    setDraft(current => ({ ...current, ...patch }));
    setError("");
  }

  function submit() {
    Keyboard.dismiss();
    if (tableIssue || conflict) return;
    try {
      onSubmit({ ...draft, tableNumber }, frequency);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create lunch. Please try again.");
    }
  }

  function picker<T extends string>(
    label: string, value: T, options: readonly T[], choose: (value: T) => void,
    display: (value: T) => string = option => option,
  ) {
    const open = expanded === label;
    return (
      <View style={s.field}>
        <Pressable accessibilityRole="button" accessibilityLabel={label}
          accessibilityValue={{ text: display(value) }} accessibilityState={{ expanded: open }}
          onPress={() => {
            Keyboard.dismiss();
            setExpanded(open ? "" : label);
          }} style={s.row}>
          <Text style={s.label}>{label}</Text>
          <Text style={s.value}>{display(value)} {open ? "−" : "+"}</Text>
        </Pressable>
        {open && (
          <View style={s.options}>
            {options.map(option => (
              <Chip key={option} label={display(option)} selected={option === value}
                onPress={() => { choose(option); setExpanded(""); }} />
            ))}
          </View>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}>
        <View style={s.row}>
          <Text accessibilityRole="header" style={s.heading}>Host a lunch</Text>
          <Pressable accessibilityRole="button" onPress={onCancel} style={s.link}>
            <Text style={s.action}>Cancel</Text>
          </Pressable>
        </View>
        <Text style={s.note}>{venue.name} · {venue.address}</Text>

        <Text style={s.label}>Lunch name</Text>
        <TextInput accessibilityLabel="Lunch name" placeholder="Coffee after the lecture"
          placeholderTextColor="#68796f" maxLength={70} value={draft.title}
          onChangeText={title => change({ title })} style={s.input} />
        <TextInput accessibilityLabel="Description (optional)" placeholder="What would you like to talk about? (optional)"
          placeholderTextColor="#68796f" value={draft.description} multiline maxLength={500}
          onChangeText={description => change({ description })} style={[s.input, s.description]} />

        {picker("Social mood", draft.mood ?? MOODS[0], MOODS, mood => change({ mood }))}
        {picker("Topic", draft.category, CATEGORIES, category => change({ category }))}
        <View style={s.field}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Interests"
            accessibilityState={{ expanded: expanded === "Interests" }}
            onPress={() => { Keyboard.dismiss(); setExpanded(expanded === "Interests" ? "" : "Interests"); }}
            style={s.row}
          >
            <Text style={s.label}>Interests (optional)</Text>
            <Text style={s.value}>
              {draft.tags?.length ? draft.tags.join(", ") : "None"} {expanded === "Interests" ? "−" : "+"}
            </Text>
          </Pressable>
          {expanded === "Interests" && (
            <InterestOptions selected={draft.tags ?? []} onChange={tags => change({ tags })}/>
          )}
        </View>
        {picker("Language", draft.languages[0], [...new Set([draft.languages[0], ...LANGUAGES])],
          value => change({ languages: [value] }))}
        {picker("Day", draft.date, days, value => change({
          date: value, time: suggestedStart(lobbies, value, windowFor(value)) ?? "",
        }), friendlyDate)}
        {picker("Time", draft.time, LUNCH_TIMES, time => change({ time }), time => time ? `${time}–${timeEnd(time)}` : "Choose a time")}
        {picker("Meet at", lunchMeeting({ meetingSpot: draft.meetingSpot, location: venue.name }).name,
          spots.map(spot => spot.name),
          meetingSpot => change({ meetingSpot }))}
        <Text style={s.note}>{venue.name} · {venue.floor} · {lunchMeeting({ meetingSpot: draft.meetingSpot, location: venue.name }).directions}</Text>
        {picker("Repeat", frequency, Object.keys(repeats) as Frequency[], value => {
          setFrequency(value);
          setError("");
        }, value => repeats[value])}
        {frequency !== "once" && (
          <Text style={s.note}>{frequency === "daily" ? "28 lunches, including weekends" :
            frequency === "weekly" ? "4 lunches" : "2 lunches"} over four weeks.</Text>
        )}

        <View style={s.row}>
          <View style={s.flex}>
            <Text style={s.label}>Group size</Text>
            <Text style={s.note}>Including you</Text>
          </View>
          {([-1, 1] as const).map(delta => {
            const next = draft.capacity + delta;
            const disabled = next < 2 || next > 8;
            return (
              <View key={delta} style={s.step}>
                {delta === 1 && <Text accessibilityLiveRegion="polite" style={s.label}>{draft.capacity}</Text>}
                <Pressable accessibilityRole="button" accessibilityLabel={delta < 0 ? "Fewer seats" : "More seats"}
                  disabled={disabled} accessibilityState={{ disabled }}
                  onPress={() => change({ capacity: next })} style={[s.chip, disabled && s.disabled]}>
                  <Text style={s.label}>{delta < 0 ? "−" : "+"}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
        <Pressable accessibilityRole="checkbox" accessibilityState={{checked: !!draft.newcomers}}
          onPress={() => change({ newcomers: !draft.newcomers })} style={s.row}>
          <Text style={s.action}>{draft.newcomers ? "☑" : "☐"}  Welcome first-timers</Text>
        </Pressable>
        <View style={s.options}>
          <Chip label="Open to all" selected={draft.visibility === "public"}
            onPress={() => change({ visibility: "public" })} />
          <Chip label="Invite only" selected={draft.visibility === "private"}
            onPress={() => change({ visibility: "private" })} />
        </View>

        {venue.hasTableMap && (
          <View style={s.meeting}>
            {!!tableNumber && !tableIssue && <Text style={s.label}>Table {tableNumber} · {tableZone(tableNumber)}</Text>}
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showTable }}
              accessibilityLabel={showTable ? "Remove table" : "Add a table"}
              style={s.link} onPress={() => {
                setShowTable(!showTable);
                setNumber("");
                setError("");
              }}>
              <Text style={s.action}>{showTable ? "Remove table" : "Add a table (optional)"}</Text>
            </Pressable>
            {showTable && (
              <TextInput accessibilityLabel="Table number" keyboardType="number-pad"
                placeholder={`Demo table 1–${TABLE_NUMBERS.length}`} placeholderTextColor="#68796f"
                value={number} maxLength={2} style={s.input}
                onChangeText={value => { setNumber(value.replace(/\D/g, "")); setError(""); }} />
            )}
          </View>
        )}
        {!!issue && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{issue}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Create lunch"
          disabled={!!tableIssue || conflict} onPress={submit}
          style={({ pressed }) => [s.submit, (pressed || !!tableIssue || conflict) && s.pressed]}>
          <Text style={[s.label, s.white]}>Create lunch</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f8f9f7" },
  content: { alignSelf: "center", width: "100%", maxWidth: 620, padding: 20, paddingBottom: 36, gap: 10 },
  heading: { color: "#1d392c", fontWeight: "800", fontSize: 28, letterSpacing: -0.8, flexShrink: 1 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 46 },
  flex: { flex: 1 },
  field: { borderBottomWidth: 1, borderColor: "#dce5db" },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 6 },
  step: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { color: "#1d392c", fontWeight: "600", fontSize: 16 },
  value: { color: "#245c4b", fontWeight: "600", fontSize: 15, textAlign: "right", flexShrink: 1 },
  note: { color: "#526457", fontSize: 14, lineHeight: 21 },
  input: { borderColor: "#d2ded3", borderWidth: 1, backgroundColor: "white", borderRadius: 12,
    color: "#1d392c", fontSize: 16, minHeight: 48, paddingVertical: 12, paddingHorizontal: 14 },
  description: { minHeight: 80, textAlignVertical: "top" },
  action: { color: "#245c4b", fontWeight: "600", fontSize: 15 },
  link: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  chip: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center",
    borderWidth: 1, borderRadius: 12, borderColor: "#d2ded3", backgroundColor: "white", paddingHorizontal: 12 },
  selected: { backgroundColor: "#245c4b", borderColor: "#245c4b" },
  white: { color: "white" },
  meeting: { gap: 4 },
  submit: { backgroundColor: "#245c4b", minHeight: 50, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  error: { color: "#9b331e", fontSize: 15 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
});
