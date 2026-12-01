// app/rapor/CellEditor.tsx
"use client";
import { useState, useRef, useEffect } from "react";

interface Props {
  nilai: number | null;
  onSave: (nilaiBaru: number | null) => Promise<void>;
}

export default function CellEditor({ nilai, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string>(nilai == null ? "" : String(nilai));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const simpan = async () => {
    setSaving(true);
    setError(null);
    try {
      const angka = draft.trim() === "" ? null : Number(draft);
      if (angka !== null && (isNaN(angka) || angka < 0 || angka > 100)) {
        setError("Nilai harus 0–100");
        return;
      }
      await onSave(angka);
      setEditing(false);
    } catch (e: any) {
      setError(e.message || "Gagal simpan");
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <span
        onClick={() => { setDraft(nilai == null ? "" : String(nilai)); setEditing(true); }}
        style={{
          cursor: "pointer",
          padding: "2px 6px",
          borderRadius: 4,
          display: "inline-block",
          minWidth: 30,
          background: "#1b1236",
          border: "1px dashed #3a2f5e",
          color: nilai == null ? "#666" : "#f4f1ff",
        }}
        title="Klik untuk edit"
      >
        {nilai ?? "—"}
      </span>
    );
  }

  return (
    <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
      <input
        ref={inputRef}
        type="number"
        min={0}
        max={100}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") simpan();
          if (e.key === "Escape") setEditing(false);
        }}
        style={{
          width: 60,
          padding: "2px 6px",
          background: "#0d0719",
          border: "1px solid #ffb020",
          color: "#f4f1ff",
          borderRadius: 4,
          fontSize: 13,
        }}
      />
      <button
        onClick={simpan}
        disabled={saving}
        style={{
          background: "#34d399", color: "#0d0719",
          border: 0, padding: "2px 8px", borderRadius: 4,
          fontWeight: 700, cursor: saving ? "wait" : "pointer",
          fontSize: 12,
        }}
      >
        {saving ? "…" : "✓"}
      </button>
      <button
        onClick={() => setEditing(false)}
        style={{
          background: "transparent", color: "#999",
          border: 0, cursor: "pointer", fontSize: 14,
        }}
      >
        ✕
      </button>
      {error && (
        <span style={{ color: "#ff6b6b", fontSize: 11 }}>{error}</span>
      )}
    </span>
  );
}