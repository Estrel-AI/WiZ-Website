-- ============================================================================
-- plans: drop the UNIQUE key on plan_code (uk_plans_plan_code)
--
-- WHY: deleting a pricing card is a SOFT delete — upsertPlan/deletePlan in
-- src/lib/admin-plans.ts only set is_active = 0 and keep the row. The unique
-- key is global, so a deleted card keeps reserving its plan_code forever.
-- Creating a new card with the same plan code (or with no plan code at all,
-- which saves as '') then fails with:
--
--   Duplicate entry '...' for key 'uk_plans_plan_code'
--
-- Duplicate handling now lives in the application (upsertPlan) and only
-- compares plans WHERE is_active = 1, so soft-deleted cards never block a
-- new save. A plain index keeps lookups fast.
--
-- SAFE TO RE-RUN: the DROP only executes while the key still exists, and the
-- ADD INDEX is skipped by the runner when the index already exists.
-- ============================================================================

SET @drop_plan_code_unique := (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE plans DROP INDEX uk_plans_plan_code',
    'SELECT 1 AS noop')
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'plans'
    AND INDEX_NAME = 'uk_plans_plan_code'
);

PREPARE drop_plan_code_unique FROM @drop_plan_code_unique;
EXECUTE drop_plan_code_unique;
DEALLOCATE PREPARE drop_plan_code_unique;

ALTER TABLE plans ADD INDEX idx_plans_plan_code (plan_code);

-- VERIFY — expect idx_plans_plan_code (NON_UNIQUE = 1) and NO uk_plans_plan_code.
SELECT INDEX_NAME, NON_UNIQUE, COLUMN_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'plans'
ORDER BY INDEX_NAME, SEQ_IN_INDEX;
