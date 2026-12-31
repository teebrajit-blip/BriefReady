import type { SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

function base({ size = 18, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
    ...props,
  };
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  );
}

export function IconHalf(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconCircleDash(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" strokeDasharray="3.2 3.4" />
      <path d="M8.5 12h7" />
    </svg>
  );
}

export function IconPencil(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20l1-4.2L15.8 5a2 2 0 012.8 0l.4.4a2 2 0 010 2.8L8.2 19 4 20z" />
      <path d="M13.8 7l3.2 3.2" />
    </svg>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.2" />
      <path d="M15.5 8.5V6.7a2.2 2.2 0 00-2.2-2.2H6.7a2.2 2.2 0 00-2.2 2.2v6.6a2.2 2.2 0 002.2 2.2h1.8" />
    </svg>
  );
}

export function IconSparkles(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7L11 3.5z" />
      <path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
    </svg>
  );
}

export function IconLock(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.4" />
      <path d="M8 10.5V8a4 4 0 018 0v2.5" />
    </svg>
  );
}

export function IconArrowLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19.5 12h-14" />
      <path d="M11 6.5L5.5 12 11 17.5" />
    </svg>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12h14" />
      <path d="M13 6.5l5.5 5.5L13 17.5" />
    </svg>
  );
}

export function IconShield(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.2l7 2.6v6.1c0 4.3-2.9 7.5-7 8.9-4.1-1.4-7-4.6-7-8.9V5.8l7-2.6z" />
      <path d="M8.6 12.1l2.4 2.4 4.4-4.8" />
    </svg>
  );
}

export function IconQuote(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.5 7.5c-3 1.2-4.6 3.6-4.6 6.8 0 1.9 1 3.2 2.7 3.2 1.5 0 2.6-1.1 2.6-2.6 0-1.5-1-2.5-2.5-2.5-.3 0-.5 0-.7.1.3-1.5 1.3-2.7 2.9-3.5l-.4-1.5zM18.1 7.5c-3 1.2-4.6 3.6-4.6 6.8 0 1.9 1 3.2 2.7 3.2 1.5 0 2.6-1.1 2.6-2.6 0-1.5-1-2.5-2.5-2.5-.3 0-.5 0-.7.1.3-1.5 1.3-2.7 2.9-3.5l-.4-1.5z" />
    </svg>
  );
}

export function IconX(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconInbox(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 13.5l2.3-7.2A2 2 0 017.7 5h8.6a2 2 0 011.9 1.3l2.3 7.2v4.3a1.7 1.7 0 01-1.7 1.7H5.2a1.7 1.7 0 01-1.7-1.7v-4.3z" />
      <path d="M3.5 13.5H8l1.3 2.2h5.4L16 13.5h4.5" />
    </svg>
  );
}

export function IconClipboard(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="4.5" width="14" height="16" rx="2.2" />
      <path d="M9 4.5V3.8A1.3 1.3 0 0110.3 2.5h3.4A1.3 1.3 0 0115 3.8v.7" />
      <path d="M8.5 12.5l2.2 2.2 4.6-5" />
    </svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconList(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12" />
      <path d="M4 6.5h.01M4 12h.01M4 17.5h.01" strokeWidth="2.6" />
    </svg>
  );
}

export function IconFileText(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M13.5 3.5H7a2 2 0 00-2 2v13a2 2 0 002 2h10a2 2 0 002-2V9l-5.5-5.5z" />
      <path d="M13.5 3.5V9H19" />
      <path d="M8.5 13h7M8.5 16.5h5" />
    </svg>
  );
}

export function IconMessageSquare(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20.5 11.5a7.5 7.5 0 01-11 6.6L5 19.5l1.4-4.2A7.5 7.5 0 1120.5 11.5z" />
    </svg>
  );
}

export function IconListChecks(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6.5l2 2 3.2-3.6M4 13l2 2 3.2-3.6M4 19.5l2 2 3.2-3.6" />
      <path d="M13 7h7M13 13.5h7M13 20h5" />
    </svg>
  );
}

export function IconBookOpen(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 6.5C10.5 5.2 8.4 4.5 5.5 4.5H3.5v14h2c2.9 0 5 .7 6.5 2 1.5-1.3 3.6-2 6.5-2h2v-14h-2c-2.9 0-5 .7-6.5 2z" />
      <path d="M12 6.5v14" />
    </svg>
  );
}

export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </svg>
  );
}

export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20.2 14.4A8.5 8.5 0 019.6 3.8a8.5 8.5 0 1010.6 10.6z" />
    </svg>
  );
}

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className="brand-mark"
    >
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path
        d="M8.5 16.6l4.6 4.6L23.6 10.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="21.5" r="2.6" fill="#fdb022" />
    </svg>
  );
}

