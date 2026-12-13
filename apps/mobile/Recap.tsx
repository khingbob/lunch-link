import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Demo } from "@lunchlink/core";
import { friendshipGraph, recap } from "../../packages/lunch-core/src/recap";
import { Action, s } from "./ui";

export function Streak({ state }: { state: Demo }) {
  const { streak } = recap(state);
  return (
    <View style={s.stack}>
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

export function Recap({ state }: { state: Demo }) {
  const { wrapped, mates } = recap(state);
  const [graphOpen, setGraphOpen] = useState(false);
  const [page, setPage] = useState<number | null>(null);
  const slide = page === null ? null : wrapped.slides[page];
  return (
    <View style={s.item}>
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
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: graphOpen }}
        style={[s.action, r.toggle, r.graphToggle]} onPress={() => setGraphOpen(!graphOpen)}>
        <Text style={s.actionText}>Friendship graph</Text>
        <Text style={s.actionText}>{graphOpen ? "−" : "+"}</Text>
      </Pressable>
      {graphOpen && <Graph mates={mates} />}
    </View>
  );
}

function Graph({ mates }: Pick<ReturnType<typeof recap>, "mates">) {
  const [id, select] = useState<string | null>(null);
  const graph = friendshipGraph(mates, id);
  if (!graph) return <Text style={s.note}>Your lunch mates will appear here after your first shared lunch.</Text>;
  const { nodes, title, summary, previous, next, range } = graph;
  return (
    <View style={r.graph}>
      <Text style={s.note}>Choose a lunch mate. Stars mark friends.</Text>
      <View style={r.circle}>
        {nodes.map(({ member, x, y, active, angle, lunches }) => (
          <View key={member.id} style={[r.spoke, {
            left: 66 + x / 2, top: 103 + y / 2, height: Math.min(lunches + 1, 5),
            backgroundColor: active ? "#245c4b" : "#c7d9ca", transform: [{ rotate: angle + "rad" }],
          }]}/>
        ))}
        <View style={[r.node, r.self]}><Text maxFontSizeMultiplier={1.3} style={[s.actionText, s.white]}>You</Text></View>
        {nodes.map(({ member, x, y, active, label, initials, friend }) => (
          <Pressable key={member.id} accessibilityRole="button" accessibilityLabel={label}
            accessibilityState={{ selected: active }} onPress={() => select(member.id)}
            style={[r.node, { left: 80 + x, top: 80 + y }, active && r.selected]}>
            <Text maxFontSizeMultiplier={1.3} style={s.actionText}>{initials}</Text>
            {friend && <Text style={r.star}>★</Text>}
          </Pressable>
        ))}
      </View>
      <View accessible accessibilityLiveRegion="polite">
        <Text style={s.actionText}>{title}</Text>
        <Text style={s.note}>{summary}</Text>
      </View>
      {(previous || next) && <View style={s.row}>
        {previous && <Action label="Back" press={() => select(previous)}/>}
        <Text style={s.note}>{range}</Text>
        {next && <Action label="Next" press={() => select(next)}/>}
      </View>}
    </View>
  );
}

const r = StyleSheet.create({
  toggle: { marginTop: 8, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, backgroundColor: "#eaf1e9" },
  story: { borderRadius: 18, padding: 18, gap: 16 },
  progress: { flexDirection: "row", height: 3, gap: 6 },
  value: { fontSize: 38, fontWeight: "800", letterSpacing: -1, marginTop: 24 },
  nav: { paddingHorizontal: 16, borderRadius: 24, borderWidth: 1 },
  graphToggle: { marginTop: 0, backgroundColor: "transparent" },
  graph: { alignItems: "center", gap: 10 },
  circle: { width: 208, height: 208 },
  spoke: { position: "absolute", width: 76 },
  node: { position: "absolute", width: 48, height: 48, borderRadius: 24, backgroundColor: "#eaf1e9",
    alignItems: "center", justifyContent: "center" },
  self: { left: 80, top: 80, backgroundColor: "#245c4b" },
  selected: { backgroundColor: "#f8dc91", borderWidth: 2, borderColor: "#245c4b" },
  star: { position: "absolute", top: -5, right: -3, color: "#194b3d", fontSize: 17 },
  weeks: { flexDirection: "row", gap: 6, marginTop: 6 },
  week: { flex: 1, height: 7, borderRadius: 6, backgroundColor: "#e4ede5" },
  active: { backgroundColor: "#245c4b" },
});
