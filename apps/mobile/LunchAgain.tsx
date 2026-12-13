import { Text, View } from "react-native";
import { friendlyDate } from "@lunchlink/core";
import { reunionRows, type LunchAgainProps } from "../../packages/lunch-core/src/reunion";
import { Action, s } from "./ui";

export function LunchAgain(props: LunchAgainProps) {
  const choices = reunionRows(props);
  return (
    <View style={s.item}>
      <Text accessibilityRole="header" style={s.h2}>Lunch again?</Text>
      {choices.length ? (
        <>
          <Text style={s.note}>Pick anyone you’d like to meet again. Your choice stays private unless you both pick each other.</Text>
          {choices.map(({ member, date, selected, matched, toggle }) => (
            <View key={member.id} style={s.row}>
              <View style={s.flex}>
                <Text style={s.text}>{member.name}</Text>
                <Text accessibilityLiveRegion="polite" style={matched ? s.kicker : s.note}>
                  {matched ? "Mutual match" : friendlyDate(date)}
                </Text>
              </View>
              <Action kind="outline" label={selected ? "✓ Selected" : "Meet again"} selected={selected}
                press={toggle} />
            </View>
          ))}
          <Text style={s.note}>Shared guests choose for themselves. Fictional students have simulated replies.</Text>
        </>
      ) : <Text style={s.note}>Choose who to meet again after your first lunch ends.</Text>}
    </View>
  );
}
