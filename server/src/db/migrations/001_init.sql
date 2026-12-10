-- location uses geography(Point, 4326), not geometry: ST_DWithin then measures
-- meters on the WGS84 spheroid, the same system the map and the GPS use.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TYPE report_status AS ENUM ('pending', 'open', 'resolved', 'rejected', 'duplicate');
CREATE TYPE report_severity AS ENUM ('low', 'medium', 'high');

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description TEXT,
  address_text TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  severity report_severity NOT NULL,
  status report_status NOT NULL DEFAULT 'pending',
  duplicate_of UUID REFERENCES reports(id),
  reporter_name TEXT,
  reporter_contact TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  rejection_reason TEXT
);

CREATE INDEX reports_location_idx ON reports USING GIST (location);
CREATE INDEX reports_status_idx ON reports (status);

CREATE TABLE report_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  public_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'report',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE resolution_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  comment TEXT,
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
