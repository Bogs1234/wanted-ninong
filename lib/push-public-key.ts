/**
 * VAPID public key for Web Push. Public by design (the browser sends it to the push service).
 * Its private half is an Edge Function secret (VAPID_PRIVATE_KEY) and is never committed.
 * NEXT_PUBLIC_VAPID_PUBLIC_KEY overrides it if you ever rotate the pair.
 * Pair made Dec 6 for the hosted project (the Phase 5 private half was never kept); its private
 * half lives only in the hosted function's secrets. Local alerts need the same pair set as local
 * function secrets.
 */
export const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  "BClWDo64uvKCzRDWZ7sFFO8IkXElu6Xo1gFWOXF7JZLiEyE0kT0fX3ddkwT_nD4bESwIAwmnUrs6VgatgsVQirw";
