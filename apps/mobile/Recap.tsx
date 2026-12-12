import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Demo } from "@lunchlink/core";
import { recap } from "../../packages/lunch-core/src/recap";
import { s } from "./ui";

export function Recap({ state }: { state: Demo }) {
  const { streak, wrapped } = recap(state);
  const [page, setPage] = useState<number | null>(null);
  const slide = page === null ? null : wrapped.slides[page];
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
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: page !== null }}
        style={[s.action, r.toggle]} onPress={() => setPage(page === null ? 0 : null)}>
        <Text style={s.actionText}>✦  Lunch Wrapped</Text>
        <Text style={s.actionText}>{page === null ? "+" : "−"}</Text>
      </Pressable>
      {page !== null && (slide ? (
        <View style={[r.story, { backgroundColor: slide.backgroundColor }]}>
          <View style={r.progress}>
            {wrapped.slides.map((_, i) => <View key={i}
              style={[s.flex, { backgroundColor: slide.color, opacity: i <= page ? 1 : 0.25 }]}/>)}
          </View>
          <View accessible accessibilityLiveRegion="polite">
            <Text style={[s.kicker, { color: slide.color }]}>{wrapped.semester} · {page + 1}/{wrapped.slides.length}</Text>
            <Text style={[r.value, { color: slide.color }]}>{slide.value}</Text>
            <Text style={[s.h2, { color: slide.color }]}>{slide.title}</Text>
            <Text style={[s.note, { color: slide.color, marginTop: 8 }]}>{slide.detail}</Text>
          </View>
          <View style={s.row}>
            {page > 0 && <Pressable accessibilityRole="button" style={[s.action, r.nav, { borderColor: slide.color }]}
              onPress={() => setPage(page - 1)}>
              <Text style={[s.actionText, { color: slide.color }]}>Back</Text>
            </Pressable>}
            <Pressable accessibilityRole="button" style={[s.action, r.nav, { borderColor: slide.color, marginLeft: "auto" }]}
              onPress={() => setPage(page + 1 === wrapped.slides.length ? null : page + 1)}>
              <Text style={[s.actionText, { color: slide.color }]}>{page + 1 === wrapped.slides.length ? "Done" : "Next"}</Text>
            </Pressable>
          </View>
        </View>
      ) : <Text style={s.note}>{wrapped.semester} · Your story starts after your first shared lunch this semester.</Text>)}
    </View>
  );
}

const r = StyleSheet.create({
  toggle: { marginTop: 8, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, backgroundColor: "#eaf1e9" },
  story: { borderRadius: 18, padding: 18, gap: 16 },
  progress: { flexDirection: "row", height: 3, gap: 6 },
  value: { fontSize: 38, fontWeight: "800", letterSpacing: -1, marginTop: 24 },
  nav: { paddingHorizontal: 16, borderRadius: 24, borderWidth: 1 },
  weeks: { flexDirection: "row", gap: 6, marginTop: 6 },
  week: { flex: 1, height: 7, borderRadius: 6, backgroundColor: "#e4ede5" },
  active: { backgroundColor: "#245c4b" },
});
