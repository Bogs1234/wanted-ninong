"use client";

import { VAPID_PUBLIC_KEY } from "./push-public-key";
import { createClient } from "./supabase/client";

/**
 * Web Push on this device. `turnOn` must run inside a tap handler: the permission prompt and the
 * subscription only ever happen after the user taps "Turn on alerts", never on page load.
 */
export type AlertsState = "loading" | "unsupported" | "needs-install" | "denied" | "off" | "on";

function isIOS() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function supported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

function keyBytes(base64url: string) {
  const b64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Current state, without asking for anything. */
export async function alertsState(): Promise<AlertsState> {
  // iPhone/iPad: push only works in the app opened from the Home Screen (iOS 16.4+).
  if (isIOS() && !isStandalone()) return "needs-install";
  if (!supported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return "off";
  // Saved for this player? (A shared phone may have moved it to someone else.)
  const { data } = await createClient().from("push_subscriptions").select("id").eq("endpoint", sub.endpoint).limit(1);
  return data && data.length > 0 ? "on" : "off";
}

/** Call from a tap. Asks permission, subscribes, saves the subscription for the signed-in player. */
export async function turnOn(): Promise<AlertsState> {
  if (!supported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "denied";
  if (permission !== "granted") return "off";
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
  const json = sub.toJSON();
  const { error } = await createClient().rpc("save_push_subscription", {
    sub_endpoint: sub.endpoint,
    sub_p256dh: json.keys?.p256dh ?? "",
    sub_auth: json.keys?.auth ?? "",
  });
  if (error) throw error;
  return "on";
}

/**
 * After switching players: alerts follow whoever is playing now (decided Dec 7). Only if alerts
 * were already on for this phone; never asks for permission.
 */
export async function moveAlertsHere(): Promise<void> {
  if (!supported() || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  const json = sub.toJSON();
  await createClient().rpc("save_push_subscription", {
    sub_endpoint: sub.endpoint,
    sub_p256dh: json.keys?.p256dh ?? "",
    sub_auth: json.keys?.auth ?? "",
  });
}

/** Stops alerts on this device. */
export async function turnOff(): Promise<AlertsState> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await createClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  }
  return "off";
}
