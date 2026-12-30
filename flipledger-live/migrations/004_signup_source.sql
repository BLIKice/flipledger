-- Where each signup came from: a small known set, or 'direct' / 'other'.
ALTER TABLE waitlist_signups
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'direct';
