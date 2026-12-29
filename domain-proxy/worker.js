// Serves FlipLedger on your own domain while the app keeps running on its current host.

const UPSTREAM = "https://flipledger-8597.apps.grok.bot";

function rewrite(text, origin) {
  return text.split(UPSTREAM).join(origin);
}

export default {
  async fetch(request, env) {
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
    const clientIp = request.headers.get("cf-connecting-ip");
    if (env.FLIPLEDGER_PROXY_TOKEN && clientIp) {
      headers.set("x-flipledger-proxy", env.FLIPLEDGER_PROXY_TOKEN);
      headers.set("x-flipledger-client-ip", clientIp);
    }

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
    });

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
