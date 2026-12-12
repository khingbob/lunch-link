import { useEffect, useState } from "react";
import { Alert, BackHandler, Image, Pressable, ScrollView, StatusBar, Text, TextInput, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from "react-native-safe-area-context";
import { uuid } from "expo";
import {
  applyHours, attending, browseOrder, createSeries, dateKey, DEMO_USER, findByCode, friendlyDate,
  getPastLunchMates, hoursFor, joinSeries, lunchMeeting, lunchRound, matchReason, recommendLunches,
  searchLunches, suggestedStart, timeEnd, type Lobby, type TimeWindow,
} from "@lunchlink/core";
import { HostLunch } from "./HostLunch";
import { Preferences } from "./Preferences";
import { LunchDetail } from "./LunchDetail";
import { Action, attempt, People, s } from "./ui";
import { useDemo } from "./useDemo";

const tabs = ["For you", "Search", "My lunches", "Profile"] as const;
type Tab = typeof tabs[number];
const breaks = [
  { start: "11:00", end: "12:00" }, { start: "11:45", end: "12:45" },
  { start: "12:00", end: "13:00" }, { start: "12:30", end: "13:30" },
  { start: "13:00", end: "14:00" },
];
const generateHex = (bytes: number) => uuid.v4().replace(/-/g, "").slice(0, bytes * 2);
const windowLabel = (hours: TimeWindow | null) => hours ? hours.start + "–" + hours.end : "Any time";

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SafeAreaView style={s.screen}>
        <StatusBar barStyle="dark-content"/>
        <LunchLink/>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function LunchLink() {
  const { state, setState, temporary } = useDemo();
  const { lobbies, preferences, friends, weeklyHours } = state;
  const [tab, setTab] = useState<Tab>("For you");
  const [form, setForm] = useState<"host" | "preferences" | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [signing, setSigning] = useState(false);
  const [day, setDay] = useState(dateKey);
  const [passed, setPassed] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [editingTime, setEditingTime] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, TimeWindow | null>>({});
  const hours = day in overrides ? overrides[day] : hoursFor(day, weeklyHours);
  const selected = lobbies.find(l => l.id === selectedId);
  const mine = lobbies.filter(l => attending(l) && l.date >= dateKey())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const booking = mine.find(l => l.date === day);
  const matches = recommendLunches(lobbies, preferences ?? { languages: [], topics: [] }, DEMO_USER.id, { friends });
  const { pick, total } = lunchRound(matches, day, hours, passed);
  const feature = booking ?? pick?.lobby;
  const results = browseOrder(searchLunches(lobbies, day, hours, query), matches, passed);
  const mates = getPastLunchMates(lobbies, DEMO_USER.id);

  function back() {
    if (signing) setSigning(false);
    else if (selected) setSelectedId("");
    else if (form) setForm(null);
    else if (editingTime) setEditingTime(false);
    else if (tab !== "For you") switchTab("For you");
    else return false;
    return true;
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", back);
    return () => listener.remove();
  });

  function switchTab(next: Tab) {
    setEditingTime(false);
    if (next === "For you" && !pick) setPassed([]);
    setTab(next);
  }
  function open(lunch: Lobby) {
    setSelectedId(lunch.id);
    setEditingTime(false);
    setSigning(false);
  }
  function join(lunch: Lobby, regular: boolean) {
    attempt(() => {
      const updated = joinSeries(lobbies, lunch, DEMO_USER, regular, code);
      setState({ ...state, lobbies: updated });
      setPassed([]);
      open(lunch);
    });
  }
  function setBreak(value: TimeWindow | null) {
    if (repeat) {
      const weekday = new Date(day + "T12:00:00").getDay();
      setState({ ...state, weeklyHours: applyHours(weeklyHours, [weekday], value) });
    }
    setOverrides({ ...overrides, [day]: value });
    setEditingTime(false);
    setPassed([]);
  }
  function undo() {
    setPassed(passed.slice(0, -1));
    setTab("For you");
  }
  function list(items: Lobby[]) {
    return items.length === 0 ? <Text style={s.text}>{tab === "Search"
      ? "No lunches found. Try another day, time or search."
      : "Your next lunch will appear here."}</Text> : items.map(lunch => (
      <Pressable key={lunch.id} accessibilityRole="button" onPress={() => open(lunch)}
        style={({ pressed }) => [s.item, pressed && s.pressed]}>
        <Text style={s.kicker}>{friendlyDate(lunch.date)} · {lunch.time} {lunch.series && " · " + lunch.series.frequency}</Text>
        <Text style={s.h2}>{lunch.title}</Text>
        <Text style={s.note}>{attending(lunch) ? "Meet by the " + lunchMeeting(lunch).name.toLowerCase() + " · 1. OG" :
          lunch.languages.join(", ") + " · " + (lunch.capacity - lunch.members.length) + (lunch.capacity - lunch.members.length === 1 ? " seat left" : " seats left")}</Text>
      </Pressable>
    ));
  }

  if (selected) return <LunchDetail lunch={selected} state={state} update={setState} back={back}
    join={regular => join(selected, regular)} signing={signing} toggleSign={() => setSigning(!signing)}/>;

  const header = (
    <View style={s.header}>
      <Text style={s.brand}>lunchlink.</Text>
      {preferences && !form && <Action label="+ Host lunch" press={() => setForm("host")}/>}
    </View>
  );
  if (!preferences || form === "preferences") return (
    <>{header}<Preferences initial={preferences ?? undefined} onCancel={back} onSave={value => {
      setState({ ...state, user: DEMO_USER, preferences: value });
      setForm(null);
      setPassed([]);
      setTab("For you");
    }}/></>
  );
  if (form === "host") return (
    <HostLunch date={day} start={suggestedStart(lobbies, day, hours) ?? "12:00"}
      language={preferences.languages[0] ?? "English"} lobbies={lobbies} onCancel={back}
      onSubmit={(input, frequency) => {
        const created = createSeries(lobbies, input, DEMO_USER, frequency, generateHex);
        setState({ ...state, lobbies: [...created, ...lobbies] });
        setForm(null);
        setDay(input.date);
        setPassed([]);
        setTab("My lunches");
        open(created[0]);
      }}/>
  );

  return (
    <>
      {header}
      {temporary && <Text style={s.note}>Storage unavailable. Changes last for this session.</Text>}
      <ScrollView key={tab} contentContainerStyle={s.body} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
        {(tab === "For you" || tab === "Search") && (
          <>
            <View style={s.row}>
              <Text style={s.h2}>{tab === "Search" ? "Search lunches" : "Mensa Garching"}</Text>
              <Action label={windowLabel(hours) + "  ▾"} press={() => {
                setRepeat(!!hoursFor(day, weeklyHours));
                setEditingTime(!editingTime);
              }}/>
            </View>
            <View style={s.row}>
              {[0, 1, 2].map(n => dateKey(n)).map(date => (
                <Action key={date} kind="outline" label={friendlyDate(date)} selected={day === date}
                  press={() => { setDay(date); setPassed([]); setEditingTime(false); }}/>
              ))}
            </View>
            {editingTime && (
              <View style={s.stack}>
                <Text style={s.h2}>When are you free?</Text>
                <View style={s.inline}>
                  <Action label="Just this day" selected={!repeat} press={() => setRepeat(false)}/>
                  <Action label={"Every " + new Date(day + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long" })}
                    selected={repeat} press={() => setRepeat(true)}/>
                </View>
                <View style={s.row}>
                  {[null, ...breaks].map(value => (
                    <Action key={windowLabel(value)} label={windowLabel(value)} kind="outline"
                      selected={windowLabel(hours) === windowLabel(value)} press={() => setBreak(value)}/>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
        {tab === "For you" && (feature ? (
          <>
            <Image style={s.hero} source={require("../../public/lunch-friends.jpg")}/>
            <View style={s.stack}>
              <Text style={s.kicker}>{booking ? "You’re going" : `Pick ${passed.length + 1} of ${total}`} · {feature.time}–{timeEnd(feature.time)}</Text>
              <Text style={s.title} accessibilityRole="header">{feature.title}</Text>
              <Text style={s.text}>{booking ? "Meet by the " + lunchMeeting(booking).name.toLowerCase() + " · 1. OG" : feature.description || feature.category}</Text>
              <Text style={s.note}>{booking ? lunchMeeting(booking).directions : pick && matchReason(pick)}</Text>
            </View>
            <People lunch={feature}/>
            {booking ? <Action kind="primary" label="View lunch" press={() => open(booking)}/> : (
              <>
                <View style={s.inline}>
                  <Action kind="outline" label="Pass" press={() => {
                    setPassed([...passed, feature.id]);
                    if (passed.length + 1 >= total) switchTab("Search");
                  }}/>
                  <View style={s.flex}>
                    <Action kind="primary" label={feature.series ? "Choose dates" : "Join lunch"}
                      press={() => feature.series ? open(feature) : join(feature, false)}/>
                  </View>
                </View>
                <View style={s.row}>
                  <Action label="Details" press={() => open(feature)}/>
                  {!!passed.length && <Action label="Undo pass" press={undo}/>}
                  <Action label="Skip to search" press={() => switchTab("Search")}/>
                </View>
              </>
            )}
          </>
        ) : (
          <>
            <Text style={s.title}>No match this time</Text>
            <Text style={s.text}>Try a different lunch break or browse all groups.</Text>
            <Action kind="primary" label="Browse all" press={() => {
              setOverrides({ ...overrides, [day]: null });
              setQuery("");
              switchTab("Search");
            }}/>
          </>
        ))}
        {tab === "Search" && (
          <>
            <TextInput style={s.input} accessibilityLabel="Search lunches" placeholder="Topic, name or language"
              placeholderTextColor="#65796b" value={query} onChangeText={setQuery}/>
            {!!passed.length && <Action label="Undo pass" press={undo}/>}
            <View style={s.inline}>
              <TextInput style={[s.input, s.flex]} accessibilityLabel="Invite code" autoCapitalize="characters"
                placeholder="Invite code" placeholderTextColor="#65796b" value={code} autoCorrect={false} onChangeText={setCode}/>
              <Action label="Open" press={() => {
                const lunch = findByCode(lobbies, code);
                if (lunch) open(lunch);
                else Alert.alert("No upcoming lunch found", "Check the code or try LL-GARCH7.");
              }}/>
            </View>
            {list(results)}
          </>
        )}
        {tab === "My lunches" && <><Text style={s.title}>My lunches</Text>{list(mine)}</>}
        {tab === "Profile" && (
          <>
            <Text style={s.title}>{DEMO_USER.name}</Text>
            <Text style={s.text}>{preferences.languages.join(", ") || "All languages"} · {preferences.topics.join(", ") || "All topics"}</Text>
            <Action kind="outline" label="Edit preferences" press={() => setForm("preferences")}/>
            <Text style={s.h2}>Past lunch mates</Text>
            {mates.map(mate => {
              const friend = friends.includes(mate.id);
              return (
                <View key={mate.id} style={s.row}>
                  <Text style={s.text}>{mate.name}</Text>
                  <Action kind="outline" label={friend ? "Remove friend" : "Add friend"} press={() => {
                    setState({ ...state,
                      friends: friend ? friends.filter(id => id !== mate.id) : [...friends, mate.id],
                      invitations: state.invitations.filter(i => i.friendId !== mate.id),
                    });
                    setPassed([]);
                  }}/>
                </View>
              );
            })}
            <Text style={s.note}>Demo account · Changes stay on this device.</Text>
          </>
        )}
      </ScrollView>
      <View style={s.tabs}>
        {tabs.map(name => (
          <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }}
            style={[s.tab, tab === name && s.current]} onPress={() => switchTab(name)}>
            <Text style={s.tabLabel}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}
