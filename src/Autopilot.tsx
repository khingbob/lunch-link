import { useEffect, useState } from "react";
import {
  acceptPilot, changePilot, pilotPlan, weeklyTargets, type AutopilotProps,
} from "../packages/lunch-core/src/autopilot";
import "./autopilot.css";

export { pilotSummary } from "../packages/lunch-core/src/autopilot";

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
    <div className="ll-autopilot">
      <p>Get weekly lunch suggestions that fit your breaks. You only join when you accept.</p>
      <div className="pilot-row" role="group" aria-label="Lunches per week">
        <strong>Lunches per week</strong>
        {weeklyTargets.map(n => (
          <button type="button" className={weekly === n ? "button primary" : "button secondary"}
            key={n} aria-pressed={weekly === n} onClick={() => onChange(changePilot(state, { weekly: n }))}>{n}</button>
        ))}
      </div>
      {!enabled ? (
        <button type="button" className="button primary"
          onClick={() => onChange(changePilot(state, { enabled: true }))}>Turn on Autopilot</button>
      ) : (
        <>
          <div className="pilot-list" aria-live="polite">
            <strong>{plan.heading}</strong>
            {plan.booked > 0 && <p>{plan.booked} already booked</p>}
            {plan.status && <p>{plan.status}</p>}
            {plan.picks.map(({ lunch, when, details, reason, canTry }) => (
              <section key={lunch.id} aria-label={when}>
                <h3>{when}</h3>
                <p>{details}</p>
                {reason && <p>{reason}</p>}
                <div className="pilot-row">
                  <button type="button" className="button primary" onClick={() => {
                    if (!acceptPilot(state, lunch, onAccept)) refresh(n => n + 1);
                  }}>Accept</button>
                  {canTry && <button type="button" className="button secondary"
                    onClick={() => onChange(changePilot(state, { skip: lunch.id }))}>Try another</button>}
                  <button type="button" onClick={() => onChange(changePilot(state, { decline: lunch.date }))}>Decline</button>
                </div>
              </section>
            ))}
            {plan.showHost && <button type="button" className="button primary" onClick={onHost}>Host a lunch</button>}
            {!snoozed && plan.canReset && <button type="button" className="button secondary"
              onClick={() => onChange(changePilot(state, { reset: true }))}>Restore skipped suggestions</button>}
          </div>
          <div className="pilot-row">
            <button type="button" className="button secondary"
              onClick={() => onChange(changePilot(state, { snoozed: !snoozed }))}>
              {plan.snoozeLabel}
            </button>
            <button type="button" onClick={() => onChange(changePilot(state, { enabled: false }))}>Turn off Autopilot</button>
          </div>
        </>
      )}
    </div>
  );
}
