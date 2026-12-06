/**
 * VAPID public key for Web Push. Public by design (the browser sends it to the push service).
 * Its private half is an Edge Function secret (VAPID_PRIVATE_KEY) and is never committed.
 * NEXT_PUBLIC_VAPID_PUBLIC_KEY overrides it if you ever rotate the pair.
 */
export const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  "BBHfXdtLjhASn5vxZ373ixf8vdWCT3kO6wQr_0i_bN5UVNXv-WgEkh0dQPDHwhUAj32DhlbFSwltQXz0MeCwJ38";
