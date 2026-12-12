import { useState } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { tableZone } from "@lunchlink/core";

// Each pair gives a table's column and row, starting with table 1.
const positions = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
  [0, 1], [0, 2], [4, 1], [5, 1], [4, 2], [5, 2],
  [1, 3], [2, 3], [3, 3], [4, 3],
] as const;

function cell(column: number, row: number, width = 1, height = 1): ViewStyle {
  return {
    position: "absolute",
    left: `${column * 100 / 6}%`,
    top: `${row * 25}%`,
    width: `${width * 100 / 6}%`,
    height: `${height * 25}%`,
    padding: 3,
  };
}

function Stairs() {
  return (
    <View style={styles.stairs}>
      <Text maxFontSizeMultiplier={1.1} style={styles.stairLabel}>Stairs</Text>
    </View>
  );
}

function directions(tableNumber: number) {
  if (tableNumber <= 6) return "Follow the row along the serving counter.";
  if (tableNumber <= 8) return "Face the serving counter and go left around the courtyard.";
  if (tableNumber <= 12) return "Face the serving counter and look right of the main stairs.";
  return "Look between the side stairs, across the hall from the serving counter.";
}

export function TableMap({ tableNumber }: { tableNumber: number }) {
  const [expanded, setExpanded] = useState(false);
  const zone = tableZone(tableNumber);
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
            <Text style={styles.counter}>Serving counter</Text>
            <View style={styles.floor}>
              <View style={cell(1, 1, 2, 2)}>
                <View style={styles.courtyard}>
                  <Text maxFontSizeMultiplier={1.1} style={styles.landmark}>Courtyard</Text>
                </View>
              </View>
              <View style={cell(3, 1, 1, 2)}><Stairs /></View>
              <View style={cell(0, 3)}><Stairs /></View>
              <View style={cell(5, 3)}><Stairs /></View>
              {positions.map(([column, row], index) => {
                const number = index + 1;
                const selected = tableNumber === number;
                return (
                  <View key={number} style={cell(column, row)}>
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
          <Text style={styles.directions}>{directions(tableNumber)}</Text>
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
  courtyard: { flex: 1, backgroundColor: "#dbedcd", alignItems: "center", justifyContent: "center", borderRadius: 6 },
  landmark: { color: "#305c3c", fontSize: 11, fontWeight: "600" },
  stairs: { flex: 1, backgroundColor: "#e5e9e3", justifyContent: "center", alignItems: "center", borderRadius: 4 },
  stairLabel: { color: "#47574c", fontSize: 10, fontWeight: "600" },
  directions: { color: "#233b30", fontSize: 14, lineHeight: 20 },
  note: { color: "#526358", fontSize: 12, lineHeight: 17, textAlign: "center" },
});
