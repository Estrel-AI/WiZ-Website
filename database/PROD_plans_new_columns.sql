-- ============================================================================
--  PROD — plans table changes
--  Take a backup first:  mysqldump <db_name> plans > plans_backup.sql
--  Run the steps in order (1 -> 4).
-- ============================================================================


-- ============================================================================
-- STEP 1 : ALTER — new columns
-- ============================================================================

ALTER TABLE plans ADD COLUMN card_type ENUM('developer','business','enterprise_custom') NOT NULL DEFAULT 'developer' AFTER id;
ALTER TABLE plans ADD COLUMN monthly_plan_code VARCHAR(120) NULL AFTER card_type;
ALTER TABLE plans ADD COLUMN annual_plan_code  VARCHAR(120) NULL AFTER monthly_plan_code;
ALTER TABLE plans ADD COLUMN display_order     INT UNSIGNED NOT NULL DEFAULT 0 AFTER annual_plan_code;
ALTER TABLE plans ADD COLUMN is_developer      TINYINT(1) NOT NULL DEFAULT 0 AFTER plan_code;
ALTER TABLE plans ADD COLUMN is_business       TINYINT(1) NOT NULL DEFAULT 0 AFTER is_developer;


-- ============================================================================
-- STEP 2 : ALTER — plan_code index (UNIQUE -> normal)
-- ============================================================================

ALTER TABLE plans DROP INDEX uk_plans_plan_code;
ALTER TABLE plans ADD INDEX idx_plans_plan_code (plan_code);


-- ============================================================================
-- STEP 3 : UPDATE — fill the new columns for existing records
-- ============================================================================

-- 3.1  card_type  (ENTERPRISE first, because enterprise codes also contain "BUSINESS")
UPDATE plans SET card_type = 'enterprise_custom' WHERE plan_code LIKE '%ENTERPRISE%';
UPDATE plans SET card_type = 'business'          WHERE plan_code LIKE '%BUSINESS%' AND card_type = 'developer';

-- 3.2  monthly / annual plan code  (copied from the old plan_code)
UPDATE plans SET monthly_plan_code = plan_code WHERE plan_code <> '' AND plan_code NOT LIKE '%ANNUAL%';
UPDATE plans SET annual_plan_code  = plan_code WHERE plan_code <> '' AND plan_code LIKE '%ANNUAL%';

-- 3.3  default flags  (one developer default + one business default = newest active card of that type)
UPDATE plans SET is_developer = 0, is_business = 0;

UPDATE plans SET is_developer = 1
 WHERE id = (SELECT id FROM (SELECT MAX(id) AS id FROM plans WHERE card_type = 'developer' AND is_active = 1) t);

UPDATE plans SET is_business = 1
 WHERE id = (SELECT id FROM (SELECT MAX(id) AS id FROM plans WHERE card_type = 'business' AND is_active = 1) t);


-- ============================================================================
-- STEP 4 : highlighted_features / features  ->  JSON array
--
--   BEFORE : <ul><li>5,000 credits</li><li>Email support</li></ul>
--   AFTER  : ["5,000 credits","Email support"]
-- ============================================================================

-- 4.1  UPDATE — convert the HTML list into a JSON array
--      (decode &amp; etc., escape \ and ", then turn the <li> tags into "," )
UPDATE plans
   SET highlighted_features = CONCAT('["',
         REPLACE(REPLACE(REPLACE(
           REPLACE(REPLACE(
             REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(highlighted_features,
               '&quot;', '"'), '&#39;', ''''), '&lt;', '<'), '&gt;', '>'), '&nbsp;', ' '), '&amp;', '&'),
           '\\', '\\\\'), '"', '\\"'),
         '<ul><li>', ''), '</li><li>', '","'), '</li></ul>', ''),
       '"]')
 WHERE highlighted_features LIKE '<ul><li>%</li></ul>';

UPDATE plans
   SET features = CONCAT('["',
         REPLACE(REPLACE(REPLACE(
           REPLACE(REPLACE(
             REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(features,
               '&quot;', '"'), '&#39;', ''''), '&lt;', '<'), '&gt;', '>'), '&nbsp;', ' '), '&amp;', '&'),
           '\\', '\\\\'), '"', '\\"'),
         '<ul><li>', ''), '</li><li>', '","'), '</li></ul>', ''),
       '"]')
 WHERE features LIKE '<ul><li>%</li></ul>';

-- 4.2  UPDATE — empty values become NULL
UPDATE plans SET highlighted_features = NULL WHERE TRIM(highlighted_features) IN ('', '[""]', '<ul></ul>');
UPDATE plans SET features             = NULL WHERE TRIM(features)             IN ('', '[""]', '<ul></ul>');

-- 4.3  CHECK — must return 0 rows before running 4.4
--      (any row listed here has a format 4.1 could not convert: fix it by hand)
SELECT id, highlighted_features, features
  FROM plans
 WHERE (highlighted_features IS NOT NULL AND JSON_VALID(highlighted_features) = 0)
    OR (features             IS NOT NULL AND JSON_VALID(features)             = 0);

-- 4.4  ALTER — change the column type to JSON
ALTER TABLE plans MODIFY COLUMN highlighted_features JSON NULL;
ALTER TABLE plans MODIFY COLUMN features             JSON NULL;


-- ============================================================================
-- DONE — review the result
-- ============================================================================
SELECT id, card_type, plan_code, monthly_plan_code, annual_plan_code, display_order,
       is_developer, is_business, hide, is_active, highlighted_features, features
  FROM plans
 ORDER BY id;
