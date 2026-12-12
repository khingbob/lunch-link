import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { tablePlace } from "@lunchlink/core";

export function TableMap({ tableNumber }: { tableNumber: number }) {
  const [expanded, setExpanded] = useState(false);
  const { zone, row, directions } = tablePlace(tableNumber);
  return (
    <View style={s.wrap}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)} style={s.toggle}>
        <Text style={s.label}>Table {tableNumber} · {zone.name}</Text>
        <Text style={s.action}>{expanded ? "Hide map" : "Show map"}</Text>
      </Pressable>
      {expanded && (
        <View style={s.panel}>
          <Text style={s.center}>↑   Food counters</Text>
          <View accessible accessibilityRole="image" accessibilityLabel={directions}>
            {[1, 2, 3, 4].map(r => (
              <View key={r} style={s.row}>
                <Text style={[s.caption, r === row && s.label]}>Row {r}</Text>
                {[0, 1, 2, 3, 4, 5].map(i => {
                  const n = zone.first + (r - 1) * 6 + i;
                  return (
                    <View key={n} style={[s.table, i === 3 && s.aisle, n === tableNumber && s.chosen]}>
                      <Text maxFontSizeMultiplier={1.2}
                        style={n === tableNumber ? s.white : s.number}>{r === row ? n : ""}</Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
          <Text style={s.note}>{directions}</Text>
          <Text style={s.caption}>Demo layout · Seats aren’t reserved</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: "#edf3e9", borderRadius: 12, paddingHorizontal: 12 },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", minHeight: 48 },
  label: { color: "#194532", fontSize: 14, fontWeight: "700" },
  action: { color: "#24533d", fontWeight: "600", fontSize: 13 },
  panel: { paddingBottom: 14, gap: 10 },
  center: { color: "#526358", fontSize: 13, textAlign: "center" },
  row: { flexDirection: "row", gap: 4, alignItems: "center", marginVertical: 3 },
  table: { flex: 1, height: 30, justifyContent: "center", alignItems: "center", backgroundColor: "#ffffffaa", borderRadius: 6 },
  aisle: { marginLeft: 8 },
  chosen: { backgroundColor: "#194b3d" },
  white: { color: "white", fontWeight: "800" },
  number: { color: "#456254", fontSize: 13 },
  note: { color: "#233b30", fontSize: 14, lineHeight: 20 },
  caption: { color: "#526358", fontSize: 12, minWidth: 42 },
});
