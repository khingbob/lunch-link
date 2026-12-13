import { useEffect, useState } from "react";
import {
  BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import {
  MOODS, CATEGORIES, suggestedStart, type LunchHours, friendlyDate, LANGUAGES, LUNCH_TIMES,
  lunchMeeting, meetingSpotsFor, mensaInfo, TABLE_NUMBERS, tableZone, timeEnd,
  type Lobby, type Mensa, type NewLobby,
} from "@lunchlink/core";

import { hostSteps, inspectHostDraft } from "../../packages/lunch-core/src/hosting";
import { InterestOptions } from "./Preferences";

const repeats = { once: "One time", daily: "Daily", weekly: "Weekly", fortnightly: "Every two weeks" };
type Frequency = keyof typeof repeats;

type Props = {
  reunion?: NewLobby;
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

export function HostLunch({ reunion, date, start, days, windowFor, language, location, lobbies, onCancel, onSubmit }: Props) {
  const venue = mensaInfo(location);
  const spots = meetingSpotsFor(venue.name);
  const [draft, setDraft] = useState<NewLobby>(reunion ?? {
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
  const [step, setStep] = useState(0);
  const [attempted, setAttempted] = useState(false);
  const { dates, issues } = inspectHostDraft(lobbies, { ...draft, tableNumber }, frequency);
  const issue = error || ((attempted || step === 1) ? issues[step] : "");
  const last = step === hostSteps.length - 1;

  function goTo(next: number) {
    Keyboard.dismiss();
    setError("");
    setAttempted(false);
    setExpanded("");
    setStep(next);
  }

  useEffect(() => {
    if (!step || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      goTo(step - 1);
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  function change(patch: Partial<NewLobby>) {
    setDraft(current => ({ ...current, ...patch }));
    setError("");
  }

  function submit() {
    Keyboard.dismiss();
    const invalid = issues.findIndex((message, index) => index <= step && message);
    if (invalid >= 0) {
      goTo(invalid);
      setAttempted(true);
      return;
    }
    if (!last) return goTo(step + 1);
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
      <ScrollView key={step} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}>
        <View style={s.row}>
          <Text accessibilityRole="header" style={s.heading}>Host a lunch</Text>
          <Pressable accessibilityRole="button" onPress={onCancel} style={s.link}>
            <Text style={s.action}>Cancel</Text>
          </Pressable>
        </View>
        <View style={s.progress}>
          {hostSteps.map((label, index) => (
            <Pressable key={label} accessibilityRole="button" disabled={index >= step}
              accessibilityLabel={`Step ${index + 1} of ${hostSteps.length}, ${label}`}
              accessibilityState={{ selected: step === index, disabled: index >= step }}
              onPress={() => goTo(index)} style={[s.segment, index === 1 && s.wide, index === step && s.active]}>
              <Text style={[s.caption, step === index && s.current]}>{index < step ? "✓" : index + 1} {label}</Text>
            </Pressable>
          ))}
        </View>

        {step === 0 && <>
          <Text style={s.note}>{venue.name}</Text>
          {reunion && <Text style={s.note}>Reunions start invite-only. Invite people after creating the lunch.</Text>}
          <Text style={s.label}>Lunch name</Text>
          <TextInput accessibilityLabel="Lunch name" placeholder="Coffee after the lecture"
            placeholderTextColor="#68796f" maxLength={70} value={draft.title}
            onChangeText={title => change({ title })} style={s.input} />
          <TextInput accessibilityLabel="Description (optional)" placeholder="What would you like to talk about? (optional)"
            placeholderTextColor="#68796f" value={draft.description} multiline maxLength={500}
            onChangeText={description => change({ description })} style={[s.input, s.description]} />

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
        </>}
        {step === 1 && <>
          {picker("Day", draft.date, days, value => change({
            date: value, time: suggestedStart(lobbies, value, windowFor(value)) ?? "",
          }), friendlyDate)}
          {picker("Time", draft.time, LUNCH_TIMES, time => change({ time }), time => time ? `${time}–${timeEnd(time)}` : "Choose a time")}
          {picker("Repeat", frequency, Object.keys(repeats) as Frequency[], value => {
            setFrequency(value);
            setError("");
          }, value => repeats[value])}
          {frequency !== "once" && (
            <Text style={s.note}>{dates.length} lunches over four weeks{frequency === "daily" && ", including weekends"}.</Text>
          )}

          {picker("Meet at", lunchMeeting({ meetingSpot: draft.meetingSpot, location: venue.name }).name,
            spots.map(spot => spot.name),
            meetingSpot => change({ meetingSpot }))}
          <Text style={s.note}>{venue.name} · {venue.floor} · {lunchMeeting({ meetingSpot: draft.meetingSpot, location: venue.name }).directions}</Text>
          {venue.hasTableMap && (
            <View style={s.meeting}>
              {!!tableNumber && !issues[1] && <Text style={s.label}>Table {tableNumber} · {tableZone(tableNumber)}</Text>}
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
        </>}
        {last && <>
          <View style={s.summary}>
            <Text style={s.label}>{draft.title}</Text>
            <Text style={s.note}>
              {friendlyDate(draft.date)} · {draft.time}–{timeEnd(draft.time)}
              {frequency !== "once" && ` · ${repeats[frequency]} × ${dates.length}`}
            </Text>
            <Text style={s.note}>{venue.name} · {draft.meetingSpot}{tableNumber ? ` · Table ${tableNumber}` : ""}</Text>
          </View>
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

          {picker("Language", draft.languages[0], [...new Set([draft.languages[0], ...LANGUAGES])],
            value => change({ languages: [value] }))}
          {picker("Social mood", draft.mood ?? MOODS[0], MOODS, mood => change({ mood }))}
        </>}
        {!!issue && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{issue}</Text>}
        <View style={s.footer}>
          {step > 0 && <Pressable accessibilityRole="button" onPress={() => goTo(step - 1)} style={s.link}>
            <Text style={s.action}>Back</Text>
          </Pressable>}
          <Pressable accessibilityRole="button" disabled={step === 1 && !!issue} onPress={submit}
            style={({ pressed }) => [s.submit, (pressed || (step === 1 && !!issue)) && s.pressed]}>
            <Text style={[s.label, s.white]}>{last ? "Create lunch" : "Continue"}</Text>
          </Pressable>
        </View>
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
  progress: { flexDirection: "row", gap: 6, marginBottom: 8 },
  segment: { flex: 1, justifyContent: "center", minHeight: 44, borderBottomWidth: 3, borderColor: "#dae4d7" },
  wide: { flex: 1.5 },
  active: { borderColor: "#245c4b" },
  caption: { textAlign: "center", fontSize: 13, fontWeight: "600", color: "#637367" },
  current: { color: "#194b3d", fontWeight: "800" },
  summary: { backgroundColor: "#eaf1e9", gap: 4, padding: 14, borderRadius: 12 },
  footer: { flexDirection: "row", alignItems: "center", gap: 24, marginTop: 14 },
  submit: { flex: 1, backgroundColor: "#245c4b", minHeight: 50, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  error: { color: "#9b331e", fontSize: 15 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
});
