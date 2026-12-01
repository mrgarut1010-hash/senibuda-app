import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: "Konsol Konservatori — Seni Musik",
  description: "Sistem nilai, absensi, dan perangkat ajar Seni Musik Kelas IX SMPN Unggulan Sindang.",
  manifest: "/manifest.webmanifest",
  applicationName: "Konsol Konservatori",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Seni Musik",
  },
};

export const viewport: Viewport = {
  themeColor: "#120b26",
  width: "device-width",
  initialScale: 1,
};

const tautan: React.CSSProperties = {
  padding: "7px 12px",
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 700,
  textDecoration: "none",
  color: "#c0b5e4",
  background: "#1d1442",
  border: "1px solid #412f86",
  whiteSpace: "nowrap",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning className={inter.className}>
      <body suppressHydrationWarning style={{ margin: 0, padding: 0, minHeight: "100vh", paddingBottom: 62 }}>
        <style>{`
          @media print { .dock-bawah { display: none !important; } }
          @media (max-width: 700px) { .dock-opsional { display: none !important; } }
        `}</style>

        {children}

        <nav
          className="dock-bawah"
          aria-label="Navigasi utama"
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 60,
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            padding: "8px 12px",
            background: "linear-gradient(180deg, rgba(10,5,24,.97), rgba(8,4,26,.99))",
            borderTop: "1px solid #412f86",
            backdropFilter: "blur(10px)",
            fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          }}
        >
          <Link
            href="/sinkron"
            style={{
              padding: "10px 18px",
              borderRadius: 999,
              textDecoration: "none",
              fontWeight: 900,
              fontSize: 13,
              letterSpacing: 0.3,
              color: "#2b1400",
              background: "linear-gradient(100deg, #ffb020, #f472b6 62%, #a78bfa)",
              boxShadow: "0 8px 26px rgba(244,114,182,.34)",
              whiteSpace: "nowrap",
            }}
          >
            ✏️ EDIT & SINKRON NILAI
          </Link>

          <Link href="/" className="dock-opsional" style={tautan}>🏠 Dashboard</Link>
          <Link href="/rapor" className="dock-opsional" style={tautan}>📊 Rapor & Leger</Link>
          <Link href="/praktik" className="dock-opsional" style={tautan}>🎬 Praktik ASAS</Link>
          <Link href="/absensi" className="dock-opsional" style={tautan}>📋 Absensi</Link>
          <Link href="/log" className="dock-opsional" style={tautan}>📜 Log Audit</Link>
          <Link href="/perangkat-ajar" className="dock-opsional" style={tautan}>🎵 Perangkat Ajar</Link>
          <Link href="/modul" className="dock-opsional" style={tautan}>🎬 Modul Ajar</Link>

          <span style={{ marginLeft: "auto", fontSize: 10, color: "#8a7db8", letterSpacing: 0.5, whiteSpace: "nowrap" }}>
            v24.11-SINKRON
          </span>
        </nav>
      </body>
    </html>
  );
}

