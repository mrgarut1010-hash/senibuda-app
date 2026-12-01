import { NextResponse } from "next/server";
import { getSheetNames } from "@/lib/sheet-names";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const semester = (url.searchParams.get("semester") as "ganjil" | "genap") || "ganjil";
  const sheets = getSheetNames(semester);
  
  try {
    const r = await fetch(
      `https://docs.google.com/spreadsheets/d/1vjyYUugMYZUImf0VVTl4GWyZCobqtd8wcLn0XQtIJWc/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheets.absensi)}`,
      { cache: "no-store" }
    );
    const text = await r.text();
    const jsonStr = text.substring(47).slice(0, -2);
    const json = JSON.parse(jsonStr);
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal membaca absensi" }, { status: 500 });
  }
}
