import { useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  CATEGORIES, DEFAULT_MENSA, interestChoices, LANGUAGES, MENSAS, dateKey, mensaInfo,
  normalizeInterests, normalizeLanguages, recommendLunches, userMensa,
  type Category, type LunchHours, type Lobby, type Mensa, type Preferences as PreferencesType,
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

const STEPS = [
  { label: "Mensa", title: "Which Mensa do you eat at?", body: "We’ll show you lunches here. Switch anytime." },
  { label: "Languages", title: "Which languages do you speak?", body: "Choose the languages you’re comfortable chatting in. Leave this blank to see every language." },
  { label: "Interests", title: "What do you enjoy talking about?", body: "Search or add interests. Matching lunches appear first in your results." },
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
  const [mensa, setMensa] = useState<Mensa>(initial ? userMensa(initial) : DEFAULT_MENSA);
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

      {step === 0 && (
        <View style={styles.mensaList}>
          {MENSAS.map(item => {
            const active = item.name === mensa;
            return (
              <Pressable
                key={item.name}
                accessibilityRole="radio"
                accessibilityLabel={item.name}
                accessibilityState={{ checked: active }}
                onPress={() => setMensa(item.name)}
                style={({ pressed }) => [styles.mensaCard, active && styles.mensaSelected, pressed && styles.pressed]}
              >
                <Text style={[styles.mensaTitle, active && styles.white]}>
                  {active ? "✓  " : ""}{item.name}
                </Text>
                <Text style={[styles.mensaMeta, active && styles.white]}>
                  {item.campus} · {item.address}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {step === 1 && (
        <SearchableChipPicker
          selected={languages}
          placeholder="Search or add a language"
          emptyHint="Enter a language name."
          showAllLabel="Show all languages"
          showFewerLabel="Show fewer languages"
          normalize={normalizeLanguages}
          onChange={setLanguages}
        />
      )}

      {step === 2 && <InterestOptions selected={interests} onChange={setInterests}/>}
      <Text style={styles.count} accessibilityLiveRegion="polite">
        {count} {count === 1 ? "lunch matches" : "lunches match"} your choices at {venue.shortName} today
      </Text>

      <View style={styles.footer}>
        {step > 0 && (
          <Pressable accessibilityRole="button" onPress={() => setStep(step - 1)}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Text style={styles.label}>Back</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={() => {
            Keyboard.dismiss();
            if (step === STEPS.length - 1) onSave({ mensa, languages, topics, interests });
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
  mensaList: { gap: 10, marginBottom: 12 },
  mensaCard: {
    borderRadius: 14, borderWidth: 1, borderColor: "#c5d5c7", backgroundColor: "#fff",
    paddingHorizontal: 16, paddingVertical: 14, gap: 4, minHeight: 64, justifyContent: "center",
  },
  mensaSelected: { backgroundColor: "#245c4b", borderColor: "#245c4b" },
  mensaTitle: { color: "#1d392c", fontSize: 17, fontWeight: "700" },
  mensaMeta: { color: "#526457", fontSize: 14 },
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
});
