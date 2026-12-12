import { useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { CATEGORIES, LANGUAGES, normalizeLanguages, type Preferences as PreferencesType } from "@lunchlink/core";

type Props = {
  initial?: PreferencesType;
  onSave: (preferences: PreferencesType) => void;
  onCancel?: () => void;
};

function toggle<T>(values: T[], item: T) {
  return values.includes(item) ? values.filter(value => value !== item) : [...values, item];
}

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

export function Preferences({ initial, onSave, onCancel }: Props) {
  const [interests, setInterests] = useState(false);
  const [languages, setLanguages] = useState(initial?.languages ?? []);
  const [topics, setTopics] = useState(initial?.topics ?? []);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const term = query.trim().toLowerCase();
  const suggestions = [...new Set([...LANGUAGES, ...languages])].filter((language, index) =>
    term ? language.toLowerCase().includes(term) : expanded || index < 7 || languages.includes(language)
  );
  const custom = normalizeLanguages([query])[0];

  function chooseLanguage(language: string) {
    setLanguages(toggle(languages, language));
    setQuery("");
    Keyboard.dismiss();
  }

  return (
    <ScrollView
      key={interests ? "topics" : "languages"}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.content}
    >
      <View style={styles.row}>
        <Text style={styles.step} accessibilityLiveRegion="polite">
          {interests ? "2 of 2  ·  Interests" : "1 of 2  ·  Languages"}
        </Text>
        {(!initial || onCancel) && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Keyboard.dismiss();
              if (initial) onCancel?.();
              else onSave({ languages: [], topics: [] });
            }}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Text style={styles.label}>{initial ? "Cancel" : "Skip setup"}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.progress}>
        <View style={[styles.segment, styles.selected]} />
        <View style={[styles.segment, interests && styles.selected]} />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {interests ? "What do you enjoy talking about?" : "Which languages do you speak?"}
      </Text>
      <Text style={styles.description}>
        {interests
          ? "Pick a few interests. We’ll show you lunches about those topics first."
          : "Choose the languages you’re comfortable chatting in. Leave this blank to see every language."}
      </Text>
      {interests ? (
        <View style={styles.options}>
          {CATEGORIES.map(topic => (
            <Option key={topic} label={topic} checked={topics.includes(topic)}
              onPress={() => setTopics(toggle(topics, topic))} />
          ))}
        </View>
      ) : (
        <>
          <TextInput
            accessibilityLabel="Search or add a language"
            style={styles.input}
            placeholder="Search or add a language"
            placeholderTextColor="#526457"
            autoCorrect={false}
            maxLength={40}
            value={query}
            onChangeText={setQuery}
            returnKeyType="done"
            onSubmitEditing={() => {
              const choice = suggestions.length === 1 ? suggestions[0] : !suggestions.length && custom;
              if (choice && !languages.includes(choice)) chooseLanguage(choice);
            }}
          />
          <View style={styles.options}>
            {suggestions.map(language => (
              <Option key={language} label={language} checked={languages.includes(language)}
                onPress={() => chooseLanguage(language)} />
            ))}
            {!suggestions.length && (custom ? (
              <Option label={`Add ${custom}`} checked={false} onPress={() => chooseLanguage(custom)} />
            ) : <Text style={styles.description}>Enter a language name.</Text>)}
          </View>
          {!term && (
            <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}
              onPress={() => setExpanded(!expanded)}>
              <Text style={styles.label}>{expanded ? "Show fewer languages" : "Show all languages"}</Text>
            </Pressable>
          )}
        </>
      )}
      <View style={styles.footer}>
        {interests && (
          <Pressable accessibilityRole="button" onPress={() => setInterests(false)}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Text style={styles.label}>Back</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={() => {
            Keyboard.dismiss();
            if (interests) onSave({ languages, topics });
            else setInterests(true);
          }}
        >
          <Text style={[styles.label, styles.white]}>
            {interests ? initial ? "Save preferences" : "Find my lunch" : "Continue"}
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
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  option: {
    maxWidth: "100%", minHeight: 44, justifyContent: "center", paddingVertical: 9, paddingHorizontal: 14,
    borderRadius: 22, borderWidth: 1, borderColor: "#c5d5c7", backgroundColor: "#fff",
  },
  label: { color: "#245c4b", fontSize: 15, fontWeight: "600", textAlign: "center" },
  selected: { backgroundColor: "#245c4b", borderColor: "#245c4b" },
  white: { color: "#fff" },
  footer: { flexDirection: "row", gap: 12, marginTop: "auto", paddingTop: 24 },
  back: { justifyContent: "center", paddingHorizontal: 12, minHeight: 50, maxWidth: "40%" },
  primary: { flex: 1, justifyContent: "center", minHeight: 50, padding: 12, backgroundColor: "#245c4b", borderRadius: 12 },
  pressed: { opacity: 0.72 },
});
