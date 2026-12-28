import { FREQUENCIES, MODES } from "@/lib/options";

/** Native date/time controls, matching the design's browser-default look. */
export const nativeControl =
  "h-[37px] rounded-[8px] border border-[#d5d6d4] bg-white px-2.5 font-[Arial,Helvetica,sans-serif] text-[15px] tracking-normal text-ink [font-variation-settings:normal] focus:border-ink focus:outline-none";

/* ---------- Frequency and mode pickers ---------- */

const selectClass = `${nativeControl} pr-8`;

export function FrequencySelect({
  name = "frequency",
  defaultValue,
  label,
}: {
  name?: string;
  defaultValue: string;
  label: string;
}) {
  return (
    <select name={name} defaultValue={defaultValue} aria-label={label} className={`${selectClass} w-[124px]`}>
      {FREQUENCIES.map((f) => (
        <option key={f.value} value={f.value}>
          {f.label}
        </option>
      ))}
    </select>
  );
}

export function ModeSelect({ name = "mode", defaultValue, label }: { name?: string; defaultValue: string; label: string }) {
  return (
    <select name={name} defaultValue={defaultValue} aria-label={label} className={`${selectClass} w-[132px]`}>
      {MODES.map((m) => (
        <option key={m.value} value={m.value}>
          {m.label}
        </option>
      ))}
    </select>
  );
}
