-- 012_rls_policies.sql
-- Enable RLS on every table and define role-based access.

ALTER TABLE departments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories         ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices            ENABLE ROW LEVEL SECURITY;
ALTER TABLE notice_targets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE notice_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notice_reads       ENABLE ROW LEVEL SECURITY;
ALTER TABLE acknowledgments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks          ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Helper: current user's role
CREATE OR REPLACE FUNCTION auth_role()
RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION auth_department()
RETURNS UUID LANGUAGE SQL STABLE AS $$
  SELECT department_id FROM profiles WHERE id = auth.uid()
$$;

-- ---------- departments ----------
CREATE POLICY "departments_read_all_authenticated" ON departments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "departments_write_super_admin" ON departments
  FOR ALL USING (auth_role() = 'super_admin')
  WITH CHECK (auth_role() = 'super_admin');

-- ---------- categories ----------
CREATE POLICY "categories_read_all_authenticated" ON categories
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "categories_write_super_admin" ON categories
  FOR ALL USING (auth_role() = 'super_admin')
  WITH CHECK (auth_role() = 'super_admin');

-- ---------- profiles ----------
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_select_admin" ON profiles
  FOR SELECT USING (auth_role() = 'super_admin');

-- Dept admins can read profiles in their own department (for analytics)
CREATE POLICY "profiles_select_dept_admin" ON profiles
  FOR SELECT USING (
    auth_role() = 'dept_admin'
    AND department_id = auth_department()
  );

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles_update_super_admin" ON profiles
  FOR UPDATE USING (auth_role() = 'super_admin');

-- ---------- notices ----------
CREATE POLICY "notices_student_read" ON notices
  FOR SELECT USING (
    status = 'published'
    AND (expires_at IS NULL OR expires_at > now())
    AND auth_role() = 'student'
  );

CREATE POLICY "notices_dept_admin" ON notices
  FOR ALL USING (
    auth_role() = 'dept_admin'
    AND department_id = auth_department()
  )
  WITH CHECK (
    auth_role() = 'dept_admin'
    AND department_id = auth_department()
  );

CREATE POLICY "notices_super_admin" ON notices
  FOR ALL USING (auth_role() = 'super_admin')
  WITH CHECK (auth_role() = 'super_admin');

-- ---------- notice_targets ----------
CREATE POLICY "targets_read_authenticated" ON notice_targets
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "targets_write_admins" ON notice_targets
  FOR ALL USING (auth_role() IN ('super_admin', 'dept_admin'))
  WITH CHECK (auth_role() IN ('super_admin', 'dept_admin'));

-- ---------- notice_attachments ----------
CREATE POLICY "attachments_read_authenticated" ON notice_attachments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "attachments_write_admins" ON notice_attachments
  FOR ALL USING (auth_role() IN ('super_admin', 'dept_admin'))
  WITH CHECK (auth_role() IN ('super_admin', 'dept_admin'));

-- ---------- notice_reads ----------
CREATE POLICY "reads_own" ON notice_reads
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reads_admin_read" ON notice_reads
  FOR SELECT USING (auth_role() IN ('super_admin', 'dept_admin'));

-- ---------- acknowledgments ----------
CREATE POLICY "ack_own" ON acknowledgments
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ack_admin_read" ON acknowledgments
  FOR SELECT USING (auth_role() IN ('super_admin', 'dept_admin'));

-- ---------- bookmarks ----------
CREATE POLICY "bookmarks_own" ON bookmarks
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ---------- notifications ----------
CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ---------- push_subscriptions ----------
CREATE POLICY "push_subs_own" ON push_subscriptions
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
