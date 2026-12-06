"use client";

import { Bell, BellOff, CircleCheck, Moon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { alertsState, turnOff, turnOn, type AlertsState } from "@/lib/push";
import { AddToHomeScreenTip } from "./AddToHomeScreenTip";

/**
 * "Turn on alerts" for this phone. Nothing is asked or subscribed until the user taps the button.
 * `why` says what this player gets alerts about.
 */
export function AlertsCard({ why, onDark = false }: { why: string; onDark?: boolean }) {
  const [state, setState] = useState<AlertsState>("loading");
  const [busy, setBusy] = useState(false);
  const [oops, setOops] = useState(false);

  useEffect(() => {
    let live = true;
    alertsState()
      .then((s) => live && setState(s))
      .catch(() => live && setState("off"));
    return () => {
      live = false;
    };
  }, []);

  async function run(action: () => Promise<AlertsState>) {
    setBusy(true);
    setOops(false);
    try {
      setState(await action());
    } catch {
      setOops(true);
    } finally {
      setBusy(false);
    }
  }

  if (state === "needs-install")
    return (
      <div className="flex flex-col gap-2">
        <AddToHomeScreenTip forceShow />
        <p className={`px-1 text-[14px] leading-snug font-bold ${onDark ? "text-mint" : "text-muted"}`}>
          Then open the game from your Home Screen and come back here to turn on alerts.
        </p>
      </div>
    );

  return (
    <section aria-labelledby="alerts-title" className="rounded-[20px] border-2 border-line bg-white p-4 text-ink">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            state === "on" ? "bg-mint text-green" : "bg-wanted-bg text-red"
          }`}
        >
          {state === "on" ? <CircleCheck size={24} strokeWidth={2.4} /> : state === "denied" ? <BellOff size={22} strokeWidth={2.4} /> : <Bell size={22} strokeWidth={2.4} />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="alerts-title" className="font-display text-[20px] leading-tight font-extrabold text-red-dark">
            {state === "on" ? "Alerts are on for this phone" : state === "denied" ? "Alerts are blocked" : "Get alerts on this phone"}
          </h2>
          <p className="mt-1 text-[14px] leading-snug">
            {state === "denied"
              ? "Open your phone Settings, find this app or your browser, and allow notifications. Then come back here."
              : state === "unsupported"
                ? "This browser can’t show alerts. Try Chrome on Android, or the game on your iPhone Home Screen."
                : why}
          </p>
        </div>
      </div>

      {(state === "off" || state === "loading") && (
        <Button
          fullWidth
          className="mt-4"
          icon={<Bell size={22} strokeWidth={2.6} aria-hidden />}
          disabled={busy || state === "loading"}
          onClick={() => run(turnOn)}
        >
          {busy ? "One moment..." : "Turn on alerts"}
        </Button>
      )}
      {state === "on" && (
        <Button fullWidth variant="outline" color="green" size="md" className="mt-4" disabled={busy} onClick={() => run(turnOff)}>
          {busy ? "One moment..." : "Turn off alerts"}
        </Button>
      )}
      {oops && (
        <p role="alert" className="mt-3 text-center text-[14px] font-bold text-red">
          Hmm, that didn’t work. Try again!
        </p>
      )}

      {state !== "unsupported" && state !== "denied" && (
        <p className="mt-3 flex items-center gap-2 text-[13px] font-bold text-muted">
          <Moon size={16} strokeWidth={2.4} aria-hidden className="shrink-0" />
          Quiet at night: alerts from 10 PM to 7 AM wait until morning.
        </p>
      )}
    </section>
  );
}
