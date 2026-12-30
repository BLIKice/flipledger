import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { WAITLIST_MARKETPLACES, type WaitlistMarketplaceId } from "./profit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED = new Set<string>(WAITLIST_MARKETPLACES.map((m) => m.id));
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 8;

const hits = globalThis as unknown as { waitlistHits?: Map<string, number[]> };

// Signup sources the stats report by name. Anything else becomes "other",
// and a visit with no tag becomes "direct".
export const SIGNUP_SOURCES = [
  "reddit",
  "facebook",
  "x",
  "instagram",
  "tiktok",
  "youtube",
  "discord",
  "craigslist",
  "offerup",
] as const;
const SOURCE_ALIASES: Record<string, string> = {
  twitter: "x",
  "x.com": "x",
  fb: "facebook",
  ig: "instagram",
  yt: "youtube",
};

export function normalizeSource(value: unknown): string {
  if (typeof value !== "string") return "direct";
  const raw = value.trim().toLowerCase().slice(0, 40);
  if (raw === "") return "direct";
  const mapped = SOURCE_ALIASES[raw] ?? raw;
  return (SIGNUP_SOURCES as readonly string[]).includes(mapped) ? mapped : "other";
}

export type WaitlistInput = {
  email: string;
  marketplaces: WaitlistMarketplaceId[];
  foundingMember: boolean;
  source: string;
  website?: string;
};

export type WaitlistResult =
  | { ok: true; token: string }
  | { ok: false; status: number; error: string };

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

// The custom-domain proxy forwards each visitor's address with a shared token.
function proxiedClientIp(request: Request): string {
  const expected = process.env.FLIPLEDGER_PROXY_TOKEN?.trim() ?? "";
  const sent = request.headers.get("x-flipledger-proxy") ?? "";
  if (expected === "" || sent === "" || !timingSafeEqual(digest(sent), digest(expected))) {
    return "";
  }
  return request.headers.get("x-flipledger-client-ip")?.trim() ?? "";
}

// Hosting sets x-vercel-forwarded-for / x-real-ip itself and overwrites any
// x-forwarded-for a caller sends, so those are the trustworthy values. A caller
// can still spoof them only by reaching the app through a path that sets them.
function platformClientIp(request: Request): string {
  for (const name of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
    const value = request.headers.get(name)?.split(",")[0]?.trim() ?? "";
    if (value !== "") return value;
  }
  return "";
}

export function clientKey(request: Request, forwardedVisitor = ""): string {
  const proxied = proxiedClientIp(request);
  if (proxied !== "") return proxied.slice(0, 80);
  if (forwardedVisitor !== "") return `proxy:${forwardedVisitor}`.slice(0, 80);
  return (platformClientIp(request) || "unknown").slice(0, 80);
}

export function rateLimit(key: string): boolean {
  hits.waitlistHits ??= new Map();
  const now = Date.now();
  const recent = (hits.waitlistHits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.waitlistHits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.waitlistHits.set(key, recent);
  return true;
}

export function parseWaitlistBody(
  body: unknown,
): Extract<WaitlistResult, { ok: false }> | WaitlistInput {
  if (!body || typeof body !== "object") {
    return { ok: false, status: 400, error: "Send a JSON body with your email." };
  }
  const data = body as Record<string, unknown>;
  if (typeof data.website === "string" && data.website.trim() !== "") {
    return { ok: false, status: 400, error: "Could not save this signup." };
  }
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { ok: false, status: 400, error: "Enter a valid email address." };
  }
  const rawMarkets = Array.isArray(data.marketplaces) ? data.marketplaces : [];
  const marketplaces = [
    ...new Set(
      rawMarkets
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim().toLowerCase())
        .filter((item): item is WaitlistMarketplaceId => ALLOWED.has(item)),
    ),
  ];
  const foundingMember = data.foundingMember === true;
  const source = normalizeSource(data.source);
  return { email, marketplaces, foundingMember, source };
}

export async function saveSignup(input: WaitlistInput): Promise<string> {
  const token = randomBytes(24).toString("hex");
  const existing = await sql<{ download_token: string }>(
    "select download_token from waitlist_signups where email = $1",
    [input.email],
  );
  if (existing[0]) {
    await sql(
      `update waitlist_signups
       set marketplaces = $2,
           founding_member = founding_member or $3,
           download_token = $4,
           source = case when source = 'direct' then $5 else source end,
           updated_at = now()
       where email = $1`,
      [input.email, JSON.stringify(input.marketplaces), input.foundingMember, token, input.source],
    );
    return token;
  }
  await sql(
    `insert into waitlist_signups (id, email, marketplaces, founding_member, download_token, source)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      randomUUID(),
      input.email,
      JSON.stringify(input.marketplaces),
      input.foundingMember,
      token,
      input.source,
    ],
  );
  return token;
}

export async function tokenIsValid(token: string): Promise<boolean> {
  if (!/^[a-f0-9]{48}$/.test(token)) return false;
  const rows = await sql<{ id: string }>(
    "select id from waitlist_signups where download_token = $1",
    [token],
  );
  return rows.length > 0;
}

export async function waitlistStats() {
  const totals = await sql<{ total: string; founding: string }>(
    `select
       count(*)::text as total,
       count(*) filter (where founding_member)::text as founding
     from waitlist_signups`,
  );
  const rows = await sql<{ marketplaces: string }>("select marketplaces from waitlist_signups");
  const marketplaces: Record<string, number> = {
    ebay: 0,
    facebook: 0,
    mercari: 0,
    poshmark: 0,
    local: 0,
  };
  for (const row of rows) {
    let parsed: unknown = [];
    try {
      parsed = JSON.parse(row.marketplaces);
    } catch {
      parsed = [];
    }
    if (!Array.isArray(parsed)) continue;
    for (const item of parsed) {
      if (typeof item === "string" && item in marketplaces) {
        marketplaces[item] += 1;
      }
    }
  }
  const sourceRows = await sql<{ source: string; n: string }>(
    "select source, count(*)::text as n from waitlist_signups group by source",
  );
  const sources: Record<string, number> = { direct: 0, other: 0 };
  for (const name of SIGNUP_SOURCES) sources[name] = 0;
  for (const row of sourceRows) {
    const key = row.source in sources ? row.source : "other";
    sources[key] += Number(row.n);
  }
  return {
    totalSignups: Number(totals[0]?.total ?? 0),
    foundingMemberInterest: Number(totals[0]?.founding ?? 0),
    marketplaces,
    sources,
  };
}
