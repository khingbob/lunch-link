import { useReducer, useState } from "react";
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import {
  assertNoOverlap,
  CATEGORIES,
  DEMO_USER,
  dateKey,
  friendlyDate,
  initialState,
  joinLobby,
  LANGUAGES,
  leaveLobby,
  meetingPoint,
  recommendLunches,
  timeEnd,
  type Category,
  type Language,
  type Lobby,
  type Preferences,
  type TimeWindow,
} from "@lunchlink/core";
import { TableMap } from "./TableMap";

const TABS = ["Find lunch", "My lunches", "Preferences"] as const;
const WINDOWS: TimeWindow[] = [
  { start: "11:00", end: "12:30" },
  { start: "12:00", end: "13:15" },
  { start: "12:45", end: "14:00" },
];

type Tab = (typeof TABS)[number];
type Match = ReturnType<typeof recommendLunches>[number];
type DemoSession = {
  lobbies: Lobby[];
  preferences: Preferences;
  availability: TimeWindow | null;
  message: { text: string; error: boolean } | null;
};
type Action =
  | { type: "topic"; topic: Category }
  | { type: "language"; language: Language }
  | { type: "availability"; availability: TimeWindow | null }
  | { type: "join" | "leave"; id: string };

function startSession(): DemoSession {
  return {
    lobbies: initialState().lobbies,
    preferences: { languages: ["English"], topics: ["Just chatting", "Tech & ideas"] },
    availability: null,
    message: null,
  };
}

function toggle<Option>(options: Option[], option: Option): Option[] {
  return options.includes(option)
    ? options.filter((selected) => selected !== option)
    : [...options, option];
}

function updateSession(session: DemoSession, action: Action): DemoSession {
  switch (action.type) {
    case "topic":
      return {
        ...session,
        preferences: {
          ...session.preferences,
          topics: toggle(session.preferences.topics, action.topic),
        },
      };
    case "language":
      return {
        ...session,
        preferences: {
          ...session.preferences,
          languages: toggle(session.preferences.languages, action.language),
        },
      };
    case "availability":
      return { ...session, availability: action.availability };
    case "join":
    case "leave": {
      const lobby = session.lobbies.find((item) => item.id === action.id);
      if (!lobby) return session;

      try {
        if (action.type === "join") assertNoOverlap(session.lobbies, lobby, [DEMO_USER.id]);
        const updated = action.type === "join"
          ? joinLobby(lobby, DEMO_USER)
          : leaveLobby(lobby, DEMO_USER.id);
        const status = action.type === "join"
          ? `You joined ${lobby.title} · ${meetingPoint(lobby)}`
          : `You left ${lobby.title}`;
        return {
          ...session,
          lobbies: session.lobbies.map((item) => item.id === action.id ? updated : item),
          message: { text: status, error: false },
        };
      } catch (error) {
        return {
          ...session,
          message: {
            text: error instanceof Error ? error.message : "The lunch could not be updated.",
            error: true,
          },
        };
      }
    }
  }
}

function timeRange(start: string, end: string): string {
  return `${start}–${end}`;
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, selected && styles.choiceSelected, pressed && styles.pressed]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function LunchCard({
  lobby,
  match,
  onPress,
}: {
  lobby: Lobby;
  match?: Match;
  onPress: () => void;
}) {
  const seats = lobby.capacity - lobby.members.length;
  const action = match ? "Join lunch" : "Leave lunch";
  const reasons = match
    ? [
      ...(match.topicMatch ? ["Topic match"] : []),
      ...(match.pastLunchMates.length
        ? [`Past lunch with ${match.pastLunchMates.map(({ name }) => name).join(", ")}`]
        : []),
    ]
    : [];

  return (
    <View style={styles.card}>
      <Text style={styles.cardCategory}>{lobby.category}</Text>
      <Text accessibilityRole="header" style={styles.cardTitle}>{lobby.title}</Text>
      <Text style={styles.cardDate}>
        {friendlyDate(lobby.date)} · {timeRange(lobby.time, timeEnd(lobby.time))}
      </Text>
      <Text style={styles.body}>{lobby.location} · Hosted by {lobby.host.name}</Text>
      {lobby.tableNumber === undefined
        ? <Text style={styles.body}>Meet by the main stairs on the first floor.</Text>
        : <TableMap tableNumber={lobby.tableNumber} />}
      <Text style={styles.body}>{lobby.description}</Text>
      <Text style={styles.body}>{lobby.languages.join(", ")}</Text>
      {reasons.map((reason) => (
        <Text key={reason} style={styles.matchReason}>{reason}</Text>
      ))}
      <View style={styles.cardFooter}>
        <Text style={styles.seats}>
          {match ? `${seats} ${seats === 1 ? "seat" : "seats"} left` : "You’re going"}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action}, ${lobby.title}`}
          onPress={onPress}
          style={({ pressed }) => [styles.action, !match && styles.secondaryAction, pressed && styles.pressed]}
        >
          <Text style={[styles.actionText, !match && styles.secondaryActionText]}>{action}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function PreferencesScreen({
  session,
  update,
}: {
  session: DemoSession;
  update: (action: Action) => void;
}) {
  return (
    <>
      <View style={styles.settings}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Availability</Text>
        <Text style={styles.body}>Choose when you can stay for a 45-minute lunch.</Text>
        <View style={styles.choices}>
          <Choice
            label="Any time"
            selected={!session.availability}
            onPress={() => update({ type: "availability", availability: null })}
          />
          {WINDOWS.map((window) => (
            <Choice
              key={window.start}
              label={timeRange(window.start, window.end)}
              selected={session.availability === window}
              onPress={() => update({ type: "availability", availability: window })}
            />
          ))}
        </View>
      </View>
      <View style={styles.settings}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Topics</Text>
        <Text style={styles.body}>Lunches about your interests appear first.</Text>
        <View style={styles.choices}>
          {CATEGORIES.map((topic) => (
            <Choice
              key={topic}
              label={topic}
              selected={session.preferences.topics.includes(topic)}
              onPress={() => update({ type: "topic", topic })}
            />
          ))}
        </View>
      </View>
      <View style={styles.settings}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Conversation languages</Text>
        <Text style={styles.body}>Choose the languages you’re comfortable speaking over lunch.</Text>
        <View style={styles.choices}>
          {LANGUAGES.map((language) => (
            <Choice
              key={language}
              label={language}
              selected={session.preferences.languages.includes(language)}
              onPress={() => update({ type: "language", language })}
            />
          ))}
        </View>
      </View>
    </>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("Find lunch");
  const [session, update] = useReducer(updateSession, undefined, startSession);
  const matches = recommendLunches(session.lobbies, session.preferences, DEMO_USER.id, {
    availability: session.availability,
  });
  const joined = session.lobbies.filter((lobby) =>
    lobby.date >= dateKey() && lobby.members.some(({ id }) => id === DEMO_USER.id),
  );
  const availability = session.availability
    ? timeRange(session.availability.start, session.availability.end)
    : "Any time";

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.screen}>
        <View style={styles.topBar}>
          <Text style={styles.wordmark}>LunchLink</Text>
          <Text style={styles.profile}>Demo · {DEMO_USER.name}</Text>
        </View>
        <ScrollView key={tab} style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.pageHeader}>
            <Text accessibilityRole="header" style={styles.pageTitle}>{tab}</Text>
            {tab === "Find lunch" && (
              <>
                <Text style={styles.body}>Meet someone new over lunch at Mensa Garching.</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityHint="Opens preferences to change your lunch window"
                  onPress={() => setTab("Preferences")}
                  style={({ pressed }) => [styles.availability, pressed && styles.pressed]}
                >
                  <Text style={styles.availabilityText}>Lunch window · {availability}</Text>
                </Pressable>
              </>
            )}
          </View>
          {session.message && tab !== "Preferences" && (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole={session.message.error ? "alert" : "text"}
              style={[styles.status, session.message.error && styles.error]}
            >
              {session.message.text}
            </Text>
          )}
          {tab === "Find lunch" && (
            matches.length ? matches.map((match) => (
              <LunchCard
                key={match.lobby.id}
                lobby={match.lobby}
                match={match}
                onPress={() => update({ type: "join", id: match.lobby.id })}
              />
            )) : (
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.cardTitle}>No matching lunches</Text>
                <Text style={styles.body}>Try a different lunch window or update your conversation languages.</Text>
              </View>
            )
          )}
          {tab === "My lunches" && (
            joined.length ? joined.map((lobby) => (
              <LunchCard key={lobby.id} lobby={lobby} onPress={() => update({ type: "leave", id: lobby.id })} />
            )) : (
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.cardTitle}>No lunches joined yet</Text>
                <Text style={styles.body}>Lunches you join appear here.</Text>
              </View>
            )
          )}
          {tab === "Preferences" && <PreferencesScreen session={session} update={update} />}
        </ScrollView>
        <View style={styles.tabBar}>
          {TABS.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === name }}
              style={({ pressed }) => [styles.tab, tab === name && styles.tabSelected, pressed && styles.pressed]}
              onPress={() => setTab(name)}
            >
              <Text style={[styles.tabText, tab === name && styles.tabTextSelected]}>{name}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const colors = {
  background: "#f7f8f3",
  border: "#dce5db",
  ink: "#233b30",
  muted: "#526358",
  green: "#24533d",
  soft: "#edf3e9",
  paper: "#ffffff",
  error: "#8d2929",
  errorBackground: "#f9eae8",
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  topBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    columnGap: 12,
    rowGap: 4,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  wordmark: { color: colors.green, fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  profile: { color: colors.muted, fontSize: 13 },
  content: { padding: 20, gap: 14, width: "100%", maxWidth: 640, alignSelf: "center" },
  pageHeader: { gap: 8, marginBottom: 4 },
  pageTitle: { color: colors.ink, fontSize: 34, letterSpacing: -1.2, fontWeight: "800" },
  body: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  availability: {
    alignSelf: "flex-start",
    justifyContent: "center",
    minHeight: 44,
    backgroundColor: colors.soft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  availabilityText: { color: colors.green, fontSize: 14, fontWeight: "700" },
  card: {
    backgroundColor: colors.paper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  cardCategory: { color: colors.green, fontSize: 13, fontWeight: "700" },
  cardTitle: { color: colors.ink, fontSize: 21, fontWeight: "800", letterSpacing: -0.35 },
  cardDate: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  matchReason: { color: colors.green, fontSize: 13, fontWeight: "700" },
  cardFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  seats: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  action: {
    justifyContent: "center",
    backgroundColor: colors.green,
    borderRadius: 10,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.green,
  },
  actionText: { color: colors.paper, fontSize: 14, fontWeight: "700" },
  secondaryAction: { borderColor: colors.border, backgroundColor: colors.paper },
  secondaryActionText: { color: colors.green },
  settings: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingBottom: 16,
    gap: 8,
  },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: "800" },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    backgroundColor: colors.paper,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  choiceSelected: { backgroundColor: colors.green, borderColor: colors.green },
  choiceText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  choiceTextSelected: { color: colors.paper },
  status: {
    color: colors.green,
    backgroundColor: colors.soft,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    fontWeight: "600",
  },
  error: { color: colors.error, backgroundColor: colors.errorBackground },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: colors.border,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 3,
    paddingVertical: 6,
    borderRadius: 10,
  },
  tabSelected: { backgroundColor: colors.soft },
  tabText: { color: colors.muted, textAlign: "center", fontSize: 13, fontWeight: "600" },
  tabTextSelected: { color: colors.green, fontWeight: "800" },
  pressed: { opacity: 0.7 },
});
