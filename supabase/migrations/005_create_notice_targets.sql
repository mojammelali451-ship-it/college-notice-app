-- 005_create_notice_targets.sql
CREATE TABLE notice_targets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id     UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  target_type   TEXT NOT NULL CHECK (target_type IN ('all', 'department', 'year', 'faculty')),
  department_id UUID REFERENCES departments(id),
  year          INTEGER CHECK (year IN (1, 2, 3, 4))
);

CREATE INDEX idx_targets_notice ON notice_targets(notice_id);
CREATE INDEX idx_targets_dept_year ON notice_targets(department_id, year);
