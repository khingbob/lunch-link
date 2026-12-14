import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { DEMO_USER, type Lobby } from "@lunchlink/core";

export function Action({ label, press, kind = "plain", selected }: {
  label: string; press: () => void; kind?: "primary" | "outline" | "plain" | "danger"; selected?: boolean;
}) {
  const active = kind === "primary" || selected;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={press}
      style={({ pressed }) => [s.action, kind === "outline" && s.outline, active && s.active, pressed && s.pressed]}>
      <Text style={[s.actionText, active && s.white, kind === "danger" && s.danger]}>{label}</Text>
    </Pressable>
  );
}

export function attempt(run: () => void) {
  try { run(); }
  catch (error) { Alert.alert("Please check your lunch", error instanceof Error ? error.message : "Try again."); }
}

const avatars: Record<number, number> = {
  11: require("../../public/avatar-11.jpg"), 12: require("../../public/avatar-12.jpg"),
  13: require("../../public/avatar-13.jpg"), 14: require("../../public/avatar-14.jpg"),
  44: require("../../public/avatar-44.jpg"), 47: require("../../public/avatar-47.jpg"),
  49: require("../../public/avatar-49.jpg"),
};

export function People({ lunch }: { lunch: Lobby }) {
  return (
    <View style={s.inline}>
      <View style={s.faces}>
        {lunch.members.slice(0, 4).map(m => avatars[m.avatar]
          ? <Image key={m.id} style={s.face} source={avatars[m.avatar]}/>
          : <Text key={m.id} style={[s.face, s.initial]}>{m.name[0]}</Text>)}
      </View>
      <Text style={[s.note, s.flex]}>
        {lunch.members.map(m => m.id === DEMO_USER.id ? "You" : m.name).join(", ")} · {lunch.members.length}/{lunch.capacity}
      </Text>
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fbfcf9" },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20,
    minHeight: 54, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#dce6db" },
  brand: { fontSize: 24, fontWeight: "900", letterSpacing: -1, color: "#245c4b" },
  body: { padding: 20, gap: 16, paddingBottom: 38 },
  title: { color: "#1d3c30", fontSize: 30, lineHeight: 36, fontWeight: "800", letterSpacing: -0.8 },
  h2: { color: "#224937", fontSize: 19, lineHeight: 25, fontWeight: "700" },
  kicker: { color: "#40694c", fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 },
  text: { color: "#30483c", fontSize: 16, lineHeight: 23 },
  note: { color: "#53685a", fontSize: 14, lineHeight: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
  inline: { flexDirection: "row", alignItems: "center", gap: 10 },
  stack: { gap: 6 },
  tabs: { flexDirection: "row", alignItems: "stretch", backgroundColor: "#fff", borderTopWidth: 1, borderColor: "#dbe6dd" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 56, borderTopWidth: 3, borderColor: "transparent" },
  current: { borderColor: "#215b46", backgroundColor: "#eef5ed" },
  tabLabel: { fontWeight: "700", fontSize: 13, textAlign: "center", color: "#2b5848" },
  hero: { width: "100%", aspectRatio: 2, borderRadius: 18, backgroundColor: "#eee" },
  card: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#dce6db", borderRadius: 16, padding: 16, gap: 8 },
  cardTitle: { color: "#1d3c30", fontSize: 20, lineHeight: 26, fontWeight: "800" },
  link: { color: "#205642", fontSize: 14, fontWeight: "700" },
  welcome: { color: "#a8642a", fontSize: 13, fontWeight: "700" },
  action: { justifyContent: "center", alignItems: "center", minHeight: 44, paddingHorizontal: 7, paddingVertical: 8, borderRadius: 12 },
  actionText: { color: "#205642", fontSize: 15, fontWeight: "700", textAlign: "center" },
  outline: { borderWidth: 1, borderColor: "#c5d6c9", paddingHorizontal: 12 },
  active: { backgroundColor: "#205742", borderColor: "#205742", paddingHorizontal: 12 },
  white: { color: "#fff" },
  danger: { color: "#a43e2d" },
  pressed: { opacity: 0.6 },
  input: { borderWidth: 1, borderColor: "#cbd8cf", borderRadius: 12, minHeight: 48, paddingHorizontal: 14,
    fontSize: 16, color: "#1c362b", backgroundColor: "#fff" },
  item: { borderTopWidth: 1, borderColor: "#dce6db", paddingTop: 16, paddingBottom: 4, gap: 5 },
  faces: { flexDirection: "row", paddingLeft: 8 },
  face: { marginLeft: -8, width: 35, height: 35, borderRadius: 18, borderWidth: 2, borderColor: "#fff" },
  initial: { backgroundColor: "#d7e8da", lineHeight: 30, textAlign: "center", color: "#1d3c30" },
  sign: { flexGrow: 1, padding: 24, justifyContent: "center", alignItems: "center", gap: 20 },
  glyph: { fontSize: 112, textAlign: "center" },
  signText: { fontSize: 39, fontWeight: "900", textAlign: "center" },
});
