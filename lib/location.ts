/**
 * Location is read only at two moments: when a ninong taps "Use my current location" to save a
 * safe place, and when a grown-up spotter taps "Send Sighting!". It is never kept on the phone,
 * never shown, and never stored on the server (rule 2). Kids are never asked.
 */
export type Spot = { lat: number; lng: number };

export type LocationProblem = "denied" | "unavailable" | "unsupported";

/** One reading, or the reason there is none. Never watches. */
export function readLocation(timeoutMs = 10_000): Promise<Spot | LocationProblem> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) return Promise.resolve("unsupported");
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => resolve(e.code === e.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}

export const isSpot = (x: Spot | LocationProblem): x is Spot => typeof x === "object";

export const SAFE_PLACE_MAX = 3;
export const SAFE_PLACE_LABEL_MAX = 30;

export type SafePlaceKind = "home" | "office" | "other";

/** Which icon a safe place gets, from its label. */
export function safePlaceKind(label: string): SafePlaceKind {
  const l = label.toLowerCase();
  if (/\b(home|bahay|house)\b/.test(l)) return "home";
  if (/\b(office|work|opisina|trabaho)\b/.test(l)) return "office";
  return "other";
}

/** Friendly words for a safe place problem. No technical words on screen. */
export function locationMessage(p: LocationProblem): string {
  if (p === "denied") return "Your phone said no to location. Allow location for this app in your phone settings, then try again.";
  if (p === "unsupported") return "This phone can't share its location here. Try on another phone.";
  return "We couldn't find where you are. Step outside or near a window, then try again.";
}
