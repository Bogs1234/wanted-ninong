"use client";

/* eslint-disable @next/next/no-img-element -- local object URLs / signed URLs */
import { Camera, Image as ImageIcon, Lock } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { BUDDY_LABELS, BuddyIcon } from "@/components/ui/BuddyIcon";
import { Button } from "@/components/ui/Button";
import { SantaHat } from "@/components/ui/SantaHat";
import { BackButton, CreamScreen } from "@/components/ui/Screen";
import { Toggle } from "@/components/ui/Toggle";
import { BUDDIES } from "@/lib/avatar";
import { imageErrorMessage, prepareAvatar } from "@/lib/images";
import type { PictureChoice } from "@/lib/picture";

/** A3 "Add your picture". Matches design/screens/Profile.dc.html. */
export function PictureStep({
  nickname,
  value,
  existingPhotoUrl,
  onChange,
  onBack,
  onSubmit,
  submitLabel,
  busy,
  error,
  title = "Add your picture",
  subtitle,
  children,
}: {
  /** Defaults to "Add your picture" (A3); /me says "My picture". */
  title?: string;
  /** Defaults to "So your family knows it’s you, {nickname}!" */
  subtitle?: string;
  /** Extra cards under the buddies (/me: phone number). */
  children?: React.ReactNode;
  nickname: string;
  value: PictureChoice;
  /** Photo they already have from another family (kept unless they pick a new one). */
  existingPhotoUrl: string | null;
  onChange: (v: PictureChoice) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitLabel: string;
  busy: boolean;
  error: string | null;
}) {
  const selfieId = useId();
  const galleryId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Preview the re-encoded photo (exactly what gets uploaded).
  useEffect(() => {
    if (!value.photo) return;
    const url = URL.createObjectURL(value.photo);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing to an external object URL
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value.photo]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    setPhotoError(null);
    setProcessing(true);
    try {
      const photo = await prepareAvatar(file); // resize + re-encode, strips EXIF/GPS
      onChange({ ...value, kind: "photo", photo });
    } catch (err) {
      setPhotoError(imageErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  }

  const photoSrc = value.photo ? preview : existingPhotoUrl;
  const showPhoto = value.kind === "photo" && photoSrc;
  const uploadBtn =
    "flex h-[54px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[18px] font-display text-[17px] font-extrabold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold";

  return (
    <CreamScreen>
      <div className="mt-[46px] flex items-center gap-2.5">
        <BackButton onClick={onBack} />
        <h1 className="font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">{title}</h1>
      </div>
      <p className="mt-1.5 text-[15px] text-muted">{subtitle ?? `So your family knows it’s you, ${nickname.trim()}!`}</p>

      <div className="relative mt-[22px] h-[168px] w-[168px] self-center">
        <div
          className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[6px] border-white"
          style={{ boxShadow: "0 0 0 4px #C62828", background: showPhoto ? "#BFE3CF" : "#FDE2E2" }}
        >
          {showPhoto ? (
            <img src={photoSrc!} alt="Your picture" className="h-full w-full object-cover" />
          ) : (
            <span role="img" aria-label={`${BUDDY_LABELS[value.buddy]} buddy`}>
              <BuddyIcon buddy={value.buddy} size={96} />
            </span>
          )}
        </div>
        {value.santaHat && (
          <SantaHat style={{ width: 110, height: 80, top: -34, left: 82, transform: "rotate(20deg)" }} />
        )}
        {processing && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70 font-extrabold text-green" role="status">
            One moment...
          </div>
        )}
      </div>

      <div className="mt-[22px] flex gap-2.5">
        <label htmlFor={selfieId} className={`${uploadBtn} bg-red text-white`}>
          <Camera size={20} strokeWidth={2.4} aria-hidden />
          Take a selfie
          <input id={selfieId} type="file" accept="image/*" capture="user" className="sr-only" onChange={onFile} />
        </label>
        <label htmlFor={galleryId} className={`${uploadBtn} border-[3px] border-red bg-white text-red`}>
          <ImageIcon size={20} strokeWidth={2.4} aria-hidden />
          From gallery
          <input id={galleryId} type="file" accept="image/*" className="sr-only" onChange={onFile} />
        </label>
      </div>
      {photoError && (
        <p className="mt-2 text-center text-[14px] font-bold text-red" role="alert">
          {photoError}
        </p>
      )}

      <Toggle
        className="mt-3"
        label="Add a Santa hat"
        checked={value.santaHat}
        onChange={(santaHat) => onChange({ ...value, santaHat })}
      />

      <div className="mt-3.5 text-center text-[14px] font-extrabold text-muted">or pick a Christmas buddy</div>
      <div className="mt-2 flex flex-wrap justify-center gap-3" role="group" aria-label="Christmas buddy">
        {BUDDIES.map((b) => {
          const on = value.kind === "buddy" && value.buddy === b;
          return (
            <button
              key={b}
              type="button"
              aria-label={`${BUDDY_LABELS[b]} buddy`}
              aria-pressed={on}
              onClick={() => onChange({ ...value, kind: "buddy", buddy: b, photo: null })}
              className={`flex h-[52px] w-[52px] items-center justify-center rounded-full bg-white ${
                on ? "border-[3px] border-red" : "border-2 border-line"
              }`}
            >
              <BuddyIcon buddy={b} />
            </button>
          );
        })}
      </div>

      {children}

      <div className="min-h-6 flex-1" />
      <div className="mb-2.5 flex items-center justify-center gap-1.5 text-[12px] font-bold text-green">
        <Lock size={14} strokeWidth={2.6} aria-hidden />
        Only your family can see your picture
      </div>
      {error && (
        <p className="mb-2 text-center text-[14px] font-bold text-red" role="alert">
          {error}
        </p>
      )}
      <Button color="green" fullWidth onClick={onSubmit} disabled={busy || processing}>
        {busy ? "One moment..." : submitLabel}
      </Button>
    </CreamScreen>
  );
}
