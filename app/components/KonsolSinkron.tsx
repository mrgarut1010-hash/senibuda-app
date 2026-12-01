"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const REV = "24.11";

const C = {
  void: "#08041a",
  desk: "#160e33",
  strip: "#1d1442",
  line: "#2c1f5c",
  line2: "#412f86",
  ink: "#f7f3ff",
  mute: "#c0b5e4",
  dim: "#8a7db8",
  amber: "#ffb020",
  cyan: "#38bdf8",
  magenta: "#f472b6",
  violet: "#a78bfa",
  green: "#34d399",
  red: "#ff5d6c",
};

const PINTAS = [
  { href: "/", label: "Dashboard", ikon: "🏠" },
  { href: "/rapor", label: "Rapor & Leger", ikon: "📊" },
  { href: "/absensi", label: "Absensi", ikon: "📋" },
  { href: "/praktik", label: "Praktik", ikon: "🎬" },
];

export default function KonsolSinkron() {
  const pathname = usePathname();
  const [status, setStatus] = useState<"cek" | "on" | "off">("cek");
  const [sheet, setSheet] = useState("");
  const [jumlah, setJumlah] = useState<number | null>(null);
  const [narrow, setNarrow] = useState(false);

  const periksa = useCallback(async () => {
    setStatus("cek");
    try {
      const r = await fetch("/api/sync-status", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok || j?.ok === false) throw new Error("off");
      setSheet(String(j?.properties?.title ?? "Google Sheet"));
      setStatus("on");
    } catch {
      setStatus("off");
    }
  }, []);

  useEffect(() => {
    void periksa();
    fetch("/api/nilai", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const rows: unknown[] = j?.table?.rows ?? [];
        setJumlah(rows.length || null);
      })
      .catch(() => setJumlah(null));
  }, [periksa]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const led = status === "on" ? C.green : status === "off" ? C.red : C.amber;
  const diKonsol = pathname === "/konsol";

  const chip: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 11px",
    borderRadius: 999,
    fontSize: 11.5,
    fontWeight: 700,
    textDecoration: "none",
    border: `1px solid ${C.line2}`,
    background: C.strip,
    color: C.mute,
    whiteSpace: "nowrap",
  };

  return (
    <>
      <style>{`
        .ks-bar{position:fixed;left:0;right:0;bottom:0;z-index:800;
          background:linear-gradient(180deg,rgba(22,14,51,.97),rgba(8,4,26,.99));
          border-top:1px solid ${C.line2};backdrop-filter:blur(12px);
          box-shadow:0 -14px 40px rgba(0,0,0,.55);
          font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:${C.ink}}
        .ks-b{transition:transform .14s ease,box-shadow .14s ease,background .14s ease,border-color .14s ease}
        .ks-b:hover{transform:translateY(-1px)}
        .ks-b:active{transform:translateY(0)}
        .ks-b:focus-visible{outline:2px solid ${C.amber};outline-offset:2px}
        @keyframes ksLed{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.55)}50%{box-shadow:0 0 0 7px rgba(52,211,153,0)}}
        @keyframes ksGlow{0%,100%{box-shadow:0 8px 26px rgba(244,114,182,.34)}50%{box-shadow:0 8px 34px rgba(255,176,32,.55)}}
        @media print{.ks-bar{display:none!important}}
      `}</style>

      <div className="ks-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "9px 14px" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, fontWeight: 900, letterSpacing: 0.4 }}>
            <span
              style={{
                width: 9, height: 9, borderRadius: 9, background: led,
                animation: status === "on" ? "ksLed 2.4s infinite" : undefined,
              }}
            />
            {status === "on" ? "SINKRON AKTIF" : status === "off" ? "TERPUTUS" : "MEMERIKSA…"}
          </span>

          {!narrow && (
            <span
              title={sheet}
              style={{
                fontSize: 11, color: C.dim, maxWidth: 250,
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}
            >
              {sheet || "Google Sheet"}
              {jumlah != null ? ` · ${jumlah} baris` : ""}
            </span>
          )}

          {!narrow && (
            <span style={{ display: "flex", gap: 6, marginLeft: 6 }}>
              {PINTAS.map((p) => (
                <Link
                  key={p.href}
                  href={p.href}
                  className="ks-b"
                  style={{
                    ...chip,
                    background: pathname === p.href ? C.desk : C.strip,
                    borderColor: pathname === p.href ? C.violet : C.line2,
                    color: pathname === p.href ? C.ink : C.mute,
                  }}
                >
                  <span>{p.ikon}</span>
                  {p.label}
                </Link>
              ))}
            </span>
          )}

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            <button
              className="ks-b"
              onClick={() => void periksa()}
              aria-label="Periksa ulang koneksi Google Sheet"
              style={{
                padding: "6px 10px", borderRadius: 999, fontSize: 11.5, fontWeight: 700,
                background: C.strip, border: `1px solid ${C.line2}`, color: C.mute, cursor: "pointer",
              }}
            >
              🔌 Uji
            </button>

            {!narrow && (
              <span style={{ fontSize: 10, color: C.dim, letterSpacing: 0.5 }}>{REV}</span>
            )}

            <Link
              href="/konsol"
              className="ks-b"
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "10px 18px", borderRadius: 999, textDecoration: "none",
                fontWeight: 900, fontSize: 13, letterSpacing: 0.3, color: "#2b1400",
                background: diKonsol
                  ? `linear-gradient(100deg,${C.green},#a3e635)`
                  : `linear-gradient(100deg,${C.amber},${C.magenta} 62%,${C.violet})`,
                animation: diKonsol ? undefined : "ksGlow 2.6s infinite",
              }}
            >
              🎚️ {diKonsol ? "KONSOL SEDANG TERBUKA" : "BUKA KONSOL EDIT & SINKRON"}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}