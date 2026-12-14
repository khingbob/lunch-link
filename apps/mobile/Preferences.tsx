import { useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  CATEGORIES, interestChoices, LANGUAGES, MENSA_KINDS, MENSAS, dateKey, mensaInfo, type Mensa,
  normalizeInterests, normalizeLanguages, recommendLunches, userMensa,
  type Category, type LunchHours, type Lobby, type Preferences as PreferencesType,
} from "@lunchlink/core";

type Props = {
  initial?: PreferencesType;
  availability?: LunchHours;
  lobbies: Lobby[];
  userId: string;
  friends: readonly string[];
  onSave: (preferences: PreferencesType) => void;
  onCancel?: () => void;
};

function Option({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, checked && styles.selected, pressed && styles.pressed]}
    >
      <Text style={[styles.label, checked && styles.white]}>{checked ? "✓  " : ""}{label}</Text>
    </Pressable>
  );
}

function SearchableChipPicker({
  selected,
  interests = false,
  placeholder,
  emptyHint,
  showAllLabel,
  showFewerLabel,
  normalize,
  onChange,
}: {
  selected: string[];
  interests?: boolean;
  placeholder: string;
  emptyHint: string;
  showAllLabel: string;
  showFewerLabel: string;
  normalize: (input: unknown) => string[];
  onChange: (next: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const term = query.trim().toLowerCase();
  const [category, setCategory] = useState<Category>("Tech & ideas");
  const suggestions = interests
    ? interestChoices(selected, term, expanded ? category : undefined)
    : [...new Set([...LANGUAGES, ...selected])].filter((name, index) =>
        term ? name.toLowerCase().includes(term) : expanded || index < 7 || selected.includes(name));
  const custom = normalize([query])[0];
  const canAdd = custom && (!suggestions.length ||
    (interests && !suggestions.some(item => item.toLowerCase() === custom.toLowerCase())));

  function choose(value: string) {
    const exists = selected.some(item => item.toLowerCase() === value.toLowerCase());
    onChange(exists
      ? selected.filter(item => item.toLowerCase() !== value.toLowerCase())
      : normalize([...selected, value]));
    setQuery("");
    Keyboard.dismiss();
  }

  return (
    <>
      <TextInput
        accessibilityLabel={placeholder}
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor="#526457"
        autoCorrect={false}
        maxLength={45}
        value={query}
        onChangeText={setQuery}
        returnKeyType="done"
        onSubmitEditing={() => {
          const choice = suggestions.length === 1 ? suggestions[0] : !suggestions.length && custom;
          if (choice && !selected.some(item => item.toLowerCase() === choice.toLowerCase())) choose(choice);
        }}
      />
      {interests && expanded && !term && (
        <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.categories}>
          {CATEGORIES.map(topic => (
            <Option key={topic} label={topic} checked={topic === category} onPress={() => setCategory(topic)}/>
          ))}
        </ScrollView>
      )}
      <View style={styles.options}>
        {suggestions.map(item => (
          <Option
            key={item}
            label={interests && expanded && item === category ? `All of ${item}` : item}
            checked={selected.some(s => s.toLowerCase() === item.toLowerCase())}
            onPress={() => choose(item)}
          />
        ))}
        {canAdd && (
          <Option label={`Add ${custom}`} checked={false} onPress={() => choose(custom)} />
        )}
        {!suggestions.length && !canAdd && <Text style={styles.description}>{emptyHint}</Text>}
      </View>
      {!term && (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          onPress={() => setExpanded(!expanded)}>
          <Text style={styles.label}>{expanded ? showFewerLabel : showAllLabel}</Text>
        </Pressable>
      )}
    </>
  );
}

function MensaPicker({ selected, onChange }: { selected: Mensa; onChange: (mensa: Mensa) => void }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const shown = MENSAS.filter(venue => !term ||
    `${venue.name} ${venue.address} ${venue.campus}`.toLowerCase().includes(term));
  return (
    <View>
      <TextInput style={styles.input} accessibilityLabel="Search Mensas" placeholder="Search by name, street or area"
        placeholderTextColor="#65796b" value={query} onChangeText={setQuery}/>
      {MENSA_KINDS.map(kind => {
        const venues = shown.filter(venue => venue.kind === kind);
        return venues.length > 0 && (
          <View key={kind} style={styles.venues}>
            <Text style={styles.group}>{kind === "Mensa" ? "MENSAS" : "STUBISTROMENSAS"}</Text>
            {venues.map(venue => {
              const checked = venue.name === selected;
              return (
                <Pressable key={venue.name} accessibilityRole="radio" accessibilityState={{ checked }}
                  onPress={() => onChange(venue.name)}
                  style={({ pressed }) => [styles.venue, checked && styles.venueSelected, pressed && styles.pressed]}>
                  <Text style={styles.venueName}>{venue.name}{checked ? "  ✓" : ""}</Text>
                  <Text style={styles.venueAddress}>{venue.address}</Text>
                </Pressable>
              );
            })}
          </View>
        );
      })}
      {!shown.length && <Text style={styles.description}>No Mensa matches “{query.trim()}”.</Text>}
    </View>
  );
}

const STEPS = [
  { label: "Mensa", title: "Where do you usually have lunch?", body: "Pick the Mensa or StuBistroMensa you eat at most. You can switch any time." },
  { label: "Languages", title: "Which languages do you speak?", body: "Pick any you’d like to chat in, or leave this open." },
  { label: "Interests", title: "What do you like talking about?", body: "Choose a few interests or add your own. Shared interests come first." },
] as const;

export function InterestOptions({ selected, onChange }: { selected: string[]; onChange: (items: string[]) => void }) {
  return (
    <SearchableChipPicker interests selected={selected} placeholder="Search or add an interest"
      emptyHint="Enter an interest name." showAllLabel="Browse by topic"
      showFewerLabel="Back to suggestions" normalize={normalizeInterests} onChange={onChange}/>
  );
}

export function Preferences({ initial, availability, lobbies, userId, friends, onSave, onCancel }: Props) {
  const [step, setStep] = useState(0);
  const [mensa, setMensa] = useState<Mensa>(() => userMensa(initial));
  const [languages, setLanguages] = useState(initial?.languages ?? []);
  const [interests, setInterests] = useState<string[]>(() =>
    initial?.interests?.length ? initial.interests : (initial?.topics ?? []),
  );
  const topics = interests.filter((item): item is Category => CATEGORIES.includes(item as Category));
  const today = dateKey();
  const count = recommendLunches(
    lobbies,
    { mensa, languages, topics, interests },
    userId,
    { today, availability, friends },
  ).filter(match => match.lobby.date === today).length;
  const venue = mensaInfo(mensa);

  return (
    <ScrollView
      key={step}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.content}
    >
      <View style={styles.row}>
        <Text style={styles.step} accessibilityLiveRegion="polite">
          {`${step + 1} of ${STEPS.length}  ·  ${STEPS[step].label}`}
        </Text>
        {(!initial || onCancel) && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Keyboard.dismiss();
              if (initial) onCancel?.();
              else onSave({ mensa, languages: [], topics: [], interests: [] });
            }}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Text style={styles.label}>{initial ? "Cancel" : "Skip setup"}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.progress}>
        {STEPS.map((item, index) => (
          <View key={item.label} style={[styles.segment, index <= step && styles.selected]} />
        ))}
      </View>
      <Text accessibilityRole="header" style={styles.title}>{STEPS[step].title}</Text>
      <Text style={styles.description}>{STEPS[step].body}</Text>

      {step === 0 ? <MensaPicker selected={mensa} onChange={next => { setMensa(next); setStep(1); }}/> : step === 1 ? (
        <SearchableChipPicker
          selected={languages}
          placeholder="Search or add a language"
          emptyHint="Enter a language name."
          showAllLabel="Show all languages"
          showFewerLabel="Show fewer languages"
          normalize={normalizeLanguages}
          onChange={setLanguages}
        />
      ) : <InterestOptions selected={interests} onChange={setInterests}/>}
      <Text style={styles.count} accessibilityLiveRegion="polite">
        {count} open {count === 1 ? "lunch" : "lunches"} at {venue.shortName} today
      </Text>

      <View style={styles.footer}>
        {(step > 0 || (!initial && onCancel)) && (
          <Pressable accessibilityRole="button" onPress={() => {
            Keyboard.dismiss();
            if (step === 0) onCancel?.();
            else setStep(step - 1);
          }}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Text style={styles.label}>Back</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={() => {
            Keyboard.dismiss();
            if (step === STEPS.length - 1) onSave({ ...initial, mensa, languages, topics, interests });
            else setStep(step + 1);
          }}
        >
          <Text style={[styles.label, styles.white]}>
            {step === STEPS.length - 1 ? (initial ? "Save preferences" : "Find my lunch") : "Continue"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%", maxWidth: 580, alignSelf: "center", flexGrow: 1,
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20, backgroundColor: "#f8f9f7",
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", minHeight: 44 },
  step: { color: "#526457", fontSize: 14, fontWeight: "600" },
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  progress: { flexDirection: "row", gap: 6, marginBottom: 28 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#e8efe7" },
  title: { color: "#1d392c", fontWeight: "800", fontSize: 32, letterSpacing: -0.8, marginBottom: 10 },
  description: { color: "#526457", fontSize: 16, lineHeight: 23, marginBottom: 20 },
  input: {
    backgroundColor: "#fff", borderColor: "#c5d5c7", color: "#1d392c", borderWidth: 1, borderRadius: 12,
    minHeight: 48, paddingVertical: 10, paddingHorizontal: 14, fontSize: 16, marginBottom: 14,
  },
  categories: { gap: 6, paddingBottom: 12 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  option: {
    maxWidth: "100%", minHeight: 44, justifyContent: "center", paddingVertical: 9, paddingHorizontal: 14,
    borderRadius: 22, borderWidth: 1, borderColor: "#c5d5c7", backgroundColor: "#fff",
  },
  label: { color: "#245c4b", fontSize: 15, fontWeight: "600", textAlign: "center" },
  selected: { backgroundColor: "#245c4b", borderColor: "#245c4b" },
  white: { color: "#fff" },
  count: { color: "#1d392c", fontSize: 14, fontWeight: "600", marginTop: 14 },
  footer: { flexDirection: "row", gap: 12, marginTop: "auto", paddingTop: 20 },
  back: { justifyContent: "center", paddingHorizontal: 12, minHeight: 50, maxWidth: "40%" },
  primary: { flex: 1, justifyContent: "center", minHeight: 50, padding: 12, backgroundColor: "#245c4b", borderRadius: 12 },
  pressed: { opacity: 0.72 },
  venues: { gap: 6, marginBottom: 14 },
  group: { color: "#6b7a70", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  venue: { borderWidth: 1, borderColor: "#dbe4dc", borderRadius: 12, backgroundColor: "#fff", paddingVertical: 10, paddingHorizontal: 14 },
  venueSelected: { borderColor: "#245c4b", backgroundColor: "#eef5ed" },
  venueName: { color: "#1d392c", fontSize: 15, fontWeight: "700" },
  venueAddress: { color: "#6b7a70", fontSize: 13, marginTop: 2 },
});
