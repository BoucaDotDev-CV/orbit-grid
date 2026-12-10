import type { ReactNode } from "react";

const shapes: Record<string, ReactNode> = {
  orbit: <><ellipse cx="12" cy="12" rx="10" ry="5.5" transform="rotate(-36 12 12)" /><circle cx="12" cy="12" r="3" /><circle cx="19.5" cy="5.5" r="1.5" fill="currentColor" stroke="none" /></>,
  target: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5" /></>,
  tracks: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16m6-16v16" /></>,
  map: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 11h18m-7 0v9m-4-16v7" /></>,
  flow: <><path d="M4 6h14a2 2 0 0 1 0 4H6a2 2 0 0 0 0 4h12a2 2 0 0 1 0 4h-7" /><circle cx="6" cy="18" r="1" /></>,
  spark: <><path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z" /></>,
  relay: <><path d="m5 7 12 12M5 7a8.5 8.5 0 0 0 12 12M10 14l5-5m0 0 3-3m-3 3a1.5 1.5 0 1 0 2-2m-7 10-3 4m-2 0h7" /><path d="M19 3a5 5 0 0 1 2 3" /></>,
  cargo: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9" /></>,
  sensor: <><circle cx="12" cy="12" r="8" /><path d="M12 4v2m8 6h-2m-6 8v-2m-8-6h2m6 0 4-4" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></>,
  habitat: <><path d="M3 18h18M5 18v-4a7 7 0 0 1 14 0v4M9 18v-4a3 3 0 0 1 6 0v4m-3-15v4" /></>,
  code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-2-14-4 18" /></>,
  book: <><path d="M12 6v14m0-14c-3-2-6-3-9-2v14c3-1 6 0 9 2 3-2 6-3 9-2V4c-3-1-6 0-9 2Z" /></>,
  bulb: <><path d="M9 18h6m-5 3h4m-5-6c0-2-3-2-3-6a6 6 0 1 1 12 0c0 4-3 4-3 6" /></>,
  reset: <><path d="M4 10a8 8 0 1 1 1 7M4 5v5h5" /></>,
  play: <path d="m8 5 12 7-12 7V5Z" fill="currentColor" stroke="none" />,
  check: <path d="m5 12 4 4L19 6" />,
  terminal: <><path d="m5 7 5 5-5 5m8 0h6" /></>,
  list: <><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  crosshair: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5m-4-12v6M9 12h6" /></>,
  layout: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18m-12 0v10m6-10v10" /></>,
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>;
}
