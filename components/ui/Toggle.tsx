"use client";

/** On/off switch row, from design/screens/Profile.dc.html ("Add a Santa hat"). */
export function Toggle({
  label,
  checked,
  onChange,
  className = "",
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 border-line bg-white px-3.5 py-2.5 text-left ${className}`}
    >
      <span className="flex-1 text-[15px] font-extrabold text-ink">{label}</span>
      <span
        aria-hidden
        className={`flex h-[30px] w-[52px] shrink-0 items-center rounded-full p-[3px] transition-colors ${
          checked ? "justify-end bg-green" : "justify-start bg-toggle-off"
        }`}
      >
        <span className="h-6 w-6 rounded-full bg-white" />
      </span>
    </button>
  );
}
