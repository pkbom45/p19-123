import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    google: { configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) },
    line: { configured: Boolean(process.env.NEXT_PUBLIC_LINE_CHANNEL_ID) },
  });
}
