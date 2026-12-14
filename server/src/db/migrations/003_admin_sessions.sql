-- Admin sessions, stored by express-session + connect-pg-simple. Kept as a
-- versioned migration (instead of the library's createTableIfMissing) so the
-- schema only ever changes through migrations.

CREATE TABLE IF NOT EXISTS session (
  sid varchar NOT NULL,
  sess json NOT NULL,
  expire timestamp(6) NOT NULL,
  CONSTRAINT session_pkey PRIMARY KEY (sid)
);

-- Lets the store prune expired rows cheaply.
CREATE INDEX IF NOT EXISTS session_expire_idx ON session (expire);
