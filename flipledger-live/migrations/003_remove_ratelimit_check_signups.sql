-- Remove the two signups used to verify per-visitor rate limiting on the live app.
DELETE FROM waitlist_signups
WHERE email IN (
  'flipledger-ratelimit-check-198.51.100.21@example.com',
  'flipledger-ratelimit-check-198.51.100.22@example.com'
);
