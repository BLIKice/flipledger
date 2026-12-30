# FlipLedger custom domain

This Cloudflare Worker serves the live FlipLedger app on flipcogs.com. The app and its waitlist database stay where they are.

For each waitlist signup, the Worker adds the visitor's address, from Cloudflare's `cf-connecting-ip`, to the request as `?fl_ip=`. The app uses that only to apply its signup rate limit per visitor. Without it, every visitor arriving through this Worker would share one limit.

No secret is required. If the Worker has a `FLIPLEDGER_PROXY_TOKEN` secret that matches the app's, the Worker also sends the address in signed headers, and the app prefers those.

Deploy from this folder with `npx wrangler deploy`.
