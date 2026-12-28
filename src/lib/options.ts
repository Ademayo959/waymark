/** Check-in modes and frequencies. Safe to import from client and server. */

export const MODES = [
  { value: "soft", label: "Soft", tagline: "Gentle and encouraging." },
  { value: "normal", label: "Normal", tagline: "Like a friend who remembers." },
  { value: "strict", label: "Strict father", tagline: "High standards, never insulting." },
] as const;

export type Mode = (typeof MODES)[number]["value"];

export const FREQUENCIES = [
  { value: "once", label: "Once" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
] as const;

export type Frequency = (typeof FREQUENCIES)[number]["value"];

export const MODE_VALUES = MODES.map((m) => m.value) as [Mode, ...Mode[]];
export const FREQUENCY_VALUES = FREQUENCIES.map((f) => f.value) as [Frequency, ...Frequency[]];

export function modeLabel(mode: string | null | undefined) {
  return MODES.find((m) => m.value === mode)?.label ?? "Normal";
}

export function frequencyLabel(frequency: string | null | undefined) {
  return FREQUENCIES.find((f) => f.value === frequency)?.label ?? null;
}
