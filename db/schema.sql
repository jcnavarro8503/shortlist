-- btree_gist lets the exclusion constraint below compare plain text columns.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS recruiters (
  id   text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id   text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE IF NOT EXISTS openings (
  id        text PRIMARY KEY,
  client_id text NOT NULL REFERENCES clients,
  title     text NOT NULL,
  status    text NOT NULL CHECK (status IN ('open', 'closed')),
  UNIQUE (id, client_id)
);

CREATE TABLE IF NOT EXISTS candidates (
  id      text PRIMARY KEY,
  name    text NOT NULL,
  role    text NOT NULL,
  summary text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS applications (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id text NOT NULL REFERENCES candidates,
  opening_id   text NOT NULL,
  client_id    text NOT NULL,
  status       text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'presented', 'withdrawn')),
  created_by   text REFERENCES recruiters,
  updated_by   text REFERENCES recruiters,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),

  -- client_id is copied from the opening so the constraint below can use it.
  -- This key keeps the copy honest.
  FOREIGN KEY (opening_id, client_id) REFERENCES openings (id, client_id),

  -- Rule 3: a candidate can't be presented to two different clients.
  CONSTRAINT one_client_at_a_time
    EXCLUDE USING gist (candidate_id WITH =, client_id WITH <>)
    WHERE (status = 'presented')
);

-- Rule 2: one active application per candidate and opening.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_per_opening
  ON applications (candidate_id, opening_id)
  WHERE status <> 'withdrawn';
