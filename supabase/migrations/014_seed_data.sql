-- 014_seed_data.sql
INSERT INTO departments (name) VALUES
  ('Computer Science'), ('Commerce'), ('Arts'), ('Science'), ('Management')
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (name, color, bg_color) VALUES
  ('Exam',      '#7C3AED', '#F5F3FF'),
  ('Result',    '#0891B2', '#ECFEFF'),
  ('Holiday',   '#16A34A', '#F0FDF4'),
  ('Fee',       '#DC2626', '#FEF2F2'),
  ('Event',     '#EA580C', '#FFF7ED'),
  ('Placement', '#1D4ED8', '#EFF6FF'),
  ('General',   '#64748B', '#F8FAFC')
ON CONFLICT (name) DO NOTHING;

-- NOTE: super admin account must be created via Supabase Auth (Dashboard or
-- supabase.auth.admin.createUser) then the profile.role updated to 'super_admin'.
