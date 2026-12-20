-- 016_fix_rls_and_roles.sql
-- 1. Stops RLS recursion ("stack depth limit exceeded") on profiles lookups.
-- 2. Stops users from giving themselves an admin role.
-- 3. Applies the notices access rules to the notices_with_stats view.
-- Runs as one transaction: if any statement fails, nothing changes.

BEGIN;

-- 1. These helpers read profiles from inside profiles' own policies, so they
--    must bypass RLS. They only ever return the caller's own values.
CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS TEXT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.auth_department()
RETURNS UUID LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT department_id FROM public.profiles WHERE id = auth.uid()
$$;

-- 2a. Sign-up metadata is chosen by the person signing up, so never trust a
--     role from it. The admin-create-user functions set the role afterwards.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'student'
  );
  RETURN NEW;
END;
$$;

-- 2b. Users may edit their own profile, but not these columns. Server-side
--     calls (service role, SQL editor) have no auth.uid() and are allowed.
CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND public.auth_role() IS DISTINCT FROM 'super_admin'
     AND (NEW.id, NEW.email, NEW.role, NEW.department_id, NEW.year, NEW.is_active)
         IS DISTINCT FROM
         (OLD.id, OLD.email, OLD.role, OLD.department_id, OLD.year, OLD.is_active)
  THEN
    RAISE EXCEPTION 'Only a super admin can change these profile fields';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_columns ON public.profiles;
CREATE TRIGGER protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_columns();

-- 3. The view runs with its owner's rights, so it skipped the notices policies
--    and exposed drafts. Same columns as 013, with the 012 rules as a filter.
CREATE OR REPLACE VIEW public.notices_with_stats AS
SELECT
  n.*,
  c.name  AS category_name,
  c.color AS category_color,
  c.bg_color AS category_bg_color,
  p.full_name AS author_name,
  d.name AS department_name,
  COUNT(DISTINCT nr.user_id)  AS read_count,
  COUNT(DISTINCT a.user_id)   AS ack_count,
  COUNT(DISTINCT att.id)      AS attachment_count
FROM public.notices n
LEFT JOIN public.categories c           ON c.id = n.category_id
LEFT JOIN public.profiles p             ON p.id = n.created_by
LEFT JOIN public.departments d          ON d.id = n.department_id
LEFT JOIN public.notice_reads nr        ON nr.notice_id = n.id
LEFT JOIN public.acknowledgments a      ON a.notice_id = n.id
LEFT JOIN public.notice_attachments att ON att.notice_id = n.id
WHERE
  auth.role() = 'service_role'
  OR public.auth_role() = 'super_admin'
  OR (public.auth_role() = 'dept_admin' AND n.department_id = public.auth_department())
  OR (
    public.auth_role() = 'student'
    AND n.status = 'published'
    AND (n.expires_at IS NULL OR n.expires_at > now())
  )
GROUP BY n.id, c.name, c.color, c.bg_color, p.full_name, d.name;

COMMIT;
