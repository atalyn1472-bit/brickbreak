import { NextResponse } from 'next/server';

const APPS_SCRIPT_URL = process.env.NEXT_PUBLIC_GOOGLE_SHEET_WEBAPP_URL || process.env.NEXT_PUBLIC_SCRIPT_URL || "";

export async function POST(req: Request) {
  if (!APPS_SCRIPT_URL) return NextResponse.json({ success: false, error: "Missing APPS_SCRIPT_URL" });

  try {
    const data = await req.json();
    
    // text/plain 으로 보내야 Google Apps Script에서 CORS 프리플라이트(preflight) 문제 없이 수신할 수 있습니다.
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "text/plain" } 
    });
    
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST Leaderboard error:", err);
    return NextResponse.json({ success: false });
  }
}

export async function GET() {
  if (!APPS_SCRIPT_URL) return NextResponse.json({ top3: [] });

  try {
    const response = await fetch(APPS_SCRIPT_URL);
    const data = await response.json();
    return NextResponse.json(data);
  } catch(err) {
    console.error("GET Leaderboard error:", err);
    return NextResponse.json({ top3: [] });
  }
}
