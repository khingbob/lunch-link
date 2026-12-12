import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  BREAK_MARKS, applyHours, friendlyDate, groupHours, matchesOn, stepBreakBound,
  weekdays, type Match, type TimeWindow, type WeeklyHours,
} from "@lunchlink/core";
import { Action, s } from "./ui";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WORKWEEK = weekdays.slice(0, 5);
const PRESETS: (TimeWindow | null)[] = [
  null,
  { start: "11:30", end: "12:30" },
  { start: "12:00", end: "13:00" },
  { start: "12:30", end: "13:30" },
];
const FULL_WINDOW = { start: BREAK_MARKS[0], end: BREAK_MARKS[BREAK_MARKS.length - 1] };

function windowLabel(value: TimeWindow | null) {
  return value ? `${value.start}–${value.end}` : "Any time";
}

function dayListLabel(days: number[]) {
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
  weeklyHours,
  matches,
  onApplyDay,
  onSaveWeekly,
  onClose,
}: {
  day: string;
  current: TimeWindow | null;
  weeklyHours: WeeklyHours;
  matches: Match[];
  onApplyDay: (window: TimeWindow | null) => void;
  onSaveWeekly: (next: WeeklyHours, selectedDays: number[]) => void;
  onClose: () => void;
}) {
  const weekday = new Date(day + "T12:00:00").getDay();
  const groups = groupHours(weeklyHours);
  const initialGroup = groups.find(g => g.days.includes(weekday));
  const [repeat, setRepeat] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>(initialGroup?.days ?? [weekday]);
  const [draft, setDraft] = useState<TimeWindow | null>(() => normalizeWindow(current));
  const activeBounds = draft ?? FULL_WINDOW;
  const count = matchesOn(matches, day, draft).length;

  function step(bound: "start" | "end", delta: -1 | 1) {
    setDraft(normalizeWindow(stepBreakBound(activeBounds, bound, delta)));
  }

  return (
    <View style={styles.sheet}>
      <View style={s.row}>
        <Text style={s.h2}>When are you free?</Text>
        <Action label="Close" press={onClose} />
      </View>

      <View style={s.inline}>
        <Action label={`Only ${friendlyDate(day)}`} selected={!repeat} press={() => setRepeat(false)} />
        <Action label="Repeat on weekdays" selected={repeat} press={() => setRepeat(true)} />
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

      <View style={styles.adjustBox}>
        <View style={styles.adjustRow}>
          <Text style={styles.boundLabel}>Free from</Text>
          <View style={styles.stepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Earlier start"
              disabled={activeBounds.start === BREAK_MARKS[0]}
              onPress={() => step("start", -1)}
              style={({ pressed }) => [styles.stepBtn, pressed && s.pressed]}
            >
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.timeValue}>{activeBounds.start}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Later start"
              disabled={activeBounds.start === "13:15"}
              onPress={() => step("start", 1)}
              style={({ pressed }) => [styles.stepBtn, pressed && s.pressed]}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.adjustRow}>
          <Text style={styles.boundLabel}>Finish by</Text>
          <View style={styles.stepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Earlier finish"
              disabled={activeBounds.end === "11:45"}
              onPress={() => step("end", -1)}
              style={({ pressed }) => [styles.stepBtn, pressed && s.pressed]}
            >
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.timeValue}>{activeBounds.end}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Later finish"
              disabled={activeBounds.end === BREAK_MARKS[BREAK_MARKS.length - 1]}
              onPress={() => step("end", 1)}
              style={({ pressed }) => [styles.stepBtn, pressed && s.pressed]}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        </View>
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
                  style={[styles.dayBtn, active && s.active]}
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

      <Text style={styles.preview} accessibilityLiveRegion="polite">
        {count === 0
          ? "No matching lunches in this break."
          : `${count} ${count === 1 ? "lunch fits" : "lunches fit"} your preferences and schedule.`}
      </Text>

      <Action
        kind="primary"
        label={repeat ? (selectedDays.length ? `Save for ${dayListLabel(selectedDays)}` : "Choose at least one day") : "Show lunches"}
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
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: "#f3f6f1", borderRadius: 16, padding: 14, gap: 12,
    borderWidth: 1, borderColor: "#d5e0d4",
  },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  adjustBox: { backgroundColor: "#fff", borderRadius: 12, padding: 10, gap: 8, borderWidth: 1, borderColor: "#dce6db" },
  adjustRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  boundLabel: { color: "#1d392c", fontSize: 15, fontWeight: "600" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    minWidth: 44, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#c5d6c9",
    alignItems: "center", justifyContent: "center", backgroundColor: "#f8f9f7",
  },
  stepText: { color: "#205642", fontSize: 20, fontWeight: "700" },
  timeValue: { minWidth: 54, textAlign: "center", fontSize: 16, fontWeight: "700", color: "#1d392c" },
  repeatSection: { gap: 8 },
  dayGrid: { flexDirection: "row", gap: 6 },
  dayBtn: {
    flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#c5d6c9",
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
  },
  dayText: { color: "#1d392c", fontSize: 13, fontWeight: "700" },
  savedList: { gap: 6, marginTop: 4 },
  savedRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#d2ded3",
  },
  preview: { color: "#205642", fontSize: 14, fontWeight: "600" },
});
