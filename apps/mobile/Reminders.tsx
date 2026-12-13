import { isPresentation } from "../../packages/lunch-core/src/clock";
import { useEffect, useRef, useState } from "react";
import { Alert, AppState, Platform, Pressable, Share, Switch, Text, View } from "react-native";
import { File, Paths } from "expo-file-system";
import { MENSAS } from "@lunchlink/core";
import { calendarFile } from "../../packages/lunch-core/src/calendar";
import {
  alarmMinutes, bufferOptions, defaultWalk, reminderLog, reminderPlans, reminderPreview,
  reminderSettings, walkOptions, watchReminders,
  type ReminderProps, type ReminderSettings, type WatchProps,
} from "../../packages/lunch-core/src/reminders";
import { Action, s } from "./ui";

const logFile = () => new File(Paths.document, "lunchlink-reminders-sent.json");
const claim = reminderLog(() => {
  const file = logFile();
  return file.exists ? file.textSync() : null;
}, data => {
  const file = logFile();
  if (!file.exists) file.create();
  file.writeSync(data);
});

export function useReminderWatch({ state, onOpen }: WatchProps) {
  const latest = useRef({ state, onOpen });
  useEffect(() => { latest.current = { state, onOpen }; }, [state, onOpen]);
  useEffect(() => {
    if (!state.user || !reminderSettings(state).enabled) return;
    if (isPresentation()) return;
    const watch = watchReminders(state, plan => {
      if (AppState.currentState !== "active" || !claim(plan)) return;
      Alert.alert("Time to leave for lunch", plan.message, [
        { text: "Dismiss", style: "cancel" },
        { text: "View lunch", onPress: () => {
          const current = latest.current;
          const updated = reminderPlans(current.state).find(p => p.key === plan.key);
          if (updated) current.onOpen(updated.lunch);
        } },
      ]);
    });
    const resume = AppState.addEventListener("change", status => {
      if (status === "active") watch.check();
    });
    return () => { watch.stop(); resume.remove(); };
  }, [state]);
  return null;
}

function Minutes({ label, value, options, onChange }: {
  label: string; value: number; options: number[]; onChange: (minutes: number) => void;
}) {
  const index = options.indexOf(value);
  function step(delta: number) {
    const next = options[index + delta];
    return <Pressable accessibilityRole="button"
      accessibilityLabel={`${delta < 0 ? "Decrease" : "Increase"} ${label} by 5 minutes`}
      disabled={next === undefined} onPress={() => onChange(next)}
      style={[s.action, s.outline, { minWidth: 44, opacity: next === undefined ? 0.4 : 1 }]}>
      <Text style={s.h2}>{delta < 0 ? "−" : "+"}</Text>
    </Pressable>;
  }
  return <View style={s.row}>
    <Text style={s.note}>{label}</Text>
    <View style={s.inline}>
      {step(-1)}
      <Text style={s.text} accessibilityLiveRegion="polite">{value} min</Text>
      {step(1)}
    </View>
  </View>;
}

export function Reminders({ state, onChange }: ReminderProps) {
  const [editing, setEditing] = useState(false);
  const [, refresh] = useState(0);
  const settings = reminderSettings(state);
  const plans = reminderPlans(state);
  useEffect(() => {
    if (!settings.enabled) return;
    const timer = setInterval(() => refresh(value => value + 1), 15_000);
    return () => clearInterval(timer);
  }, [settings.enabled]);

  function update(patch: Partial<ReminderSettings>) {
    const next = { ...state, reminders: { ...settings, ...patch } };
    onChange(next);
  }
  async function exportCalendar() {
    try {
      const file = new File(Paths.cache, "lunch-reminders.ics");
      file.create({ overwrite: true });
      file.writeSync(calendarFile(plans.map(plan => plan.lunch), alarmMinutes(state)));
      if (Platform.OS === "ios") await Share.share({ url: file.uri });
      else await file.preview({ mimeType: "text/calendar" });
    } catch {
      Alert.alert("Couldn’t open the calendar file", "Check that you have an app that opens .ics files.");
    }
  }

  return <View style={s.item}>
    <View style={s.row}>
      <Text style={s.h2}>Smart reminders</Text>
      <Switch accessibilityLabel="Smart reminders" value={settings.enabled}
        onValueChange={enabled => update({ enabled })}/>
    </View>
    {settings.enabled ? <>
      <Text style={s.text}>{reminderPreview(plans[0])}</Text>
      <Action kind="outline" label={editing ? "Done" : "Walking times and buffer"} press={() => setEditing(!editing)}/>
      {editing && <>
        {MENSAS.map(({ name, shortName }) => <Minutes key={name} label={shortName}
          value={settings.walk[name] ?? defaultWalk} options={walkOptions}
          onChange={minutes => update({ walk: { ...settings.walk, [name]: minutes } })}/>)}
        <Minutes label="Extra buffer" value={settings.buffer} options={bufferOptions}
          onChange={buffer => update({ buffer })}/>
      </>}
      <Text style={s.note}>Keep LunchLink open for alerts. Times are local to Munich.</Text>
      {plans.length > 0 && <>
        <Action label="Export calendar alarms (.ics)" kind="outline" press={exportCalendar}/>
        <Text style={s.note}>Import the file for alerts while away. Calendar copies won’t update if plans change.</Text>
      </>}
    </> : <Text style={s.note}>Get a heads-up when it’s time to walk to your Mensa.</Text>}
  </View>;
}
