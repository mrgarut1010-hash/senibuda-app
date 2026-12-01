// app/icon.tsx
import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// Komponen ikon yang dipakai bersama oleh icon & apple-icon
export function Ikon() {
  return (
    <svg
      viewBox="0 0 512 512"
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb020" />
          <stop offset="0.55" stopColor="#f0338f" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>

      {/* Latar rounded (full-bleed agar aman untuk maskable icon) */}
      <rect width="512" height="512" rx="112" fill="url(#bg)" />

      {/* Garis paranada tipis di belakang */}
      <g stroke="rgba(255,255,255,0.16)" strokeWidth="8" strokeLinecap="round">
        <line x1="96" y1="168" x2="416" y2="168" />
        <line x1="96" y1="200" x2="416" y2="200" />
        <line x1="96" y1="232" x2="416" y2="232" />
        <line x1="96" y1="264" x2="416" y2="264" />
        <line x1="96" y1="296" x2="416" y2="296" />
      </g>

      {/* Not musik (eighth note) putih */}
      <g fill="#ffffff">
        {/* batang */}
        <rect x="300" y="150" width="22" height="210" rx="11" />
        {/* kepala not */}
        <ellipse cx="262" cy="360" rx="54" ry="42" transform="rotate(-22 262 360)" />
        {/* bendera (flag) */}
        <path d="M300 150 C 384 166, 410 214, 362 268 C 396 222, 376 180, 300 190 Z" />
      </g>
    </svg>
  );
}

export default function Icon() {
  return new ImageResponse(<Ikon />, { ...size });
}