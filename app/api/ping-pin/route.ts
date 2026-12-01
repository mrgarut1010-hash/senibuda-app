import { NextResponse } from "next/server";
import { pinAktif, pinBenar, PIN_HEADER } from "@/lib/auth-pin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!pinAktif()) return NextResponse.json({ ok: true, mode: "dev" });
  const pin = req.headers.get(PIN_HEADER);
  if (pinBenar(pin)) return NextResponse.json({ ok: true });
  return NextResponse.json({ error: "PIN salah" }, { status: 401 });
}