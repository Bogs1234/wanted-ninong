// Edge Function `push`: called by the database webhooks in migration 0005 (and at 7 AM by pg_cron).
// 1. Works out the event and its recipients (docs/spec.md §9), always inside ONE family.
// 2. Writes one push_outbox row per person (quiet hours: send_after = 7 AM Manila).
// 3. Sends every due row with Web Push. Dead subscriptions (404/410) are deleted.
//
// Secrets (Edge Function env): PUSH_WEBHOOK_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { classify, message, sendAfter, type PushEvent, type Webhook } from "./logic.ts";

const env = (k: string) => Deno.env.get(k) ?? "";
const SECRET = env("PUSH_WEBHOOK_SECRET");
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});
webpush.setVapidDetails(env("VAPID_SUBJECT") || "mailto:alerts@example.com", env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function sameSecret(given: string | null) {
  if (!SECRET || !given || given.length !== SECRET.length) return false;
  let diff = 0;
  for (let i = 0; i < SECRET.length; i++) diff |= SECRET.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

type Member = { user_id: string; nickname: string; status: string; role: string };

/** Everyone in this one family, keyed by user id. Every recipient comes from here. */
async function familyMembers(fid: string) {
  const { data, error } = await db.from("memberships").select("user_id, nickname, status, role").eq("family_id", fid);
  if (error) throw error;
  return new Map((data as Member[]).map((m) => [m.user_id, m]));
}

/** Recipients + names for one event. Recipients are approved members of e.fid only. */
async function plan(e: PushEvent): Promise<{ to: string[]; names: Parameters<typeof message>[1]; ref: string | null }> {
  const { data: fam, error } = await db.from("families").select("name, host_id").eq("id", e.fid).single();
  if (error || !fam) return { to: [], names: { family: "" }, ref: null };
  const members = await familyMembers(e.fid);
  const approved = (id: string) => members.get(id)?.status === "approved";
  const nick = (id: string) => members.get(id)?.nickname ?? "";
  const family = fam.name as string;

  switch (e.kind) {
    case "sighting": {
      // Read the post again: it must still be in this family, visible, with its photo.
      const { data: s } = await db
        .from("sightings")
        .select("place_name, hidden, photo_path, ninong_id, spotter_id")
        .eq("id", e.sightingId)
        .eq("family_id", e.fid)
        .maybeSingle();
      if (!s || s.hidden || !s.photo_path) return { to: [], names: { family }, ref: null };
      const { data: links } = await db
        .from("godchild_links")
        .select("inaanak_id")
        .eq("family_id", e.fid)
        .eq("ninong_id", s.ninong_id)
        .eq("status", "accepted");
      const to = (links ?? [])
        .map((l) => l.inaanak_id as string)
        .filter((id) => id !== s.spotter_id && approved(id));
      return { to, names: { family, ninong: nick(s.ninong_id), place: s.place_name }, ref: e.sightingId };
    }
    case "huli":
      return {
        to: approved(e.ninongId) && approved(e.inaanakId) ? [e.ninongId] : [],
        names: { family, kid: nick(e.inaanakId) },
        ref: e.sightingId,
      };
    case "surrender":
      return {
        to: approved(e.inaanakId) && approved(e.ninongId) ? [e.inaanakId] : [],
        names: { family, ninong: nick(e.ninongId) },
        ref: e.ninongId,
      };
    case "ninong_request":
      return {
        to: approved(e.ninongId) && approved(e.inaanakId) ? [e.ninongId] : [],
        names: { family, kid: nick(e.inaanakId) },
        ref: e.inaanakId,
      };
    case "join_request": {
      const pending = members.get(e.userId)?.status === "pending";
      const host = fam.host_id as string;
      return {
        to: pending && approved(host) ? [host] : [],
        names: { family, member: nick(e.userId) },
        ref: e.userId,
      };
    }
    case "approved":
      return { to: approved(e.userId) ? [e.userId] : [], names: { family }, ref: e.userId };
  }
}

async function enqueue(e: PushEvent, now: Date) {
  const { to, names, ref } = await plan(e);
  if (to.length === 0) return 0;
  const m = message(e, names);
  const after = sendAfter(now).toISOString();
  const rows = [...new Set(to)].map((user_id) => ({
    user_id,
    family_id: e.fid,
    kind: e.kind,
    ref_id: ref,
    title: m.title,
    body: m.body,
    url: m.url,
    tag: m.tag,
    send_after: after,
    created_at: now.toISOString(),
  }));
  const { error } = await db.from("push_outbox").insert(rows);
  if (error) throw error;
  return rows.length;
}

type Due = { id: number; user_id: string; title: string; body: string; url: string; tag: string | null };
type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string };

async function flush(now: Date) {
  const { data, error } = await db.rpc("push_take_due", { at: now.toISOString() });
  if (error) throw error;
  const due = (data ?? []) as Due[];
  if (due.length === 0) return { sent: 0, failed: 0, removed: 0, errors: [] };

  const users = [...new Set(due.map((d) => d.user_id))];
  const { data: subs, error: subErr } = await db
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .in("user_id", users);
  if (subErr) throw subErr;

  let sent = 0, failed = 0, removed = 0;
  const dead = new Set<string>();
  const errors: string[] = [];
  await Promise.all(
    due.flatMap((d) =>
      (subs as Sub[])
        .filter((s) => s.user_id === d.user_id)
        .map(async (s) => {
          if (dead.has(s.id)) return;
          try {
            // web-push encrypts + signs (VAPID); Deno's fetch sends it.
            const req = webpush.generateRequestDetails(
              { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
              JSON.stringify({ title: d.title, body: d.body, url: d.url, tag: d.tag }),
              { TTL: 6 * 60 * 60, urgency: "high" },
            );
            const res = await fetch(req.endpoint, { method: req.method, headers: req.headers, body: req.body });
            await res.body?.cancel();
            if (!res.ok) throw Object.assign(new Error(`push service ${res.status}`), { statusCode: res.status });
            sent++;
          } catch (err) {
            failed++;
            const code = (err as { statusCode?: number }).statusCode;
            // Keep the push service host and status only: endpoints identify a device.
            const why = `${new URL(s.endpoint).host} ${code ?? String(err).slice(0, 160)}`;
            console.warn("push send failed", why);
            if (errors.length < 5) errors.push(why);
            if (code === 404 || code === 410) dead.add(s.id);
          }
        }),
    ),
  );
  if (dead.size) {
    await db.from("push_subscriptions").delete().in("id", [...dead]);
    removed = dead.size;
  }
  return { sent, failed, removed, errors };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!sameSecret(req.headers.get("x-push-secret"))) return json({ error: "unauthorized" }, 401);

  // Tests may pin the clock (quiet hours); only callers with the secret get here.
  const pinned = req.headers.get("x-push-now");
  const now = pinned && !Number.isNaN(Date.parse(pinned)) ? new Date(pinned) : new Date();

  try {
    const body = (await req.json().catch(() => ({}))) as Webhook & { flush?: boolean };
    let queued = 0;
    let kind: string | null = null;
    if (!body.flush) {
      const e = classify(body);
      kind = e?.kind ?? null;
      if (e) queued = await enqueue(e, now);
    }
    const result = await flush(now);
    return json({ kind, queued, ...result });
  } catch (err) {
    console.error("push failed", err);
    return json({ error: "failed" }, 500);
  }
});
