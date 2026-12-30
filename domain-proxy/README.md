# FlipCogs custom domain

This Cloudflare Worker serves the live FlipCogs app on flipcogs.com and www.flipcogs.com. The app and its main waitlist database stay where they are.

What the Worker does:

- Passes every request, including the query string such as `?ref=reddit`, through to the app, and rewrites the app's own address to the visitor's domain in pages and redirects.
- For each waitlist signup, adds the visitor's address from Cloudflare's `cf-connecting-ip` as `?fl_ip=`, which the app uses only for its per-visitor signup rate limit.
- After the app accepts a signup, saves a private copy (email, Founding Member interest, marketplaces, source, timestamps) to the `flipcogs-waitlist` KV namespace in the owner's Cloudflare account. Nothing public can read it.

No secret is required.

Deploy from this folder with `npx wrangler deploy`.
