ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name TEXT;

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

ALTER TABLE users ALTER COLUMN username SET NOT NULL;
ALTER TABLE users ALTER COLUMN display_name SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (username);

UPDATE users
SET status = 'inactive', password_hash = 'disabled-account-no-login'
WHERE password_hash IS NULL;

ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;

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
