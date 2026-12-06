/**
 * Every photo is re-encoded in the browser before upload (canvas -> JPEG).
 * Drawing to a canvas throws away all metadata, including EXIF GPS.
 * Never upload the original File.
 */

export const AVATAR_SIZE = 512;
export const SIGHTING_MAX = 1280;
export const JPEG_QUALITY = 0.82;

/** Scale (w, h) down so the longest side is at most `max`. Never scales up. */
export function fitWithin(w: number, h: number, max: number) {
  const scale = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

/** Centred square crop of a w x h image. */
export function squareCrop(w: number, h: number) {
  const size = Math.min(w, h);
  return { sx: Math.floor((w - size) / 2), sy: Math.floor((h - size) / 2), size };
}

export class ImageError extends Error {}

async function decode(file: Blob): Promise<ImageBitmap> {
  if (!file.type.startsWith("image/") && file.type !== "") throw new ImageError("not-an-image");
  try {
    // "from-image" applies the EXIF rotation so phone photos stay upright.
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageError("cannot-read");
  }
}

function toJpeg(draw: (ctx: CanvasRenderingContext2D) => void, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageError("cannot-read");
  ctx.fillStyle = "#FFFFFF"; // transparent PNGs become white, not black
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  draw(ctx);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ImageError("cannot-read"))), "image/jpeg", JPEG_QUALITY),
  );
}

/** Profile picture: centred square, 512 x 512 JPEG, metadata removed. */
export async function prepareAvatar(file: Blob): Promise<Blob> {
  const bmp = await decode(file);
  const { sx, sy, size } = squareCrop(bmp.width, bmp.height);
  const out = Math.min(AVATAR_SIZE, size);
  try {
    return await toJpeg((ctx) => ctx.drawImage(bmp, sx, sy, size, size, 0, 0, out, out), out, out);
  } finally {
    bmp.close();
  }
}

/** Sighting photo: longest side max 1280px JPEG, metadata removed. */
export async function prepareSighting(file: Blob): Promise<Blob> {
  const bmp = await decode(file);
  const { width, height } = fitWithin(bmp.width, bmp.height, SIGHTING_MAX);
  try {
    return await toJpeg((ctx) => ctx.drawImage(bmp, 0, 0, width, height), width, height);
  } finally {
    bmp.close();
  }
}

export function imageErrorMessage(e: unknown) {
  if (e instanceof ImageError && e.message === "not-an-image") return "That file isn't a picture. Try another one!";
  return "We couldn't open that picture. Try another one!";
}
