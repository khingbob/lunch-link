import { campusNow } from "../packages/lunch-core/src/clock";
import { useEffect, useRef, useState } from "react";
import { Bell, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { MENSAS } from "./model";
import { calendarFile } from "./calendar";
import {
  alarmMinutes, bufferOptions, defaultWalk, reminderLog, reminderPlans, reminderPreview,
  reminderSettings, walkOptions, watchReminders,
  type ReminderProps, type ReminderSettings, type WatchProps,
} from "../packages/lunch-core/src/reminders";
import "./reminders.css";

const logKey = "lunchlink-reminders-sent";
const claim = reminderLog(() => localStorage.getItem(logKey), data => localStorage.setItem(logKey, data));

export function ReminderWatch({ state, onOpen }: WatchProps) {
  const latest = useRef({ state, onOpen });
  useEffect(() => { latest.current = { state, onOpen }; }, [state, onOpen]);
  useEffect(() => {
    const watch = watchReminders(state, plan => {
      const browser = reminderSettings(state).browser && typeof Notification !== "undefined" &&
        Notification.permission === "granted";
      if ((document.hidden && !browser) || !claim(plan)) return;
      const title = "Time to leave for lunch";
      const open = () => {
        const current = latest.current;
        const updated = reminderPlans(current.state).find(p => p.key === plan.key);
        if (updated) current.onOpen(updated.lunch);
      };
      toast(title, { description: plan.message, duration: Math.min(60_000, plan.start - campusNow()),
        action: { label: "View lunch", onClick: open } });
      if (browser) {
        try {
          const notice = new Notification(title, { body: plan.message, tag: plan.key });
          notice.onclick = () => { window.focus(); notice.close(); open(); };
        } catch { /* Some mobile browsers only support service worker notifications. */ }
      }
    });
    document.addEventListener("visibilitychange", watch.check);
    return () => {
      watch.stop();
      document.removeEventListener("visibilitychange", watch.check);
    };
  }, [state]);
  return null;
}

function Minutes({ label, value, options, onChange }: {
  label: string; value: number; options: number[]; onChange: (minutes: number) => void;
}) {
  return <label>{label}
    <select value={value} onChange={event => onChange(Number(event.target.value))}>
      {options.map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
    </select>
  </label>;
}

export function Reminders(props: ReminderProps) {
  const latest = useRef<ReminderProps | null>(props);
  const [notice, setNotice] = useState("");
  const [, refresh] = useState(0);
  const { state } = props;
  const settings = reminderSettings(state);
  const plans = reminderPlans(state);
  useEffect(() => {
    latest.current = props;
    return () => { latest.current = null; };
  }, [props]);
  useEffect(() => {
    if (!settings.enabled) return;
    const timer = setInterval(() => refresh(value => value + 1), 15_000);
    return () => clearInterval(timer);
  }, [settings.enabled]);

  function update(patch: Partial<ReminderSettings>) {
    const current = latest.current;
    if (!current) return;
    const next = { ...current.state, reminders: { ...reminderSettings(current.state), ...patch } };
    current.onChange(next);
  }
  async function toggleBrowser() {
    setNotice("");
    if (settings.browser && Notification.permission === "granted") return update({ browser: false });
    try {
      if (await Notification.requestPermission() === "granted") {
        if (latest.current && reminderSettings(latest.current.state).enabled) update({ browser: true });
        return;
      }
    } catch { /* Keep in-app reminders active if the browser blocks permission. */ }
    setNotice("Browser alerts are off. Allow notifications in your site settings to use them.");
  }
  function download() {
    const text = calendarFile(plans.map(plan => plan.lunch), alarmMinutes(state));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    link.download = "lunch-reminders.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <section className="smart-reminders">
    <label className="reminder-heading">
      <Bell size={16}/> Smart reminders
      <input type="checkbox" role="switch" checked={settings.enabled}
        onChange={event => update({ enabled: event.target.checked })}/>
    </label>
    {settings.enabled ? <>
      <p className="reminder-preview" aria-live="polite">{reminderPreview(plans[0])}</p>
      <details>
        <summary>Walking times and buffer</summary>
        {MENSAS.map(({ name, shortName }) => <Minutes key={name} label={shortName}
          value={settings.walk[name] ?? defaultWalk} options={walkOptions}
          onChange={minutes => update({ walk: { ...settings.walk, [name]: minutes } })}/>)}
        <Minutes label="Extra buffer" value={settings.buffer} options={bufferOptions}
          onChange={buffer => update({ buffer })}/>
      </details>
      {typeof Notification !== "undefined" && window.isSecureContext && <label>Browser alerts
        <input type="checkbox" checked={settings.browser && Notification.permission === "granted"}
          onChange={toggleBrowser}/>
      </label>}
      {notice && <p role="status">{notice}</p>}
      <p>Keep this tab open for alerts. Times are local to Munich.</p>
      {plans.length > 0 && <>
        <button type="button" className="button secondary" onClick={download}>
          <CalendarPlus size={16}/> Export calendar alarms (.ics)
        </button>
        <p>Import the file for alerts while away. Calendar copies won’t update if plans change.</p>
      </>}
    </> : <p>Get a heads-up when it’s time to walk to your Mensa.</p>}
  </section>;
}
