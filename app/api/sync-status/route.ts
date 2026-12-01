import { NextResponse } from "next/server";
import { getSheets, SPREADSHEET_ID } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await getSheets();
    const res = await s.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
      fields: "properties.title,sheets.properties.title",
    });
    return NextResponse.json({ ok: true, ...res.data });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}