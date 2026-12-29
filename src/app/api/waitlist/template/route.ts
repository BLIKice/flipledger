import { NextResponse } from "next/server";
import { resellerTemplateCsv, TEMPLATE_FILENAME } from "@/lib/template";
import { tokenIsValid } from "@/lib/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  try {
    if (!(await tokenIsValid(token))) {
      return NextResponse.json(
        { error: "Join the waitlist to unlock the free template." },
        { status: 401 },
      );
    }
  } catch {
    return NextResponse.json({ error: "Could not unlock the template." }, { status: 500 });
  }

  return new NextResponse(resellerTemplateCsv(), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${TEMPLATE_FILENAME}"`,
      "cache-control": "no-store",
    },
  });
}
