-- ============================================================================
-- plans table — sync with what the application expects
--
-- SAFE TO RE-RUN. The ALTER statements report ERROR 1060 (Duplicate column
-- name) if the column already exists — that is expected and harmless.
-- The UPDATE statements are guarded with WHERE clauses, so re-running them
-- changes nothing the second time.
--
-- Run the PRE-CHECK first to see which columns you already have.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PRE-CHECK — run this first
-- ---------------------------------------------------------------------------
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'plans'
ORDER BY ORDINAL_POSITION;


-- ---------------------------------------------------------------------------
-- 1) Pricing card columns (this change)
-- ---------------------------------------------------------------------------
ALTER TABLE plans
  ADD COLUMN card_type ENUM('developer','business','enterprise_custom')
    NOT NULL DEFAULT 'developer' AFTER id;

ALTER TABLE plans
  ADD COLUMN monthly_plan_code VARCHAR(120) NULL AFTER card_type;

ALTER TABLE plans
  ADD COLUMN annual_plan_code VARCHAR(120) NULL AFTER monthly_plan_code;

ALTER TABLE plans
  ADD COLUMN display_order INT UNSIGNED NOT NULL DEFAULT 0 AFTER annual_plan_code;


-- ---------------------------------------------------------------------------
-- 2) Account-type flags
--
-- REQUIRED: admin-plans.ts selects/updates these on every query
-- (listPlans, getPlanRegistrationDefaults, upsertPlan). Without them the
-- whole pricing page returns "Unknown column 'is_developer'".
--
-- NOTE: no migration in this repo ever creates them — they exist in the local
-- dev database only. If the PRE-CHECK shows them already, skip these.
-- ---------------------------------------------------------------------------
ALTER TABLE plans
  ADD COLUMN is_developer TINYINT(1) NOT NULL DEFAULT 0 AFTER plan_code;

ALTER TABLE plans
  ADD COLUMN is_business TINYINT(1) NOT NULL DEFAULT 0 AFTER is_developer;


-- ---------------------------------------------------------------------------
-- 3) Backfill card_type (idempotent)
--
-- Order matters: card_type is inferred FIRST, then the account-type flags are
-- derived FROM card_type. Doing it the other way round would flag every row
-- as developer, because both columns default to 0/'developer'.
--
-- Uses is_business when that column already held data, otherwise falls back
-- to a plan_code pattern match.
-- ---------------------------------------------------------------------------
UPDATE plans
   SET card_type = 'business'
 WHERE is_business = 1
   AND card_type = 'developer';

-- ENTERPRISE before BUSINESS: ENTERPRISE_ANNUAL_BUSINESS_PLAN_V2 contains both.
UPDATE plans
   SET card_type = 'enterprise_custom'
 WHERE card_type = 'developer'
   AND UPPER(COALESCE(plan_code,'')) LIKE '%ENTERPRISE%';

UPDATE plans
   SET card_type = 'business'
 WHERE card_type = 'developer'
   AND UPPER(COALESCE(plan_code,'')) LIKE '%BUSINESS%';


-- ---------------------------------------------------------------------------
-- 4) Backfill account-type flags FROM card_type (idempotent)
-- ---------------------------------------------------------------------------
UPDATE plans
   SET is_developer = 1
 WHERE card_type = 'developer' AND is_developer = 0;

UPDATE plans
   SET is_developer = 0
 WHERE card_type <> 'developer' AND is_developer = 1;

UPDATE plans
   SET is_business = 1
 WHERE card_type = 'business' AND is_business = 0;

UPDATE plans
   SET is_business = 0
 WHERE card_type <> 'business' AND is_business = 1;

-- Guard: the app invariant is at most ONE developer default and ONE business
-- default (upsertPlan enforces this on every save). Step 4 can flag several
-- rows at once on a server that had multiple cards of the same type, so trim
-- back to the newest active row. No-op when zero or one row is flagged.
UPDATE plans p
JOIN (SELECT MAX(id) AS keep_id FROM plans WHERE is_developer = 1 AND is_active = 1) t
   SET p.is_developer = 0
 WHERE p.is_developer = 1 AND p.id <> t.keep_id;

UPDATE plans p
JOIN (SELECT MAX(id) AS keep_id FROM plans WHERE is_business = 1 AND is_active = 1) t
   SET p.is_business = 0
 WHERE p.is_business = 1 AND p.id <> t.keep_id;


-- ---------------------------------------------------------------------------
-- 5) Backfill plan code bindings (idempotent)
--
-- An ANNUAL code must never land in monthly_plan_code — the frontend sends
-- whichever field matches the selected billing period, so a mis-filed code
-- would charge the wrong interval.
-- ---------------------------------------------------------------------------
UPDATE plans
   SET monthly_plan_code = plan_code
 WHERE (monthly_plan_code IS NULL OR monthly_plan_code = '')
   AND plan_code IS NOT NULL AND plan_code <> ''
   AND UPPER(plan_code) NOT LIKE '%ANNUAL%';

UPDATE plans
   SET annual_plan_code = plan_code
 WHERE (annual_plan_code IS NULL OR annual_plan_code = '')
   AND plan_code IS NOT NULL AND plan_code <> ''
   AND UPPER(plan_code) LIKE '%ANNUAL%';


-- NOTE: dropping uk_plans_plan_code is handled (idempotently) by
-- 20261125_drop_plans_plan_code_unique_key.sql.


-- ---------------------------------------------------------------------------
-- VERIFY — expected: 17 columns, and one row per card type
-- ---------------------------------------------------------------------------
SELECT COLUMN_NAME, COLUMN_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'plans'
ORDER BY ORDINAL_POSITION;

SELECT id, card_type, plan_code, monthly_plan_code, annual_plan_code,
       is_developer, is_business, hide, is_active, short_description
FROM plans
ORDER BY id;
