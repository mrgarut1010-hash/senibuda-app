// Design System - Konsol Konservatori v2
// Modern glassmorphism + refined typography + elegant animations

export const COLORS = {
  // Background
  void: "#08041a",
  stage: "#0f0824",
  desk: "#160e33",
  strip: "#1d1442",

  // Border
  line: "#2c1f5c",
  line2: "#412f86",

  // Text
  ink: "#f7f3ff",
  mute: "#c0b5e4",
  dim: "#8a7db8",

  // Accent Colors
  amber: "#ffb020",
  cyan: "#38bdf8",
  magenta: "#f472b6",
  violet: "#a78bfa",
  lime: "#a3e635",
  green: "#34d399",
  red: "#ff5d6c",
  warn: "#fbbf24",
} as const;

export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const SHADOW = {
  sm: "0 2px 8px rgba(0,0,0,.25)",
  md: "0 8px 24px rgba(0,0,0,.35)",
  lg: "0 16px 48px rgba(0,0,0,.45)",
  glow: (color: string) => `0 0 0 1px ${color}30, 0 8px 32px ${color}50`,
  inner: "inset 0 1px 0 rgba(255,255,255,.08)",
} as const;

export const FONT = {
  family: '"Inter", "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  display: '900',
  bold: '700',
  medium: '500',
  regular: '400',
  emoji: '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const ANIMATION = {
  fast: "150ms cubic-bezier(.4,0,.2,1)",
  normal: "250ms cubic-bezier(.4,0,.2,1)",
  slow: "400ms cubic-bezier(.4,0,.2,1)",
  bounce: "cubic-bezier(.34,1.56,.64,1)",
} as const;

export type ColorKey = keyof typeof COLORS;
