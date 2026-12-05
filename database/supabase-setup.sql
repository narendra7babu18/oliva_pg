CREATE TABLE IF NOT EXISTS roles (
  id SMALLINT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

INSERT INTO roles (id, name) VALUES
  (1, 'resident'),
  (2, 'supervisor'),
  (3, 'owner'),
  (4, 'administrator')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  role_id SMALLINT NOT NULL REFERENCES roles(id),
  username TEXT UNIQUE,
  display_name TEXT,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT,
  password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS buildings (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  floors SMALLINT NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY,
  building_id UUID NOT NULL REFERENCES buildings(id),
  floor_number SMALLINT NOT NULL,
  room_number TEXT NOT NULL,
  sharing SMALLINT NOT NULL CHECK (sharing IN (1, 2, 3)),
  ac_type TEXT NOT NULL CHECK (ac_type IN ('AC', 'Non-AC')),
  monthly_rent NUMERIC(10,2) NOT NULL CHECK (monthly_rent > 0),
  UNIQUE (building_id, room_number)
);

CREATE TABLE IF NOT EXISTS beds (
  id UUID PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES rooms(id),
  bed_number TEXT NOT NULL,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (room_id, bed_number)
);

CREATE TABLE IF NOT EXISTS resident_profiles (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  full_name TEXT NOT NULL,
  age SMALLINT,
  native_location TEXT,
  photo_url TEXT
);

CREATE TABLE IF NOT EXISTS joining_applications (
  id UUID PRIMARY KEY,
  resident_id UUID REFERENCES users(id),
  room_id UUID REFERENCES rooms(id),
  bed_id UUID REFERENCES beds(id),
  status TEXT NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY,
  resident_id UUID NOT NULL REFERENCES users(id),
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'Submitted',
  proof_url TEXT,
  verified_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY,
  resident_id UUID NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS account_recovery_codes (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

UPDATE users
SET username = COALESCE(email, phone, id::TEXT)
WHERE username IS NULL;

UPDATE users u
SET display_name = COALESCE(
  (SELECT full_name FROM resident_profiles p WHERE p.user_id = u.id),
  u.username,
  u.email,
  u.phone,
  u.id::TEXT
)
WHERE display_name IS NULL;

UPDATE users
SET status = 'inactive', password_hash = 'disabled-account-no-login'
WHERE password_hash IS NULL;

ALTER TABLE users ALTER COLUMN username SET NOT NULL;
ALTER TABLE users ALTER COLUMN display_name SET NOT NULL;
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (username);

CREATE OR REPLACE FUNCTION enforce_management_account_limits()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_count INTEGER;
  account_limit INTEGER;
BEGIN
  IF NEW.status <> 'active' OR NEW.role_id NOT IN (2, 3) THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('oliva-account-role-limits'));
  account_limit := CASE NEW.role_id WHEN 2 THEN 5 WHEN 3 THEN 2 END;
  SELECT COUNT(*) INTO account_count
  FROM users
  WHERE role_id = NEW.role_id
    AND status = 'active'
    AND id <> NEW.id;

  IF account_count >= account_limit THEN
    RAISE EXCEPTION 'active role account limit reached'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_management_account_limit ON users;
CREATE TRIGGER users_management_account_limit
BEFORE INSERT OR UPDATE OF role_id, status ON users
FOR EACH ROW EXECUTE FUNCTION enforce_management_account_limits();

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOR table_name IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END;
$$;
