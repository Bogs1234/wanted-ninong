/** Turn errors from the game functions into kid-friendly words. No technical words on screen. */
const MESSAGES: Record<string, string> = {
  OFF_DUTY: "Ninong is off duty muna. Try again later!",
  SAFE_PLACE: "This is one of Ninong's safe places. Let him rest!",
  SLOW_DOWN: "Whoa, that's a lot of sightings! Try again in a bit.",
  NINONGS_ONLY: "Safe places are for ninongs.",
  TOO_MANY_PLACES: "You already have 3 safe places. Remove one to add another.",
  NO_RECENT_SIGHTING: "Someone needs to spot him first!",
  INAANAK_ALONE: "An Inaanak plays as just an Inaanak. Pick Inaanak alone, or the other roles.",
  NO_ROLE: "Pick how you'll play first!",
  NINONG_CHALLENGED: "The kids already challenged you, Ninong! You stay a Ninong here.",
  "bad nickname": "Type a nickname first!",
  "invite not found or season over": "We can't find that family code. Check it with your family!",
  "only the host can do this": "Only the game host can do that.",
  "this ninong is not in the game here": "This ninong isn't in the game here yet.",
  "you cannot spot yourself": "Nice try! You can't spot yourself.",
  "nothing to send": "You already said Huli ka! Wait for Ninong to surrender.",
  "not a member": "Only family members can do that.",
};

export function friendlyError(e: unknown): string {
  const msg =
    typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  for (const [key, text] of Object.entries(MESSAGES)) if (msg.includes(key)) return text;
  if (/fetch|network|Failed to fetch/i.test(msg)) return "No internet right now. Try again in a moment!";
  return "Oops, something went wrong. Please try again!";
}
