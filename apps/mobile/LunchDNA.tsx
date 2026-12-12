import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { dnaRows, lunchDNA, type LunchDNAProps } from "../../packages/lunch-core/src/dna";
import { Action, s } from "./ui";

export function LunchDNA({ state, lunch }: LunchDNAProps) {
  const [expanded, setExpanded] = useState<string>();
  const [revealed, setRevealed] = useState<string>();
  const dna = lunchDNA(state, lunch);
  if (!dna) return null;
  const { secret } = dna;
  const open = expanded === lunch.id;
  const shown = revealed === secret?.round;

  return (
    <View style={s.stack}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} style={s.action}
        onPress={() => {
          setExpanded(open ? undefined : lunch.id);
          setRevealed(undefined);
        }}>
        <Text style={s.actionText}>Lunch DNA {open ? "▴" : "▾"}</Text>
      </Pressable>
      {open && <>
        {dnaRows(dna, lunch).map(({ label, value }) => (
          <Text key={label} style={s.note}>{label} · <Text style={{ fontWeight: "700" }}>{value}</Text></Text>
        ))}
        {secret && (
          <View style={[s.stack, { padding: 12, borderRadius: 12, backgroundColor: "#eaf1e9" }]}>
            <Text style={s.kicker}>Secret commonality</Text>
            <Text style={s.note}>Includes fictional profiles</Text>
            <Text style={s.text}>What hobby do {secret.names.length} of you share? {secret.clue}</Text>
            {shown && <Text accessibilityLiveRegion="polite" style={s.actionText}>
              {secret.interest} · {secret.names.join(", ")}
            </Text>}
            <Action label={shown ? "Hide answer" : "Reveal answer"} kind="outline"
              press={() => setRevealed(shown ? undefined : secret.round)} />
          </View>
        )}
      </>}
    </View>
  );
}
