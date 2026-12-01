"use client";

import React, { useEffect, useState } from "react";

const STORAGE_KEY = "konsol-write-pin";
const PIN_HEADER = "x-write-pin";

export default function PinGate({ onUnlocked }: { onUnlocked: (pin: string | null) => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [terbuka, setTerbuka] = useState(false);

  useEffect(() => {
    const cached = window.localStorage.getItem(STORAGE_KEY);
    if (!cached) return;
    void fetch("/api/ping-pin", { method: "POST", headers: { [PIN_HEADER]: cached } })
      .then((r) => {
        if (r.ok) { setTerbuka(true); onUnlocked(cached); }
        else window.localStorage.removeItem(STORAGE_KEY);
      });
  }, [onUnlocked]);

  const buka = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      const r = await fetch("/api/ping-pin", { method: "POST", headers: { [PIN_HEADER]: pin } });
      if (r.ok) {
        window.localStorage.setItem(STORAGE_KEY, pin);
        setTerbuka(true); onUnlocked(pin);
      } else {
        setErr("PIN salah. Coba lagi.");
      }
    } catch {
      setErr("Gagal menghubungi server.");
    } finally {
      setBusy(false);
    }
  };

  const kunci = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setTerbuka(false); setPin(""); onUnlocked(null);
  };

  const base: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px",
    borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#c0b5e4",
    background: "#1d1442", border: `1px solid ${err ? "#ff5d6c" : "#412f86"}`,
  };

  if (terbuka) {
    return (
      <button onClick={kunci} title="Kunci kembali" style={{ ...base, cursor: "pointer", color: "#34d399" }}>
        🔓 PIN aktif · kunci
      </button>
    );
  }

  return (
    <form onSubmit={buka} style={base}>
      <span>🔒</span>
      <input
        type="password" inputMode="numeric" autoComplete="off" value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
        placeholder="PIN" aria-label="PIN tulis"
        style={{
          width: 64, background: "#08041a", border: "1px solid #412f86", color: "#f7f3ff",
          borderRadius: 6, padding: "4px 8px", fontSize: 13, fontWeight: 800, letterSpacing: 2, textAlign: "center",
        }}
      />
      <button type="submit" disabled={busy || pin.length < 3}
        style={{
          border: 0, borderRadius: 6, padding: "4px 10px", fontSize: 11, fontWeight: 900, cursor: "pointer",
          background: pin.length >= 3 ? "#34d399" : "#412f86", color: pin.length >= 3 ? "#042b1c" : "#8a7db8",
        }}>
        {busy ? "…" : "BUKA"}
      </button>
      {err ? <span style={{ color: "#ff5d6c", fontSize: 11 }}>{err}</span> : null}
    </form>
  );
}
