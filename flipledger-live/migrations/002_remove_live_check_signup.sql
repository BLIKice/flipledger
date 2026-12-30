-- Remove the one signup used to verify the published waitlist.
DELETE FROM waitlist_signups
WHERE email = 'flipledger-live-check-0aac@example.com';
