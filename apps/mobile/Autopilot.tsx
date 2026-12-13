import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import {
  acceptPilot, changePilot, pilotPlan, weeklyTargets, type AutopilotProps,
} from "../../packages/lunch-core/src/autopilot";
import { Action, s } from "./ui";

export { pilotSummary } from "../../packages/lunch-core/src/autopilot";

export function Autopilot({ state, onChange, onAccept, onHost }: AutopilotProps) {
  const [, refresh] = useState(0);
  const plan = pilotPlan(state);
  const { enabled, weekly, snoozed } = plan.settings;
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => refresh(n => n + 1), 30000);
    return () => clearInterval(timer);
  }, [enabled]);

  return (
    <ScrollView contentContainerStyle={s.body}>
      <Text style={s.title}>LunchLink Autopilot</Text>
      <Text style={s.text}>Get weekly lunch suggestions that fit your breaks. You only join when you accept.</Text>
      <View style={s.row}>
        <Text style={s.text}>Lunches per week</Text>
        <View style={s.inline}>
          {weeklyTargets.map(n => (
            <View key={n} style={{ minWidth: 44 }}>
              <Action kind="outline" selected={weekly === n} label={String(n)}
                press={() => onChange(changePilot(state, { weekly: n }))}/>
            </View>
          ))}
        </View>
      </View>
      {!enabled ? (
        <Action kind="primary" label="Turn on Autopilot" press={() => onChange(changePilot(state, { enabled: true }))}/>
      ) : (
        <>
          <View style={{ gap: 12 }} accessibilityLiveRegion="polite">
            <Text style={s.h2}>{plan.heading}</Text>
            {plan.booked > 0 && <Text style={s.note}>{plan.booked} already booked</Text>}
            {plan.status && <Text style={s.text}>{plan.status}</Text>}
            {plan.picks.map(({ lunch, when, details, reason, canTry }) => (
              <View key={lunch.id} style={[s.stack, { padding: 12, borderRadius: 12, backgroundColor: "#eaf1e9" }]}>
                <Text style={s.h2}>{when}</Text>
                <Text style={s.text}>{details}</Text>
                {reason && <Text style={s.note}>{reason}</Text>}
                <View style={s.row}>
                  <Action kind="primary" label="Accept" press={() => {
                    if (!acceptPilot(state, lunch, onAccept)) refresh(n => n + 1);
                  }}/>
                  {canTry && <Action kind="outline" label="Try another"
                    press={() => onChange(changePilot(state, { skip: lunch.id }))}/>}
                  <Action label="Decline" press={() => onChange(changePilot(state, { decline: lunch.date }))}/>
                </View>
              </View>
            ))}
            {plan.showHost && <Action kind="primary" label="Host a lunch" press={onHost}/>}
            {!snoozed && plan.canReset && <Action kind="outline" label="Restore skipped suggestions"
              press={() => onChange(changePilot(state, { reset: true }))}/>}
          </View>
          <View style={s.row}>
            <Action kind="outline" label={plan.snoozeLabel}
              press={() => onChange(changePilot(state, { snoozed: !snoozed }))}/>
            <Action label="Turn off Autopilot" press={() => onChange(changePilot(state, { enabled: false }))}/>
          </View>
        </>
      )}
    </ScrollView>
  );
}
