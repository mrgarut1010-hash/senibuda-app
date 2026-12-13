import { google } from 'googleapis';

// ===== KONFIGURASI =====
export const SPREADSHEET_ID = '1vjyYUugMYZUImf0VVTl4GWyZCobqtd8wcLn0XQtIJWc';
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];
const LOG_SHEET = 'Log_Audit';

let cachedAuth: any = null;

function getCredentials(): any {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON belum diset di Vercel');
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(raw.replace(/\\n/g, '\n'));
  }
}

async function getAuth() {
  if (cachedAuth) return cachedAuth;
  const credentials = getCredentials();
  const authClient = new google.auth.GoogleAuth();
    authClient.fromJSON(credentials);
    cachedAuth = authClient;
  return cachedAuth;
}

export async function getSheets() {
  const auth = await getAuth();
  return google.sheets({ version: 'v4', auth });
}

// ===== BACA =====
export async function bacaRange(sheetName: string, range: string): Promise<any[][]> {
  const sheets = await getSheets();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!${range}`,
  });
  return res.data.values || [];
}

export async function bacaFormula(sheetName: string, range: string): Promise<any[][]> {
  const sheets = await getSheets();
  const res = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
    ranges: [`${sheetName}!${range}`],
    includeGridData: true,
  });
  const sheet = res.data.sheets?.[0];
  const data = sheet?.data?.[0]?.rowData;
  if (!data) return [];
  return data.map((row: any) =>
    (row.values || []).map((cell: any) => {
      if (cell.formula) return cell.formula;
      if (cell.effectiveValue) {
        const v = cell.effectiveValue;
        if (v.stringValue !== undefined) return v.stringValue;
        if (v.numberValue !== undefined) return v.numberValue;
        if (v.boolValue !== undefined) return v.boolValue;
      }
      return '';
    })
  );
}

export const getFormula = bacaFormula;

// ===== TULIS =====
export async function tulisRange(sheetName: string, range: string, values: any[][]) {
  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!${range}`,
    valueInputOption: 'RAW',
    requestBody: { values },
  });
}

export async function tulisCell(sheetName: string, cell: string, value: any) {
  await tulisRange(sheetName, cell, [[value]]);
}

export async function tambahBaris(sheetName: string, values: any[]) {
  const sheets = await getSheets();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: sheetName,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [values] },
  });
}

// ===== LOG =====
export async function catatLog(...args: any[]) {
  const waktu = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
  try {
    const action = args[0] ?? '';
    const detail = args.slice(1).map((a: any) => String(a ?? '')).join(' | ');
    await tambahBaris(LOG_SHEET, [waktu, action, detail]);
  } catch (e) {
    console.warn('Gagal menulis log:', (e as Error).message);
  }
}

// ===== DAFTAR SHEET =====
export async function getSheetNames(): Promise<string[]> {
  const sheets = await getSheets();
  const res = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  return (res.data.sheets || []).map((s: any) => s.properties?.title || '').filter(Boolean);
}