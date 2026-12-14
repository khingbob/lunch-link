import { isPresentation, setPresentation } from "../../packages/lunch-core/src/clock";
import { reunionDraft } from "../../packages/lunch-core/src/reunionDraft";
import { exploreOptions } from "../../packages/lunch-core/src/explore";
import { makeUseHungry } from "../../packages/lunch-core/src/hungry";
import { Autopilot, pilotSummary } from "./Autopilot";
import { useReminderWatch, Reminders } from "./Reminders";
import { recap } from "../../packages/lunch-core/src/recap";
import { Recap, Streak } from "./Recap";
import { Roulette } from "./Roulette";
import Constants from "expo-constants";
import { makeUseRooms, shared } from "../../packages/lunch-core/src/useRooms";
import { useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Image, Pressable, ScrollView, StatusBar, Text, TextInput, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from "react-native-safe-area-context";
import { uuid } from "expo";
import {
  withLunchNote, MENSAS, MENSA_KINDS, surprisePick, VARIETY, varietyHint, MOODS, type Mood, attending, browseOrder, createSeries, dateKey, ended, isOpenDay, lunchDayOver, nextOpenDay, DEMO_USER, findByCode, friendlyDate,
  getPastLunchMates, activeBreak, withDayBreak, withWeeklyBreaks, fitsHours, joinSeries, lunchMeeting, lunchRound, matchReason,
  mensaInfo, recommendLunches, searchLunches, suggestedStart, userMensa,
  withTimetable, lunchDates, lunchHours, hoursLabel,
  type Lobby, type TimeWindow, type WeeklyHours,
} from "@lunchlink/core";
import { BreakPicker } from "./BreakPicker";
import { HostLunch } from "./HostLunch";
import { Preferences } from "./Preferences";
import { LunchAgain } from "./LunchAgain";
import { LunchDetail } from "./LunchDetail";
import { Action, attempt, People, s } from "./ui";
import { useDemo } from "./useDemo";

const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
const service = process.env.EXPO_PUBLIC_LUNCH_URL || "http://" + host + ":5200";
const useHungry = makeUseHungry({ useEffect, useState }, service);
const useRooms = makeUseRooms({ useEffect, useRef, useState }, service, () => uuid.v4());

const tabs = ["For you", "Lunches", "Profile"] as const;
type Tab = typeof tabs[number];
const generateHex = (bytes: number) => uuid.v4().replace(/-/g, "").slice(0, bytes * 2);

export default function App() {
  const [session, setSession] = useState(0);
  function restart(presenting: boolean) {
    setPresentation(presenting);
    setSession(previous => previous + 1);
  }
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SafeAreaView style={s.screen}>
        <StatusBar barStyle="dark-content"/>
        {isPresentation() && <View style={s.row}>
          <Action label="Reset demo · 11:55" press={() => restart(true)}/>
          <Action label="Exit demo" press={() => restart(false)}/>
        </View>}
        <LunchLink key={session} startDemo={() => restart(true)}/>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function LunchLink({ startDemo }: { startDemo: () => void }) {
  const { state, setState, temporary } = useDemo();
  const { lobbies, preferences, friends, weeklyHours } = state;
  const [tab, setTab] = useState<Tab>("For you");
  const [mineOnly, setMineOnly] = useState(false);
  const [form, setForm] = useState<"reunion" | "invite" | "history" | "streak" | "reminders" | "friends" | "matching" | "hungry" | "autopilot" | "roulette" | "host" | "preferences" | null>(null);
  const [noteId, setNoteId] = useState("");
  const [reunion, setReunion] = useState<ReturnType<typeof reunionDraft>>();
  const [selectedId, setSelectedId] = useState("");
  const [signing, setSigning] = useState(false);
  const [searchDay, setDay] = useState(dateKey);
  const browsing = tab === "Lunches" && !mineOnly;
  // After service, and at weekends, For you looks ahead to the next Mensa day.
  const forYouDay = lunchDayOver() ? nextOpenDay(dateKey()) : dateKey();
  const day = browsing ? searchDay : forYouDay;
  const [venuesOpen, setVenuesOpen] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [mood, setMood] = useState<Mood>();
  const [again, setAgain] = useState(false);
  const [passed, setPassed] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [editingTime, setEditingTime] = useState<false | "day" | "week">(false);
  const activeMensa = userMensa(preferences);
  const venue = mensaInfo(activeMensa);
  const hours = lunchHours(state, day);
  const days = lunchDates(state.timetable, day);
  const selected = lobbies.find(l => l.id === selectedId);
  const rooms = useRooms(state, setState, selected, message => Alert.alert("LunchLink", message), again && tab === "Profile");
  useEffect(() => {
    const offer = rooms.offered;
    if (offer && !selected) Alert.alert("Seat offered", offer.title, [
      { text: "Later" }, { text: "View", onPress: () => open(offer) },
    ]);
  }, [rooms.offered?.id]);
  useReminderWatch({ state, onOpen: open });
  const mine = lobbies.filter(l => attending(l) && !ended(l))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const booking = mine.find(l => l.location === activeMensa && l.date === day && fitsHours(l, hours));
  const matches = recommendLunches(lobbies, { ...(preferences ?? { languages: [], topics: [] }), mood }, DEMO_USER.id, { friends, variety: state.variety });
  const hungry = useHungry(state, matches, rooms, form === "hungry", lunch => {
    setForm(null); setExploring(false); open(lunch);
  }, title => Alert.alert("Open seat", title, [
    { text: "Later" }, { text: "View", onPress: () => { setSelectedId(""); setForm("hungry"); } },
  ]));
  const proposals = pilotSummary(state);
  const { pick, total } = lunchRound(matches, day, hours, passed);
  const feature = booking ? undefined : pick?.lobby;
  const found = browseOrder(searchLunches(lobbies, day, hours, query, activeMensa, state.blind), matches, passed);
  const results = [...found.filter(attending), ...found.filter(l => !attending(l))];
  const mates = getPastLunchMates(lobbies, DEMO_USER.id);

  function back() {
    if (signing) setSigning(false);
    else if (selected) setSelectedId("");
    else if (form === "history" && noteId) setNoteId("");
    else if (form === "reunion") setForm("history");
    else if (form) setForm(null);
    else if (editingTime) setEditingTime(false);
    else if (exploring) setExploring(false);
    else if (venuesOpen) setVenuesOpen(false);
    else if (tab !== "For you") switchTab("For you");
    else return false;
    return true;
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", back);
    return () => listener.remove();
  });

  function switchTab(next: Tab) {
    setVenuesOpen(false);
    setExploring(false);
    setEditingTime(false);
    if (next === "For you" && (!pick || day !== dateKey())) setPassed([]);
    if (next === "Lunches" && tab !== "Lunches") { setDay(forYouDay); setMineOnly(false); }
    setTab(next);
  }
  function browse() {
    switchTab("Lunches");
    setMineOnly(false);
  }
  function showLunches(mine: boolean) {
    setMineOnly(mine);
    setQuery("");
    setEditingTime(false);
    if (!mine) setDay(forYouDay);
  }
  function open(lunch: Lobby) {
    setSelectedId(lunch.id);
    setEditingTime(false);
    setSigning(false);
  }
  function join(lunch: Lobby, regular: boolean) {
    attempt(() => {
      const updated = joinSeries(lobbies, lunch, DEMO_USER, regular, shared(lunch) ? lunch.inviteCode : code);
      void rooms.book({ ...state, lobbies: updated }).then(joined => {
        if (joined) { setPassed([]); open(lunch); }
      });
    });
  }
  function applyDayBreak(value: TimeWindow | null) {
    setState(withDayBreak(state, day, value));
    setEditingTime(false);
    setPassed([]);
  }
  function saveWeeklyBreaks(nextWeekly: WeeklyHours, selectedDays: number[]) {
    setState(withWeeklyBreaks(state, nextWeekly, selectedDays));
    setEditingTime(false);
    setPassed([]);
  }
  function undo() {
    setPassed(passed.slice(0, -1));
    setTab("For you");
  }
  function list(items: Lobby[]) {
    return items.length === 0 ? <Text style={s.text}>{browsing
      ? `No lunches found at ${venue.shortName}. Try another day, time or search.`
      : "Your next lunch will appear here."}</Text> : items.map(lunch => (
      <Pressable key={lunch.id} accessibilityRole="button" onPress={() => open(lunch)}
        style={({ pressed }) => [s.item, pressed && s.pressed]}>
        <Text style={s.kicker}>{friendlyDate(lunch.date)} · {lunch.time} {lunch.series && " · " + lunch.series.frequency}</Text>
        <Text style={s.h2}>{lunch.title}</Text>
        {lunch.newcomers && !attending(lunch) && <Text style={s.note}>New faces welcome</Text>}
        <Text style={s.note}>{lunch.waitlist ? lunch.waitlist.offered ? "Seat offered" : "Waitlist · #" + lunch.waitlist.position :
          lunch.reserved ? "Seats held for waitlist" : attending(lunch)
          ? `${lunch.location} · Meet by the ${lunchMeeting(lunch).name.toLowerCase()} · ${mensaInfo(lunch.location).floor}`
          : `${lunch.languages.join(", ")} · ${lunch.capacity - lunch.members.length}${lunch.capacity - lunch.members.length === 1 ? " seat left" : " seats left"}`}</Text>
      </Pressable>
    ));
  }

  if (selected) return <LunchDetail rooms={rooms} lunch={selected} code={shared(selected) ? selected.inviteCode : code} state={state} update={setState} back={back}
    join={regular => join(selected, regular)} signing={signing} toggleSign={() => setSigning(!signing)}/>;

  const weeks = recap(state).streak.current;
  const header = (
    <View style={s.header}>
      <Text style={[s.brand, { fontSize: 21 }]}>lunchlink.</Text>
      {state.user && preferences && !form && <>
        {weeks > 0 && <Pressable style={s.action} accessibilityRole="button" accessibilityLabel={"Lunch streak, " + weeks + " weeks"}
          onPress={() => setForm("streak")}><Text style={s.actionText}>🔥 {weeks}</Text></Pressable>}
        {tab === "For you" ? <Pressable accessibilityRole="button" accessibilityLabel="Campus Mensa"
          style={[s.action, { flexShrink: 1 }]} accessibilityState={{ expanded: venuesOpen }}
          onPress={() => setVenuesOpen(!venuesOpen)}>
          <Text style={s.actionText}>{venue.shortName} ▾</Text>
        </Pressable> : <Action label="+ Host lunch" press={() => setForm("host")}/>}
      </>}
    </View>
  );
  if (!state.user && form !== "preferences") return <ScrollView contentContainerStyle={[s.body, { flexGrow: 1, justifyContent: "center" }]}>
    <Text style={s.brand}>lunchlink.</Text>
    <Image style={s.hero} source={require("../../public/lunch-friends.jpg")}/>
    <Text style={s.title}>Find someone to have lunch with.</Text>
    <Action kind="primary" label="Continue as a demo student" press={() => {
      setState({ ...state, user: DEMO_USER, preferences: preferences ?? { languages: [], topics: [], interests: [] } });
      setPassed([]); setDay(dateKey()); switchTab("For you");
    }}/>
    <Action label="Register with my preferences" press={() => setForm("preferences")}/>
    <Action label="Start presentation · 11:55" press={startDemo}/>
    <Text style={s.note}>Try fictional lunches without a TUM account or password.</Text>
  </ScrollView>;
  if (!preferences || form === "preferences") return (
    <>
      {header}
      <Preferences
        initial={preferences ?? undefined}
        availability={lunchHours(state, dateKey())}
        lobbies={lobbies}
        userId={DEMO_USER.id}
        friends={friends}
        onCancel={back}
        onSave={value => {
          setState({ ...state, user: DEMO_USER, preferences: value });
          setForm(null);
          setQuery("");
          setPassed([]);
          setTab("For you");
        }}
      />
    </>
  );
  if (form === "history" || form === "streak" || form === "reminders" || form === "friends") {
    return <ScrollView contentContainerStyle={s.body} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <Action label={form === "streak" ? "‹ Back" : "‹ Profile"} press={back}/>
      {form === "streak" && <Streak state={state}/>}
      {form === "history" && <>
        <Text style={s.title}>Lunch history</Text>
        <Recap state={state}/>
        <Text style={s.h2}>Past lunches</Text>
        {lobbies.filter(l => attending(l) && ended(l)).sort((a,b) => b.date.localeCompare(a.date)).map(l =>
          <View key={l.id} style={s.item}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: noteId === l.id }}
              onPress={() => setNoteId(noteId === l.id ? "" : l.id)}>
              <Text style={s.h2}>{l.title} {noteId === l.id ? "−" : "+"}</Text>
              <Text style={s.note}>{friendlyDate(l.date)} · {l.location}{state.lunchNotes?.[l.id] ? " · My note" : ""}</Text>
            </Pressable>
            {noteId === l.id && <>
              <Text style={s.note}>Notes stay on this device. Anyone using this demo profile can see them.</Text>
              <TextInput accessibilityLabel="My lunch note" style={[s.input, { minHeight: 96 }]} multiline maxLength={400}
                placeholder="What would you like to pick up next time?" placeholderTextColor="#65796b"
                value={state.lunchNotes?.[l.id] ?? ""}
                onChangeText={value => setState(current => withLunchNote(current, l.id, value))}/>
              {!!state.lunchNotes?.[l.id] && <Action label="Delete note" press={() =>
                setState(current => withLunchNote(current, l.id, ""))}/>}
              <Action kind="outline" label="Plan a reunion" press={() => {
                setReunion(reunionDraft(state, l));
                setForm("reunion");
              }}/>
            </>}
          </View>)}
      </>}
      {form === "reminders" && <Reminders state={state} onChange={setState}/>}
      {form === "friends" && <>
        <Action kind="outline" label={again ? "Hide private choices" : "Lunch again?"} press={() => setAgain(!again)}/>
        {again && <LunchAgain rooms={rooms} state={state} onChange={setState}/>}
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
      </>}
    </ScrollView>;
  }
  if (form === "invite") return <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
    <Action label="‹ Back" press={back}/>
    <Text style={s.title}>Enter invite code</Text>
    <Text style={s.note}>Enter the code your host shared with you.</Text>
    <View style={s.inline}>
      <TextInput style={[s.input, s.flex]} accessibilityLabel="Invite code" autoCapitalize="characters"
        placeholder="Invite code" placeholderTextColor="#65796b" value={code} autoCorrect={false} onChangeText={setCode}/>
      <Action label="Open" press={async () => {
        if (code.trim().toUpperCase().startsWith("LL-R-")) {
          const result = await rooms.run({ op: "get", code: code.trim().toUpperCase() });
          if (result && ended(result.lunch)) return Alert.alert("This lunch has ended.");
          if (result) open(result.lunch);
          return;
        }
        const lunch = findByCode(lobbies, code);
        if (lunch) open(lunch);
        else Alert.alert("No upcoming lunch found", "Check the code or try LL-GARCH7.");
      }}/>
    </View>
  </ScrollView>;
  if (form === "matching") return <ScrollView contentContainerStyle={s.body}>
    <Action label="‹ Explore" press={back}/>
    <Text style={s.title}>Matching preferences</Text>
    <Text style={s.h2}>Familiarity</Text>
    <View style={s.row}>
      {VARIETY.map(value => <Action key={value} label={value} selected={value === (state.variety ?? "Balanced")}
        press={() => { setPassed([]); setState({ ...state, variety: value }); }}/>)}
    </View>
    <Text style={s.note}>{varietyHint[state.variety ?? "Balanced"]}</Text>
    <Action kind="outline" label={"Blind matching · " + (state.blind ? "On" : "Off")} selected={!!state.blind} press={() => setState({ ...state, blind: !state.blind })}/>
    <Text style={s.note}>Hide names and photos until you join.</Text>
    <Text style={s.note}>Choose a mood to put matching groups first.</Text>
    <View style={s.row}>
      {[undefined, ...MOODS].map(value => <Action key={value ?? "any"} label={value ?? "Any mood"}
        selected={mood === value} press={() => { setMood(value); setPassed([]); }}/>)}
    </View>
    <Action kind="primary" label="Show matches" press={() => { setForm(null); setExploring(false); }}/>
  </ScrollView>;
  if (form === "hungry") return <ScrollView contentContainerStyle={s.body}>
    <Action label="‹ Explore" press={back}/>
    <Text style={s.title}>I’m hungry</Text>
    <Text style={s.note}>Last-minute lunches at {venue.name}</Text>
    {hungry.lunch ? <>
      <Text style={s.kicker}>{hungry.label} · {friendlyDate(hungry.lunch.date)} at {hungry.lunch.time}</Text>
      <Text style={s.h2}>{hungry.lunch.title}</Text>
      <Action kind="primary" label="View lunch" press={hungry.review}/>
    </> : <Text style={s.note}>No open lunches fit right now. Try another break.</Text>}
    <Text style={s.h2}>Free for a spontaneous lunch?</Text>
    <Text style={s.note}>Keep LunchLink open for invitations. Your schedule stays private. You decide whether to join.</Text>
    {hungry.active ? <Action kind="outline" label={"Stop looking · " + hungry.remaining + " min left"} press={() => hungry.watch(0)}/> :
      <View style={s.row}>{[15,30,60].map(minutes =>
        <Action key={minutes} kind="outline" label={minutes + " min"} press={() => hungry.watch(minutes)}/>)}</View>}
    {hungry.offline && <Text style={s.note}>Live invitations unavailable. Reconnecting…</Text>}
  </ScrollView>;
  if (form === "autopilot") return <>
    <Action label="‹ Back" press={back}/>
    <Autopilot state={state} onChange={setState} onHost={() => setForm("host")} onAccept={lunch => {
      setDay(lunch.date); setForm(null); setExploring(false); join(lunch, false);
    }}/>
  </>;
  if (form === "roulette") return <Roulette state={state} date={day} hours={hours}
    onCancel={back} onConfirm={lunch => {
      setState({ ...state, lobbies: [lunch, ...lobbies] });
      setForm(null);
      setExploring(false);
      open(lunch);
    }}/>;
  if (form === "host" || form === "reunion") return (
    <HostLunch date={day} start={suggestedStart(lobbies, day, hours) ?? ""}
      reunion={form === "reunion" ? reunion : undefined}
      days={form === "reunion" ? Array.from({ length: 7 }, (_, i) => dateKey(i + 1)) : days} windowFor={date => lunchHours(state, date)}
      language={preferences.languages[0] ?? "English"} location={form === "reunion" ? reunion?.location ?? activeMensa : activeMensa} lobbies={lobbies} onCancel={back}
      onSubmit={(input, frequency) => {
        const created = createSeries(lobbies, input, DEMO_USER, frequency, generateHex);
        setState({ ...state, lobbies: [...created, ...lobbies] });
        setForm(null);
        setDay(input.date);
        setPassed([]);
        setTab("Lunches");
        setMineOnly(true);
        open(created[0]);
      }}/>
  );

  if (editingTime) return (
    <ScrollView contentContainerStyle={s.body} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <BreakPicker key={editingTime} weeklyFirst={editingTime === "week"} onSettings={() => setEditingTime("week")}
        day={day}
        current={activeBreak(state, day)}
        timetable={{ saved: state.timetable, onApply: changes => {
          setState(withTimetable(state, changes));
          if (changes && browsing) setDay(Object.keys(changes).sort()[0]);
          setPassed([]);
          setEditingTime(false);
        } }}
        weeklyHours={weeklyHours}
        matches={matches}
        onApplyDay={applyDayBreak}
        onSaveWeekly={saveWeeklyBreaks}
        onClose={() => setEditingTime(false)}
      />
    </ScrollView>
  );

  if (exploring) return <ScrollView contentContainerStyle={s.body}>
    <Action label="‹ Back to For you" press={back}/>
    <Text style={s.title}>Explore lunches</Text>
    {exploreOptions.map(({ id, title, hint }) => {
      const badge = id === "autopilot" ? proposals : id === "hungry" && hungry.active ? hungry.remaining + " min left" : "";
      return <Pressable key={id} accessibilityRole="button" accessibilityLabel={title} accessibilityHint={hint}
        style={({ pressed }) => [s.item, s.inline, pressed && s.pressed]} onPress={() => {
          if (id !== "surprise") return setForm(id);
          const extra = surprisePick(matches, day, hours, passed, feature?.id);
          if (extra) { setExploring(false); open(extra.lobby); }
          else Alert.alert("No new topics fit this break", "Try another time.");
        }}>
        <View style={[s.flex, s.stack]}>
          <Text style={s.h2}>{title}{badge ? " · " + badge : ""}</Text>
          <Text style={s.note}>{hint}</Text>
        </View>
        <Text style={s.h2}>›</Text>
      </Pressable>;
    })}
  </ScrollView>;

  const chosenInterests = preferences.interests?.length ? preferences.interests : preferences.topics;

  return (
    <>
      {header}
      {venuesOpen && tab === "For you" && <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={[s.stack, { paddingHorizontal: 20 }]}>
        {MENSA_KINDS.map(kind => <View key={kind} style={s.stack}>
          <Text style={s.kicker}>{kind === "Mensa" ? "Mensas" : "StuBistroMensas"}</Text>
          {MENSAS.filter(item => item.kind === kind).map(item => <Action key={item.name} label={item.name} selected={item.name === activeMensa}
            press={() => {
              setState({ ...state, preferences: { ...preferences, mensa: item.name } });
              setPassed([]); setQuery(""); setVenuesOpen(false);
            }}/>)}
        </View>)}
      </ScrollView>}
      {temporary && <Text style={s.note}>Storage unavailable. Changes last for this session.</Text>}
      <ScrollView key={tab} contentContainerStyle={s.body} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
        {tab === "Lunches" && (
          <View style={s.inline}>
            <View style={s.flex}><Action kind="outline" label="All lunches" selected={!mineOnly} press={() => showLunches(false)}/></View>
            <View style={s.flex}><Action kind="outline" label={"My lunches" + (mine.length ? " · " + mine.length : "")}
              selected={mineOnly} press={() => showLunches(true)}/></View>
          </View>
        )}
        {browsing && (
          <>
            <View style={s.row}>
              <View style={s.stack}>
                <Text style={s.h2}>{`Lunches · ${venue.shortName}`}</Text>
                {days.length > 3 && <Text style={s.note}>{friendlyDate(day)} · Swipe dates below</Text>}
              </View>
              <Action label={hoursLabel(hours) + "  ▾"} press={() => setEditingTime("day")}/>
            </View>
            <ScrollView horizontal contentContainerStyle={[s.inline, { flexGrow: 1, justifyContent: "space-between" }]}>
              {days.map(date => (
                <Action key={date} kind="outline" label={friendlyDate(date)} selected={day === date}
                  press={() => { setDay(date); setPassed([]); setEditingTime(false); }}/>
              ))}
            </ScrollView>
          </>
        )}
        {tab === "For you" && (
          <View style={s.stack}>
            <View style={s.row}>
              <Text style={s.h2}>For you</Text>
              <View style={s.inline}>
                <Action label="Invite code" press={() => { setCode(""); setForm("invite"); }}/>
                <Action kind="outline" label="+ Create" press={() => setForm("host")}/>
              </View>
            </View>
            <View style={s.inline}>
              <View style={s.flex}><Action label={friendlyDate(day) + " · " + hoursLabel(hours) + " ▾"} press={() => setEditingTime("day")}/></View>
              <Action kind="outline" label="Explore" press={() => setExploring(true)}/>
            </View>
          </View>
        )}
        {tab === "For you" && (
          <Pressable accessibilityRole="button" accessibilityHint="Opens My lunches"
            onPress={() => { switchTab("Lunches"); setMineOnly(true); }}
            style={({ pressed }) => [s.card, pressed && s.pressed]}>
            <Text style={s.kicker}>Your next lunch</Text>
            {mine[0] ? <>
              <Text style={s.cardTitle}>{mine[0].title}</Text>
              <Text style={s.note}>{friendlyDate(mine[0].date)} · {mine[0].time} · {mensaInfo(mine[0].location).shortName} · Meet by the {lunchMeeting(mine[0]).name.toLowerCase()}</Text>
              <View style={s.row}>
                <Text style={s.note}>{mine[0].members.length} going</Text>
                <Text style={s.link}>My lunches ›</Text>
              </View>
            </> : <>
              <Text style={s.cardTitle}>No lunch planned yet</Text>
              <Text style={s.note}>Join a table below or browse what’s on this week.</Text>
            </>}
          </Pressable>
        )}
        {tab === "For you" && (
          <View style={s.card}>
            <Text style={s.kicker}>Picked for you{feature ? ` · ${passed.length + 1} of ${total}` : ""}</Text>
            {feature ? <>
              <Pressable accessibilityRole="button" onPress={() => open(feature)}>
                <Text style={s.cardTitle}>{feature.title}</Text>
              </Pressable>
              <Text style={s.note}>{friendlyDate(feature.date)} · {feature.time} · {feature.tableNumber !== undefined ? "Table " + feature.tableNumber : mensaInfo(feature.location).shortName}</Text>
              <Text style={s.text} numberOfLines={2}>{feature.description || feature.category}</Text>
              {pick && <Text style={s.note}>{matchReason(pick, state.blind, hours)}</Text>}
              {feature.newcomers && <Text style={s.welcome}>New faces welcome</Text>}
              {state.blind ? <Text style={s.note}>{feature.members.length} of {feature.capacity} going · Blind matching</Text> : <People lunch={feature}/>}
              <View style={s.inline}>
                <Action kind="outline" label="Pass" press={() => {
                  setPassed([...passed, feature.id]);
                  if (passed.length + 1 >= total) browse();
                }}/>
                <View style={s.flex}>
                  <Action kind="primary" label={feature.series ? "Choose dates" : "Join lunch"}
                    press={() => feature.series ? open(feature) : join(feature, false)}/>
                </View>
              </View>
              {!!passed.length && <Action label="Undo pass" press={undo}/>}
            </> : booking ? <>
              <Text style={s.cardTitle}>You’re set for {friendlyDate(booking.date).replace("Today", "today").replace("Tomorrow", "tomorrow")}</Text>
              <Text style={s.note}>You’re having lunch at {booking.time}. See what’s on for the rest of the week.</Text>
              <Action kind="primary" label="Browse lunches" press={() => browse()}/>
            </> : lunchDayOver() ? <>
              <Text style={s.cardTitle}>{isOpenDay(dateKey()) ? "That’s it for today" : "The Mensa is closed today"}</Text>
              <Text style={s.note}>{isOpenDay(dateKey()) ? "Today’s lunches have ended." : "Mensas open Monday to Friday."} Find a group for the next Mensa day.</Text>
              <Action kind="primary" label="See the next Mensa day" press={() => { setQuery(""); browse(); }}/>
            </> : state.timetable[day] ? <>
              <Text style={s.cardTitle}>No match this time</Text>
              <Text style={s.note}>No groups fit your timetable. Try another date or adjust your break.</Text>
              <Action kind="primary" label="Adjust break" press={() => setEditingTime("day")}/>
            </> : <>
              <Text style={s.cardTitle}>No match this time</Text>
              <Text style={s.note}>Try a different lunch break or browse all groups at {venue.name}.</Text>
              <Action kind="primary" label="Browse all" press={() => {
                applyDayBreak(null);
                setQuery("");
                browse();
              }}/>
            </>}
          </View>
        )}
        {browsing && (
          <>
            <TextInput style={s.input} accessibilityLabel="Search lunches" placeholder="Topic, interest, name or language"
              placeholderTextColor="#65796b" value={query} onChangeText={setQuery}/>
            {!!passed.length && <Action label="Undo pass" press={undo}/>}
            {list(results)}
          </>
        )}
        {tab === "Lunches" && mineOnly && <>
          {proposals && <Action label={"Autopilot · " + proposals} press={() => setForm("autopilot")}/>}
          {list([...rooms.waiting, ...mine])}</>}
        {tab === "Profile" && (
          <>
            <Text style={s.title}>{DEMO_USER.name}</Text>
            <Text style={s.text}>{venue.name}</Text>
            <Text style={s.note}>{preferences.languages.join(", ") || "All languages"} · {chosenInterests.join(", ") || "All interests"}</Text>
            <Action kind="outline" label="Edit preferences" press={() => setForm("preferences")}/>
            <Action label="Friends & past lunch mates" press={() => setForm("friends")}/>
            <Action label="Schedule settings" press={() => setEditingTime("week")}/>
            <Action label="Smart reminders" press={() => setForm("reminders")}/>
            <Action label="Lunch history" press={() => setForm("history")}/>
            {!isPresentation() && <Action label="Start presentation · 11:55" press={startDemo}/>}
            {!isPresentation() && <Action label="Sign out" press={() => { setState({ ...state, user: null }); switchTab("For you"); }}/>}
            <Text style={s.note}>Demo account · Shared lunches use the demo server.</Text>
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
