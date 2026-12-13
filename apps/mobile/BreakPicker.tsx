import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import {
  BREAK_MARKS, MIN_BREAK_STEPS, adjustBreakWindow, breakSlot, applyHours, friendlyDate, groupHours, matchesOn, stepBreakBound,
  weekdays, type Match, type TimeWindow, type WeeklyHours,
} from "@lunchlink/core";
import { Timetable } from "./Timetable";
import { breakSummary, type TimetableOptions } from "../../packages/lunch-core/src/timetable";
import { Action, s } from "./ui";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WORKWEEK = weekdays.slice(0, 5);
const PRESETS: (TimeWindow | null)[] = [
  null,
  { start: "12:00", end: "13:00" },
];
const FULL_WINDOW = { start: BREAK_MARKS[0], end: BREAK_MARKS[BREAK_MARKS.length - 1] };

function windowLabel(value: TimeWindow | null) {
  return value ? `${value.start}–${value.end}` : "Any time";
}

function dayListLabel(days: number[]) {
  days = weekdays.filter(day => days.includes(day));
  if (days.length === 7) return "Every day";
  if (days.join() === WORKWEEK.join()) return "Mon–Fri";
  return days.map(d => DAYS[d]).join(", ");
}

function normalizeWindow(value: TimeWindow | null): TimeWindow | null {
  if (!value) return null;
  if (value.start === FULL_WINDOW.start && value.end === FULL_WINDOW.end) return null;
  return { start: value.start, end: value.end };
}

export function BreakPicker({
  day,
  current,
  timetable,
  weeklyHours,
  matches,
  onApplyDay,
  onSaveWeekly,
  onClose,
  weeklyFirst: repeat = false,
  onSettings,
}: {
  day: string;
  current: TimeWindow | null;
  timetable: TimetableOptions;
  weeklyHours: WeeklyHours;
  matches: Match[];
  onApplyDay: (window: TimeWindow | null) => void;
  onSaveWeekly: (next: WeeklyHours, selectedDays: number[]) => void;
  onClose: () => void;
  weeklyFirst?: boolean;
  onSettings?: () => void;
}) {
  const weekday = new Date(day + "T12:00:00").getDay();
  const groups = groupHours(weeklyHours);
  const initialGroup = groups.find(g => g.days.includes(weekday)) ?? groups[0];
  const imported = timetable.saved[day];
  const [selectedDays, setSelectedDays] = useState<number[]>(initialGroup?.days ?? [weekday]);
  const [draft, setDraft] = useState<TimeWindow | null>(() => {
    const initial = normalizeWindow(current);
    return repeat ? initialGroup?.window ?? initial ?? PRESETS[1] : initial;
  });
  const activeBounds = draft ?? FULL_WINDOW;
  const count = repeat ? 0 : matchesOn(matches, day, draft).length;

  function step(bound: "start" | "end", delta: -1 | 1) {
    setDraft(normalizeWindow(stepBreakBound(activeBounds, bound, delta)));
  }

  const width = useRef(0);
  const drag = useRef<0 | 1 | null>(null);
  const left = breakSlot(activeBounds.start);
  const right = breakSlot(activeBounds.end);
  const last = BREAK_MARKS.length - 1;
  function move(event: GestureResponderEvent) {
    if (!width.current) return;
    const slot = Math.round(event.nativeEvent.locationX / width.current * last);
    if (drag.current === null) drag.current = Math.abs(slot - left) <= Math.abs(slot - right) ? 0 : 1;
    const thumb = drag.current;
    setDraft(previous => {
      const current = previous ?? FULL_WINDOW;
      const next = adjustBreakWindow(current, thumb === 0 ? slot : breakSlot(current.start),
        thumb === 1 ? slot : breakSlot(current.end), thumb);
      return normalizeWindow(next);
    });
  }

  const manual = (
    <View style={styles.sheet}>
      {!repeat && <Text style={s.note}>{friendlyDate(day)} · Lunch takes 45 minutes.</Text>}
      {!repeat && imported && <Text style={s.note}>Timetable · {breakSummary(imported)}</Text>}
      <View style={styles.adjustBox}>
        {(["start", "end"] as const).map(bound => {
          const label = bound === "start" ? "start" : "finish";
          return (
            <View key={bound} style={styles.bound}>
              <Text style={s.note}>{bound === "start" ? "Free from" : "Finish by"}</Text>
              <View style={styles.stepper}>
                <Pressable accessibilityRole="button" accessibilityLabel={"Earlier " + label}
                  disabled={bound === "start" ? left === 0 : right === MIN_BREAK_STEPS}
                  onPress={() => step(bound, -1)} style={styles.stepBtn}>
                  <Text style={styles.stepText}>−</Text>
                </Pressable>
                <Text style={styles.timeValue}>{activeBounds[bound]}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={"Later " + label}
                  disabled={bound === "start" ? left === last - MIN_BREAK_STEPS : right === last}
                  onPress={() => step(bound, 1)} style={styles.stepBtn}>
                  <Text style={styles.stepText}>+</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.track}
        onLayout={event => { width.current = event.nativeEvent.layout.width; }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={event => { drag.current = null; move(event); }}
        onResponderMove={move}
        onResponderTerminationRequest={() => false}>
        <View pointerEvents="none" style={styles.rail}>
          <View style={[styles.fill, { left: `${100 * left / last}%`, right: `${100 * (last - right) / last}%` }]}/>
          {[left, right].map((slot, index) => (
            <View key={index} style={[styles.handle, { left: `${100 * slot / last}%` }]}/>
          ))}
        </View>
      </View>
      <View style={styles.ticks}>
        {["11:00", "12:00", "13:00", "14:00"].map(time => <Text style={s.note} key={time}>{time}</Text>)}
      </View>
      <View style={styles.presets}>
        {PRESETS.map(preset => (
          <Action
            key={windowLabel(preset)}
            label={windowLabel(preset)}
            kind="outline"
            selected={windowLabel(draft) === windowLabel(preset)}
            press={() => setDraft(preset)}
          />
        ))}
      </View>

      {repeat && (
        <View style={styles.repeatSection}>
          <View style={s.row}>
            <Text style={s.note}>Repeat on</Text>
            <View style={s.inline}>
              <Action label={DAYS[weekday]} press={() => setSelectedDays([weekday])} />
              <Action label="Mon–Fri" press={() => setSelectedDays(WORKWEEK)} />
            </View>
          </View>
          <View style={styles.dayGrid}>
            {weekdays.map(w => {
              const active = selectedDays.includes(w);
              return (
                <Pressable
                  key={w}
                  accessibilityRole="checkbox"
                  accessibilityLabel={DAYS[w]}
                  accessibilityState={{ checked: active }}
                  onPress={() => setSelectedDays(active ? selectedDays.filter(d => d !== w) : [...selectedDays, w])}
                  style={[styles.dayBtn, active && styles.daySelected]}
                >
                  <Text style={[styles.dayText, active && s.white]}>{DAYS[w].slice(0, 2)}</Text>
                </Pressable>
              );
            })}
          </View>
          {groups.length > 0 && (
            <View style={styles.savedList}>
              <View style={s.row}>
                <Text style={s.note}>Saved breaks</Text>
                <Action label="Clear week" press={() => onSaveWeekly({}, weekdays)} />
              </View>
              {groups.map(group => (
                <Pressable
                  key={`${group.days.join("-")}-${windowLabel(group.window)}`}
                  onPress={() => {
                    setSelectedDays(group.days);
                    setDraft(group.window);
                  }}
                  style={styles.savedRow}
                >
                  <Text style={s.text}>{dayListLabel(group.days)}</Text>
                  <Text style={s.actionText}>{windowLabel(group.window)}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {!repeat && <Text style={styles.preview} accessibilityLiveRegion="polite">
        {count === 0
          ? "No matching lunches in this break."
          : `${count} ${count === 1 ? "lunch fits" : "lunches fit"} your preferences and schedule.`}
      </Text>}

      <Action
        kind="primary"
        label={repeat ? (selectedDays.length ? `${draft ? "Save" : "Clear"} for ${dayListLabel(selectedDays)}` : "Choose at least one day") : imported ? "Use manual hours for this day" : "Show lunches"}
        press={() => {
          if (repeat) {
            if (!selectedDays.length) return;
            onSaveWeekly(applyHours(weeklyHours, selectedDays, draft), selectedDays);
          } else {
            onApplyDay(draft && { ...draft, date: day });
          }
        }}
      />
    </View>
  );

  return (
    <View style={styles.sheet}>
      <View style={s.row}>
        <Text style={s.h2}>{repeat ? "Schedule settings" : "When are you free?"}</Text>
        <Action label="Close" press={onClose} />
      </View>
      {repeat ? <Timetable date={day} {...timetable}>{manual}</Timetable> : manual}
      {!repeat && onSettings && (
        <Pressable accessibilityRole="button" accessibilityLabel="Schedule settings" onPress={onSettings} style={styles.settings}>
          <View style={s.flex}>
            <Text style={styles.settingsLabel}>Schedule settings</Text>
            <Text style={s.note}>Weekly hours and timetable</Text>
          </View>
          <Text style={styles.stepText}>›</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: 12 },
  settings: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4, paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#c5d6c9" },
  settingsLabel: { color: "#205642", fontSize: 16, fontWeight: "700" },
  presets: { flexDirection: "row", justifyContent: "space-around", gap: 8, flexWrap: "wrap" },
  adjustBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  bound: { alignItems: "center" },
  stepper: { flexDirection: "row", alignItems: "center" },
  stepBtn: { minWidth: 39, minHeight: 44, alignItems: "center", justifyContent: "center" },
  stepText: { color: "#205642", fontSize: 22, fontWeight: "700" },
  timeValue: { textAlign: "center", fontSize: 20, fontWeight: "700", color: "#1d392c", fontVariant: ["tabular-nums"] },
  track: { height: 48, justifyContent: "center", marginHorizontal: 15 },
  rail: { height: 6, backgroundColor: "#d7e2d5", borderRadius: 3 },
  fill: { position: "absolute", height: 6, backgroundColor: "#205642" },
  handle: { position: "absolute", width: 28, height: 28, top: -11, marginLeft: -14, borderRadius: 14,
    backgroundColor: "white", borderWidth: 3, borderColor: "#205642" },
  ticks: { flexDirection: "row", justifyContent: "space-between", marginTop: -12 },
  repeatSection: { gap: 8 },
  dayGrid: { flexDirection: "row", gap: 6 },
  dayBtn: {
    flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#c5d6c9",
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
  },
  daySelected: { backgroundColor: "#205742", borderColor: "#205742" },
  dayText: { color: "#1d392c", fontSize: 13, fontWeight: "700" },
  savedList: { gap: 6, marginTop: 4 },
  savedRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#d2ded3",
  },
  preview: { color: "#205642", fontSize: 14, fontWeight: "600" },
});
