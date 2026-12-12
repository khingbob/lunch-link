import { useState } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { TABLE_NUMBERS, tablePlace } from "@lunchlink/core";

function cell(index: number): ViewStyle {
  return {
    position: "absolute",
    left: `${(index % 6) * 100 / 6}%`,
    top: `${Math.floor(index / 6) * 25}%`,
    width: `${100 / 6}%`,
    height: "25%",
    padding: 3,
  };
}

export function TableMap({ tableNumber }: { tableNumber: number }) {
  const [expanded, setExpanded] = useState(false);
  const { zone: section, directions } = tablePlace(tableNumber);
  const zone = section.name;
  return (
    <View style={styles.locator}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Table ${tableNumber}, ${zone}, first floor. ${expanded ? "Hide map" : "Show map"}`}
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
        onPress={() => setExpanded(!expanded)}
      >
        <Text style={styles.label}>Table {tableNumber} · {zone}</Text>
        <Text style={styles.link}>{expanded ? "Hide map" : "Show map"}</Text>
      </Pressable>
      {expanded && (
        <View style={styles.panel}>
          <Text style={styles.heading}>Mensa Garching · 1. OG</Text>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`First-floor dining hall. Table ${tableNumber}, ${zone}.`}
          >
            <Text style={styles.counter}>{zone} · {section.cue} dividers · facing food counters</Text>
            <View style={[styles.floor, { borderLeftColor: section.color, borderRightColor: section.color }]}>
              {TABLE_NUMBERS.slice(section.first - 1, section.last).map((number, index) => {
                const selected = tableNumber === number;
                return (
                  <View key={number} style={cell(index)}>
                    <View style={[styles.table, selected && styles.selected]}>
                      <Text maxFontSizeMultiplier={1.15} style={[styles.number, selected && styles.selectedNumber]}>
                        {number}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
          <Text style={styles.directions}>{directions}</Text>
          <Text style={styles.note}>Demo table numbers. Seating is unreserved.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  locator: { backgroundColor: "#edf3e9", borderRadius: 12, marginVertical: 4 },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  pressed: { opacity: 0.65 },
  label: { color: "#194532", fontSize: 14, fontWeight: "700" },
  link: { color: "#24533d", fontWeight: "600", fontSize: 13, textDecorationLine: "underline" },
  panel: { paddingHorizontal: 8, paddingBottom: 12, gap: 9 },
  heading: { color: "#233b30", fontSize: 14, fontWeight: "700", textAlign: "center" },
  counter: {
    backgroundColor: "#395e50",
    color: "#fff",
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600",
    paddingVertical: 7,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  floor: {
    width: "100%",
    aspectRatio: 1.4,
    backgroundColor: "#fafbf7",
    borderColor: "#aac1ad",
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRightWidth: 4,
  },
  table: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 6,
    borderColor: "#aac1ad",
    borderWidth: 1,
  },
  number: { color: "#526358", fontSize: 13, fontWeight: "600" },
  selected: { backgroundColor: "#164732", borderColor: "#b1d972", borderWidth: 3, borderRadius: 14 },
  selectedNumber: { color: "#fff", fontSize: 16, fontWeight: "800" },
  directions: { color: "#233b30", fontSize: 14, lineHeight: 20 },
  note: { color: "#526358", fontSize: 12, lineHeight: 17, textAlign: "center" },
});
