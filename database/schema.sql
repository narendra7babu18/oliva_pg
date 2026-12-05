CREATE TABLE roles (id SMALLINT PRIMARY KEY, name TEXT UNIQUE NOT NULL);
INSERT INTO roles VALUES (1,'resident'),(2,'supervisor'),(3,'owner'),(4,'administrator');

CREATE TABLE users (
  id UUID PRIMARY KEY,
  role_id SMALLINT NOT NULL REFERENCES roles(id),
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE buildings (id UUID PRIMARY KEY, name TEXT NOT NULL, floors SMALLINT NOT NULL);
CREATE TABLE rooms (
  id UUID PRIMARY KEY, building_id UUID NOT NULL REFERENCES buildings(id),
  floor_number SMALLINT NOT NULL, room_number TEXT NOT NULL,
  sharing SMALLINT NOT NULL CHECK (sharing IN (1,2,3)),
  ac_type TEXT NOT NULL CHECK (ac_type IN ('AC','Non-AC')),
  monthly_rent NUMERIC(10,2) NOT NULL CHECK (monthly_rent > 0),
  UNIQUE(building_id, room_number)
);
CREATE TABLE beds (
  id UUID PRIMARY KEY, room_id UUID NOT NULL REFERENCES rooms(id),
  bed_number TEXT NOT NULL, available BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(room_id, bed_number)
);
CREATE TABLE resident_profiles (
  id UUID PRIMARY KEY, user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  full_name TEXT NOT NULL, age SMALLINT, native_location TEXT, photo_url TEXT
);
CREATE TABLE joining_applications (
  id UUID PRIMARY KEY, resident_id UUID REFERENCES users(id),
  room_id UUID REFERENCES rooms(id), bed_id UUID REFERENCES beds(id),
  status TEXT NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE payments (
  id UUID PRIMARY KEY, resident_id UUID NOT NULL REFERENCES users(id),
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0), status TEXT NOT NULL DEFAULT 'Submitted',
  proof_url TEXT, verified_by UUID REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE complaints (
  id UUID PRIMARY KEY, resident_id UUID NOT NULL REFERENCES users(id),
  category TEXT NOT NULL, description TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY, actor_id UUID REFERENCES users(id), action TEXT NOT NULL,
  entity_type TEXT NOT NULL, entity_id TEXT, metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE account_recovery_codes (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
