-- Remove only the signups used to verify the live FlipCogs update.
DELETE FROM waitlist_signups
WHERE email IN (
  'kv-check@example.com',
  'flipcogs-check-reddit@example.com',
  'flipcogs-check-fb@example.com',
  'flipcogs-check-x@example.com'
);
