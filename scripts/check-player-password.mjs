// Local check (migration 0013): a kid sets a password and signs back in on a "new phone"
// with the family code + nickname. Run against `npx supabase start`:
//   eval "$(npx supabase status -o env | grep -E '^(API_URL|ANON_KEY)=')" && API_URL=$API_URL ANON_KEY=$ANON_KEY node scripts/check-player-password.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.API_URL;
const key = process.env.ANON_KEY;
const fresh = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const rand = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
let ok = 0;
let bad = 0;
const check = (name, cond) => {
  if (cond) ok++;
  else bad++;
  console.log(cond ? "PASS" : "FAIL", name);
};

const host = fresh();
await host.auth.signInAnonymously();
const { data: fid, error: ce } = await host.rpc("create_family", {
  family_name: "Test Clan",
  my_nickname: "Tito Ben",
  my_roles: ["relative"],
});
if (ce) throw ce;
const { data: fam } = await host.from("families").select("invite_code").eq("id", fid).single();
const code = fam.invite_code;

const kid = fresh();
const { data: k } = await kid.auth.signInAnonymously();
const kidId = k.user.id;
const { error: je } = await kid.rpc("join_family", { code, my_nickname: "Mika", my_roles: ["inaanak"] });
if (je) throw je;

check("no password yet -> empty list", (await kid.rpc("player_sign_in_names", { code, nick: "Mika" })).data?.length === 0);

const login = `p-${rand()}@players.wanted-ninong.invalid`;
const { data: up, error: ue } = await kid.auth.updateUser({ email: login, password: "parol-2026" });
check("login name saved at once", !ue && up.user?.email === login);

const phone2 = fresh();
const { data: names } = await phone2.rpc("player_sign_in_names", { code: code.toLowerCase(), nick: "  mika " });
check("lookup by code + nickname (any case)", names?.length === 1 && names[0] === login);
check("wrong nickname -> empty", (await phone2.rpc("player_sign_in_names", { code, nick: "Lorna" })).data?.length === 0);
const wrong = await phone2.auth.signInWithPassword({ email: login, password: "wrong-pass" });
check("wrong password refused", !!wrong.error);
const right = await phone2.auth.signInWithPassword({ email: login, password: "parol-2026" });
check("same account back", right.data.user?.id === kidId);
const { data: mine } = await phone2.rpc("my_membership", { fid });
check("still in the family (pending)", mine?.[0]?.status === "pending");
const tries = await phone2.from("player_sign_in_tries").select("*");
check("tries table unreadable", !!tries.error || (tries.data ?? []).length === 0);

let limited = false;
for (let i = 0; i < 25 && !limited; i++) {
  const { error } = await fresh().rpc("player_sign_in_names", { code, nick: "x" });
  if (error && /TOO_MANY_TRIES/.test(error.message)) limited = true;
}
check("lookups limited per code", limited);
console.log(`${ok} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
