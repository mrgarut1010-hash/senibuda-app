import { google } from 'googleapis';

// ===== KONFIGURASI =====
const SPREADSHEET_ID = '1vjyYUugMYZUImf0VVTl4GWyZCobqtd8wcLn0XQtIJWc';
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

let cachedAuth: any = null;

function getCredentials(): any {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON belum diset di Vercel');
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    // Fallback: perbaiki escape newline yang sering rusak saat paste
    return JSON.parse(raw.replace(/\\n/g, String.fromCharCode(10)));
  }
}

async function getAuth() {
  if (cachedAuth) return cachedAuth;
  const credentials = getCredentials();
  cachedAuth = new google.auth.GoogleAuth({ credentials, scopes: SCOPES });
  return cachedAuth;
}

export async function bacaRange(sheetName: string, range: string) {
  const auth = await getAuth();
  const sheets = google.sheets({ version: 'v4', auth });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!${range}`,
  });
  return res.data.values || [];
}

export async function tulisRange(sheetName: string, range: string, values: any[][]) {
  const auth = await getAuth();
  const sheets = google.sheets({ version: 'v4', auth });
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!${range}`,
    valueInputOption: 'RAW',
    requestBody: { values },
  });
}
