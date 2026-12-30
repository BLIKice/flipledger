// Serves FlipCogs on flipcogs.com while the app keeps running on its current host.

const UPSTREAM = "https://flipledger-8597.apps.grok.bot";
const VISITOR_PARAM = "fl_ip";

function rewrite(text, origin) {
  return text.split(UPSTREAM).join(origin);
}

// Keep a private copy of each accepted signup in the owner's own Cloudflare
// storage, so the owner can get the list without handling any secret.
async function keepSignup(env, rawBody) {
  if (!env.WAITLIST) return;
  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    return;
  }
  const email = typeof data?.email === "string" ? data.email.trim().toLowerCase() : "";
  if (!email || email.length > 254) return;
  const marketplaces = Array.isArray(data.marketplaces)
    ? data.marketplaces.filter((m) => typeof m === "string").slice(0, 10)
    : [];
  const source =
    typeof data.source === "string" && data.source.trim() !== ""
      ? data.source.trim().toLowerCase().slice(0, 40)
      : "direct";
  const existing = await env.WAITLIST.get(`signup:${email}`, "json");
  const record = {
    email,
    foundingMember: data.foundingMember === true || existing?.foundingMember === true,
    marketplaces,
    source: existing?.source && existing.source !== "direct" ? existing.source : source,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await env.WAITLIST.put(`signup:${email}`, JSON.stringify(record));
}

export default {
  async fetch(request, env, ctx) {
    const incoming = new URL(request.url);
    const target = new URL(incoming.pathname + incoming.search, UPSTREAM);
    if (target.origin !== UPSTREAM) {
      return new Response("Bad request", { status: 400 });
    }

    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("accept-encoding");
    headers.delete("x-flipledger-proxy");
    headers.delete("x-flipledger-client-ip");
    // Cloudflare sets cf-connecting-ip to the real visitor. The app host replaces
    // x-forwarded-for with this Worker's own address, so every visitor would share
    // one signup rate limit. Carry the visitor address in the query string, which
    // the host leaves alone; the app uses it only for that rate limit.
    const clientIp = (request.headers.get("cf-connecting-ip") ?? "").trim();
    target.searchParams.delete(VISITOR_PARAM);
    const isSignup = request.method === "POST" && incoming.pathname === "/api/waitlist";
    if (clientIp !== "" && isSignup) {
      target.searchParams.set(VISITOR_PARAM, clientIp);
      if (env.FLIPLEDGER_PROXY_TOKEN) {
        headers.set("x-flipledger-proxy", env.FLIPLEDGER_PROXY_TOKEN);
        headers.set("x-flipledger-client-ip", clientIp);
      }
    }

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const rawBody = hasBody ? await request.text() : undefined;
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: rawBody,
      redirect: "manual",
    });

    if (isSignup && upstream.ok && rawBody) {
      ctx.waitUntil(keepSignup(env, rawBody).catch(() => undefined));
    }

    const out = new Headers(upstream.headers);
    for (const name of ["location", "refresh", "link"]) {
      const value = out.get(name);
      if (value) out.set(name, rewrite(value, incoming.origin));
    }

    const type = out.get("content-type") ?? "";
    if (type.includes("text/html") && request.method !== "HEAD" && upstream.body) {
      const body = rewrite(await upstream.text(), incoming.origin);
      out.delete("content-length");
      out.delete("content-encoding");
      out.delete("etag");
      return new Response(body, { status: upstream.status, headers: out });
    }

    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
};
