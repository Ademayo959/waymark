import type { SVGProps } from "react";

const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

type P = SVGProps<SVGSVGElement>;

export const HomeIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />
  </svg>
);
export const GoalsIcon = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3.5" />
  </svg>
);
export const ChatIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4.5 5h15v10.5H10L5.5 19v-3.5h-1z" />
  </svg>
);
export const JourneyIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 20c0-6 9-3 9-9.5" />
    <circle cx="16.5" cy="6.5" r="1.6" />
  </svg>
);
export const SettingsIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
    <path d="M15 6v4M9 14v4" />
  </svg>
);
export const BellIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5L19 18H5z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </svg>
);
export const CameraIcon = (p: P) => (
  <svg {...base} strokeWidth={1.8} {...p}>
    <path d="M4 8h3.5L9 6h6l1.5 2H20v11H4z" />
    <circle cx="12" cy="13" r="3.2" />
  </svg>
);
