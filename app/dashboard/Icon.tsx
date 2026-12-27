// Line icons drawn on a 24px grid. They take the color of the text around them.
const PATHS = {
  home: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  today: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19",
  calendar: "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4",
  homework: "M2 9l10-5 10 5-10 5zM6 11.5V17c3.5 2.7 8.5 2.7 12 0v-5.500M22 9v6",
  tasks: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 12l3 3 5-6",
  todo: "M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8",
  want: "M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z",
  habits: "M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500",
  mood: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.500 14.500c1.800 2.300 5.200 2.300 7 0M9 9.500v.01M15 9.500v.01",
  journal: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 3v18M12.500 8H16M12.500 12H16",
  more: "M4 7h16M4 12h16M4 17h16",
  flame: "M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2-4.500.3 1.500 1 2.300 2 2.500C10 9 10.500 5.500 12 3z",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  chart: "M4 20h16M7 16v-4M12 16V5M17 16V9",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 5H4c0 3 1.500 5 4 5M16 5h4c0 3-1.500 5-4 5M12 13v4M8 20h8M9.500 20c0-2 1-3 2.500-3s2.500 1 2.500 3",
  cloud: "M7 18a4 4 0 0 1-.5-7.970A6 6 0 0 1 18 11.500 3.300 3.300 0 0 1 17.500 18z",
  rain: "M7 14a4 4 0 0 1-.5-7.970A6 6 0 0 1 18 7.500 3.300 3.300 0 0 1 17.500 14zM8.500 17l-1.500 4M13 17l-1.500 4M17.500 17l-1.500 4",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  check: "M5 13l4 4L19 7",
  close: "M6 6l12 12M18 6L6 18",
  edit: "M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3",
  grip: "M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01",
  folder: "M3 7a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
  inbox: "M4 13l3-8h10l3 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13h5l1 2h4l1-2h5",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4",
  tag: "M4 4h7l9 9-7 7-9-9zM8 8v.01",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  external: "M8 16L17 7M9 7h8v8",
  warning: "M12 4L2.500 20h19zM12 10v4M12 17v.01",
  dropper: "M13 7l4 4M11 9l4 4-7 7H4v-4zM15 9l1-4a2 2 0 0 1 3 3l-4 1z",
  heart: "M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20z",
  gift: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-2.500-4C11 3 12 5 12 7c0-2 1-4 2.500-4C17 3 17 7 12 7",
  bulb: "M9 17c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500zM10 20.500h4",
  mood5: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5v.01M15 9.5v.01M7.5 13.500h9a4.500 4.500 0 0 1-9 0z",
  mood4: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5v.01M15 9.5v.01M8.500 14.500c1.800 2.300 5.200 2.300 7 0",
  mood3: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5v.01M15 9.5v.01M8.500 15h7",
  mood2: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5v.01M15 9.5v.01M8.500 16.500c1.800-2.300 5.200-2.300 7 0",
  mood1: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5v.01M15 9.5v.01M8.500 17c1.800-2.300 5.200-2.300 7 0M16.500 11.500v2.500",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "check" ? 3 : name === "grip" ? 2.75 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ display: "inline-block", verticalAlign: "-0.2em", flexShrink: 0 }}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The square of a checkbox; put it inside the button that toggles it. */
export function TickBox({ checked }: { checked: boolean }) {
  return (
    <span
      style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${checked ? "var(--primary)" : "#9ca3af"}`, background: checked ? "var(--primary)" : "transparent", color: "var(--on-primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
    >
      {checked && <Icon name="check" size={13} />}
    </span>
  );
}
