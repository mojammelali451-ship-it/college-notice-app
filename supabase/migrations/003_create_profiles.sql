-- 003_create_profiles.sql
CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           TEXT NOT NULL UNIQUE,
  full_name       TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('super_admin', 'dept_admin', 'student')),
  department_id   UUID REFERENCES departments(id) ON DELETE SET NULL,
  year            INTEGER CHECK (year IN (1, 2, 3, 4)),
  is_first_login  BOOLEAN DEFAULT true,
  is_active       BOOLEAN DEFAULT true,
  notif_in_app    BOOLEAN DEFAULT true,
  notif_email     BOOLEAN DEFAULT true,
  notif_email_frequency TEXT DEFAULT 'immediate' CHECK (notif_email_frequency IN ('immediate', 'daily')),
  notif_push      BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_department ON profiles(department_id);

-- Auto-create profile on auth.users insert.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role, department_id, year)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
    NULLIF(NEW.raw_user_meta_data->>'department_id','')::uuid,
    NULLIF(NEW.raw_user_meta_data->>'year','')::int
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
