import { StyleSheet, Text, View } from "react-native";
import type { Demo } from "@lunchlink/core";
import { recap } from "../../packages/lunch-core/src/recap";
import { s } from "./ui";

export function Recap({ state }: { state: Demo }) {
  const { streak } = recap(state);
  return (
    <View style={s.item}>
      <View style={s.row}>
        <Text accessibilityRole="header" style={s.h2}>Lunch streak</Text>
        <Text style={s.actionText}>{streak.current} {streak.current === 1 ? "week" : "weeks"}</Text>
      </View>
      <View style={r.weeks}>
        {streak.weeks.map((active, i) => <View key={i} style={[r.week, active && r.active]}/>)}
      </View>
      <View style={s.row}>
        <Text style={s.note}>Last 6 weeks</Text><Text style={s.note}>Best · {streak.best}</Text>
      </View>
      <Text style={s.note}>{streak.message}</Text>
    </View>
  );
}

const r = StyleSheet.create({
  weeks: { flexDirection: "row", gap: 6, marginTop: 6 },
  week: { flex: 1, height: 7, borderRadius: 6, backgroundColor: "#e4ede5" },
  active: { backgroundColor: "#245c4b" },
});
