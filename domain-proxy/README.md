# FlipLedger custom domain

This Cloudflare Worker serves the live FlipLedger app on your own domain. The app and its waitlist database stay where they are.

1. Add your domain to a Cloudflare account.
2. In `wrangler.toml`, uncomment `routes` and put in your domain.
3. From this folder, run `npx wrangler deploy`.
4. Run `npx wrangler secret put FLIPLEDGER_PROXY_TOKEN` and enter the same token the FlipLedger app uses. This lets the signup rate limit tell visitors apart.
