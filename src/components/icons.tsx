import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", "aria-hidden": true } as const;

export const ArrowRight = (p: P) => (<svg {...base} width={18} height={18} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const Check = (p: P) => (<svg {...base} width={16} height={16} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>);
export const Clock = (p: P) => (<svg {...base} width={16} height={16} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
export const Users = (p: P) => (<svg {...base} width={16} height={16} {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5M16 4.8a3.5 3.5 0 010 6.4M18 14.8c1.8.7 3 2.5 3.5 5.2" /></svg>);
export const Level = (p: P) => (<svg {...base} width={16} height={16} {...p}><path d="M5 19v-4M12 19V10M19 19V5" /></svg>);
export const Menu = (p: P) => (<svg {...base} width={24} height={24} {...p}><path d="M4 8h16M4 16h16" /></svg>);
export const Close = (p: P) => (<svg {...base} width={24} height={24} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>);
export const Phone = (p: P) => (<svg {...base} width={18} height={18} {...p}><path d="M5 4h3l2 5-2.5 1.5a11 11 0 005 5L14 13l5 2v3a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" /></svg>);
export const Mail = (p: P) => (<svg {...base} width={18} height={18} {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>);
export const Pin = (p: P) => (<svg {...base} width={18} height={18} {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>);
export const Star = (p: P) => (<svg viewBox="0 0 24 24" width={14} height={14} fill="currentColor" aria-hidden {...p}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>);
export const ChevronLeft = (p: P) => (<svg {...base} width={20} height={20} {...p}><path d="M15 5l-7 7 7 7" /></svg>);
export const ChevronRight = (p: P) => (<svg {...base} width={20} height={20} {...p}><path d="M9 5l7 7-7 7" /></svg>);
export const Plus = (p: P) => (<svg {...base} width={20} height={20} {...p}><path d="M12 5v14M5 12h14" /></svg>);
export const Instagram = (p: P) => (<svg {...base} width={20} height={20} {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></svg>);
export const Facebook = (p: P) => (<svg {...base} width={20} height={20} {...p}><path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" /></svg>);
export const WhatsApp = (p: P) => (
  <svg viewBox="0 0 24 24" width={26} height={26} fill="currentColor" aria-hidden {...p}>
    <path d="M12.04 2a9.9 9.9 0 00-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1012.04 2zm0 18.1a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-3-.2-.3a8.2 8.2 0 1116.6-4.3 8.2 8.2 0 01-9.7 8.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.3 2.2 2.2 0 00.2-1.3c-.1-.1-.3-.2-.5-.3z" />
  </svg>
);
export const Logo = (p: P) => (
  <svg viewBox="0 0 40 40" width={34} height={34} fill="none" stroke="currentColor" strokeWidth={1.2} aria-hidden {...p}>
    <circle cx="20" cy="20" r="18.5" />
    <path d="M9 24c4-8 8-11 11-11s7 3 11 11" />
    <circle cx="20" cy="9.5" r="2.2" />
    <path d="M12 29h16" />
  </svg>
);
