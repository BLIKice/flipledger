import { NextResponse } from "next/server";
import {
  clientKey,
  parseWaitlistBody,
  rateLimit,
  saveSignup,
} from "@/lib/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 4096;

// The custom-domain proxy adds the visitor address as ?fl_ip=. Only a plain IP
// is accepted, and it is used for nothing except the signup rate limit.
function forwardedVisitor(request: Request): string {
  const value = new URL(request.url).searchParams.get("fl_ip")?.trim() ?? "";
  return /^[0-9a-fA-F:.]{3,45}$/.test(value) ? value : "";
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_BODY) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }
  if (!rateLimit(clientKey(request, forwardedVisitor(request)))) {
    return NextResponse.json(
      { error: "Too many signups from this network. Try again in a few minutes." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Send a JSON body with your email." }, { status: 400 });
  }

  const parsed = parseWaitlistBody(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  try {
    const token = await saveSignup(parsed);
    return NextResponse.json(
      { ok: true, downloadUrl: `/api/waitlist/template?token=${token}` },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Could not save this signup. Try again." }, { status: 500 });
  }
}
