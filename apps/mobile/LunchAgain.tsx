import { Text, View } from "react-native";
import { friendlyDate } from "@lunchlink/core";
import { reunionChoices, toggleReunion, type LunchAgainProps } from "../../packages/lunch-core/src/reunion";
import { Action, s } from "./ui";

export function LunchAgain({ state, onChange }: LunchAgainProps) {
  const choices = reunionChoices(state);
  return (
    <View style={s.item}>
      <Text accessibilityRole="header" style={s.h2}>Lunch again?</Text>
      {choices.length ? (
        <>
          <Text style={s.note}>Pick anyone you’d like to meet again. Your choice stays private unless you both pick each other.</Text>
          {choices.map(({ member, date, selected, matched }) => (
            <View key={member.id} style={s.row}>
              <View style={s.flex}>
                <Text style={s.text}>{member.name}</Text>
                <Text accessibilityLiveRegion="polite" style={matched ? s.kicker : s.note}>
                  {matched ? "Mutual match" : friendlyDate(date)}
                </Text>
              </View>
              <Action kind="outline" label={selected ? "✓ Selected" : "Meet again"} selected={selected}
                press={() => onChange(toggleReunion(state, member.id))} />
            </View>
          ))}
          <Text style={s.note}>Demo replies are simulated. Your picks stay on this device.</Text>
        </>
      ) : <Text style={s.note}>Choose who to meet again after your first lunch ends.</Text>}
    </View>
  );
}
