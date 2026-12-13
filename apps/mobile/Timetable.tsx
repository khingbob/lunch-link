import { useState } from "react";
import { File } from "expo-file-system";
import { Text, TextInput, View } from "react-native";
import { friendlyDate } from "@lunchlink/core";
import { breakSummary, MAX_TIMETABLE_SIZE, parseTimetable, type TimetableBreaks, type TimetableOptions } from "../../packages/lunch-core/src/timetable";
import { Action, s } from "./ui";

export function Timetable({ date, saved, onApply, children }: TimetableOptions & {
  date: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.stack}>
      <View style={s.inline}>
        <View style={s.flex}><Action label="Weekly hours" selected={!open} press={() => setOpen(false)}/></View>
        <View style={s.flex}><Action label="Import timetable" selected={open} press={() => setOpen(true)}/></View>
      </View>
      {Object.keys(saved).length > 0 && (
        <View style={s.row}>
          <Text style={[s.flex, s.note]}>Imported days override weekly hours.</Text>
          <Action label="Clear timetable" press={() => onApply(null)} />
        </View>
      )}
      {open ? <ImportPreview key={date} date={date} onApply={onApply} /> : children}
    </View>
  );
}

function ImportPreview({ date, onApply }: { date: string; onApply: (breaks: TimetableBreaks) => void }) {
  const [source, setSource] = useState("");
  const [preview, setPreview] = useState<TimetableBreaks>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");

  const [paste, setPaste] = useState(false);

  async function pick() {
    setError("");
    try {
      const file = await File.pickFileAsync({ multipleFiles: false });
      if (file.canceled) return;
      if (file.result.size > MAX_TIMETABLE_SIZE) throw new Error("Choose a timetable under 2 MB.");
      load(await file.result.text());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read the file. Try pasting the text.");
    }
  }

  function load(text: string) {
    setError("");
    setPreview({});
    try {
      const breaks = parseTimetable(text, date);
      setPreview(breaks);
      setSelected(Object.keys(breaks));
      setSource("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read your timetable.");
    }
  }

  return (
    <View style={s.stack}>
      <Text style={s.note}>We check four weeks from {friendlyDate(date)} in Munich time. Your timetable stays on this device.</Text>
      {Object.keys(preview).length === 0 ? <>
        <Action label="Choose .ics file" kind="primary" press={pick} />
        <Action label={paste ? "Hide text field" : "Paste .ics text"} press={() => setPaste(!paste)} />
        {paste && <>
          <TextInput value={source} onChangeText={setSource} autoCapitalize="none" autoCorrect={false} multiline
            accessibilityLabel="University timetable (.ics)" placeholder="Paste your university’s .ics text"
            style={[s.input, { height: 88, textAlignVertical: "top", paddingVertical: 10 }]} />
          <Action label="Preview breaks" kind="outline" press={() => load(source)} />
        </>}
        {!!error && <Text accessibilityRole="alert" style={[s.note, s.danger]}>{error}</Text>}
      </> : <>
        <Text style={s.note}>Choose which days to update. Only dates with classes are shown.</Text>
        {Object.entries(preview).map(([day, windows]) => (
          <Action key={day} label={friendlyDate(day) + " · " + breakSummary(windows)} selected={selected.includes(day)}
            kind="outline" press={() => setSelected(selected.includes(day) ? selected.filter(d => d !== day) : [...selected, day])} />
        ))}
        {selected.length > 0 && <Action kind="primary"
          label={`Apply to ${selected.length} ${selected.length === 1 ? "day" : "days"}`}
          press={() => onApply(Object.fromEntries(selected.map(day => [day, preview[day]])))} />}
        <Action label="Use another timetable" press={() => setPreview({})} />
      </>}
    </View>
  );
}
