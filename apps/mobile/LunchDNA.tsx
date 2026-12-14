import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { dnaRows, lunchDNA, type LunchDNAProps } from "../../packages/lunch-core/src/dna";
import { s } from "./ui";

export function LunchDNA({ state, lunch }: LunchDNAProps) {
  const [expanded, setExpanded] = useState<string>();
  const [revealed, setRevealed] = useState<string>();
  const dna = lunchDNA(state, lunch);
  if (!dna) return null;
  const { icebreaker } = dna;
  const shown = !icebreaker || icebreaker.round === revealed;
  const open = expanded === lunch.id;

  return (
    <View style={s.stack}>
      {icebreaker && (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} style={s.action}
          onPress={() => {
            setRevealed(shown ? undefined : icebreaker.round);
            setExpanded(undefined);
          }}>
          <Text style={s.actionText}>{shown ? "Hide icebreaker ▴" : "✦  Reveal icebreaker ▾"}</Text>
        </Pressable>
      )}
      {shown && <>
        {icebreaker && (
          <View accessibilityLiveRegion="polite" style={[s.stack, { padding: 14, borderRadius: 12, backgroundColor: "#fcf4df" }]}>
            <Text style={[s.note, { color: "#724815", fontWeight: "700" }]}>{icebreaker.headline}</Text>
            <Text style={s.h2}>{icebreaker.question}</Text>
            {!!icebreaker.note && <Text style={s.note}>{icebreaker.note}</Text>}
          </View>
        )}
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} style={s.action}
          onPress={() => setExpanded(open ? undefined : lunch.id)}>
          <Text style={s.actionText}>Lunch DNA {open ? "▴" : "▾"}</Text>
        </Pressable>
        {open && dnaRows(dna, lunch).map(({ label, value }) => (
          <Text key={label} style={s.note}>{label} · <Text style={{ fontWeight: "700" }}>{value}</Text></Text>
        ))}
      </>}
    </View>
  );
}
