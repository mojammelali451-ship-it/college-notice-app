-- 013_views_and_functions.sql

-- View: notices joined with author / category / department + read & ack counts.
CREATE OR REPLACE VIEW notices_with_stats AS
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
FROM notices n
LEFT JOIN categories c           ON c.id = n.category_id
LEFT JOIN profiles p             ON p.id = n.created_by
LEFT JOIN departments d          ON d.id = n.department_id
LEFT JOIN notice_reads nr        ON nr.notice_id = n.id
LEFT JOIN acknowledgments a      ON a.notice_id = n.id
LEFT JOIN notice_attachments att ON att.notice_id = n.id
GROUP BY n.id, c.name, c.color, c.bg_color, p.full_name, d.name;

-- Function: personalized student feed (department + year + college-wide).
CREATE OR REPLACE FUNCTION get_student_feed(p_user_id UUID, p_limit INT DEFAULT 50, p_offset INT DEFAULT 0)
RETURNS SETOF notices_with_stats AS $$
DECLARE
  v_dept_id UUID;
  v_year INTEGER;
BEGIN
  SELECT department_id, year INTO v_dept_id, v_year
  FROM profiles WHERE id = p_user_id;

  RETURN QUERY
  SELECT DISTINCT ns.*
  FROM notices_with_stats ns
  INNER JOIN notice_targets nt ON nt.notice_id = ns.id
  WHERE
    ns.status = 'published'
    AND (ns.expires_at IS NULL OR ns.expires_at > now())
    AND (
      nt.target_type = 'all'
      OR (nt.target_type = 'department' AND nt.department_id = v_dept_id)
      OR (nt.target_type = 'year' AND nt.department_id = v_dept_id AND nt.year = v_year)
    )
  ORDER BY ns.is_pinned DESC, ns.published_at DESC NULLS LAST
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper: total students targeted by a notice (used to compute read %).
CREATE OR REPLACE FUNCTION notice_target_audience_count(p_notice_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  SELECT COUNT(DISTINCT p.id) INTO v_count
  FROM profiles p
  WHERE p.role = 'student'
    AND p.is_active = true
    AND EXISTS (
      SELECT 1 FROM notice_targets nt
      WHERE nt.notice_id = p_notice_id
        AND (
          nt.target_type = 'all'
          OR (nt.target_type = 'department' AND nt.department_id = p.department_id)
          OR (nt.target_type = 'year' AND nt.department_id = p.department_id AND nt.year = p.year)
        )
    );
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
