// Renders the parol app icons into public/icons. Run: node scripts/make-icons.mjs
// Full-bleed green square with the parol inside the maskable safe zone,
// so the same artwork works for "any", "maskable" and the iPhone touch icon.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#17603A"/>
  <g fill="#FFFFFF" opacity="0.35">
    <circle cx="90" cy="110" r="7"/><circle cx="420" cy="96" r="6"/><circle cx="400" cy="400" r="7"/><circle cx="110" cy="410" r="5"/>
  </g>
  <g transform="translate(256 256) scale(2) translate(-70 -84)">
    <line x1="70" y1="0" x2="70" y2="20" stroke="#FFE08A" stroke-width="3"/>
    <polygon points="70,20 84,56 122,56 91,78 103,116 70,93 37,116 49,78 18,56 56,56" fill="#F4B400" stroke="#FFE08A" stroke-width="3"/>
    <circle cx="70" cy="68" r="14" fill="#C62828"/>
    <path d="M52 112 L46 165 M70 100 L70 168 M88 112 L94 165" stroke="#C62828" stroke-width="4" stroke-linecap="round"/>
    <path d="M58 112 L56 150 M82 112 L84 150" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
  </g>
</svg>`;

const out = new URL("../public/icons/", import.meta.url);
await mkdir(out, { recursive: true });
const src = Buffer.from(svg);
const jobs = [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["icon-maskable-512.png", 512],
  ["apple-touch-icon.png", 180],
];
for (const [name, size] of jobs) {
  await sharp(src).resize(size, size).png().toFile(new URL(name, out).pathname);
  console.log("wrote", name);
}
