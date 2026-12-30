import { NextResponse } from "next/server";
import { waitlistStats } from "@/lib/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await waitlistStats();
    return NextResponse.json(stats, {
      headers: { "cache-control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Stats are unavailable." }, { status: 500 });
  }
}
