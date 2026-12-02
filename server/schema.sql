-- NEXA reservations schema. Idempotent: safe to run on every deploy.

CREATE TABLE IF NOT EXISTS missions (
  id          text PRIMARY KEY,
  tier        text        NOT NULL CHECK (tier IN ('horizon', 'zenith', 'apogee')),
  departs_at  timestamptz NOT NULL,
  returns_at  timestamptz NOT NULL,
  capacity    smallint    NOT NULL CHECK (capacity > 0),
  -- Seats held back for crew rotation / partners; lets the demo show scarcity.
  held        smallint    NOT NULL DEFAULT 0 CHECK (held >= 0),
  CHECK (returns_at > departs_at),
  CHECK (held <= capacity)
);

CREATE INDEX IF NOT EXISTS missions_departs_at_idx ON missions (departs_at);

CREATE TABLE IF NOT EXISTS reservations (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  reference        text        NOT NULL UNIQUE,
  mission_id       text        NOT NULL REFERENCES missions (id),
  cabin            text        NOT NULL CHECK (cabin IN ('berth', 'cupola', 'observatory')),
  guests           smallint    NOT NULL CHECK (guests BETWEEN 1 AND 3),
  first_name       text        NOT NULL,
  last_name        text        NOT NULL,
  email            text        NOT NULL,
  phone            text        NOT NULL,
  country          text        NOT NULL,
  birth_date       date        NOT NULL,
  notes            text        NOT NULL DEFAULT '',
  total_usd        bigint      NOT NULL CHECK (total_usd > 0),
  idempotency_key  text        UNIQUE,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reservations_mission_id_idx ON reservations (mission_id);
