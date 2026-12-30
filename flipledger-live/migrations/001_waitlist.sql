CREATE TABLE IF NOT EXISTS waitlist_signups (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  marketplaces text NOT NULL DEFAULT '[]',
  founding_member boolean NOT NULL DEFAULT false,
  download_token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS waitlist_signups_created_at_idx
  ON waitlist_signups (created_at DESC);
