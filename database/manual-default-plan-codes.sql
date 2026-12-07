-- Run this directly in MySQL / phpMyAdmin with the website database selected.
-- Sets `free_trial` as the registration default for BOTH developer and business.

-- 1) Add flag columns (skip if already added)
ALTER TABLE plan_codes
  ADD COLUMN is_default_developer TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active,
  ADD COLUMN is_default_business TINYINT(1) NOT NULL DEFAULT 0 AFTER is_default_developer;

-- 2) Generated marker columns + unique indexes:
--    guarantees at most ONE default developer plan and ONE default business plan.
ALTER TABLE plan_codes
  ADD COLUMN default_developer_marker TINYINT GENERATED ALWAYS AS (CASE WHEN is_default_developer = 1 THEN 1 ELSE NULL END) STORED,
  ADD COLUMN default_business_marker TINYINT GENERATED ALWAYS AS (CASE WHEN is_default_business = 1 THEN 1 ELSE NULL END) STORED;

ALTER TABLE plan_codes
  ADD UNIQUE KEY uk_plan_codes_default_developer (default_developer_marker),
  ADD UNIQUE KEY uk_plan_codes_default_business (default_business_marker);

-- 3) Ensure the shared free_trial registry row exists
INSERT INTO plan_codes (plan_key, plan_code, description, is_active)
VALUES ('DEFAULT_SIGNUP_PLAN', 'free_trial', 'Default free trial plan for developer and business registration', 1)
ON DUPLICATE KEY UPDATE
  plan_code = VALUES(plan_code),
  description = VALUES(description),
  is_active = 1;

-- 4) Clear old defaults, then set free_trial as the default for both types
UPDATE plan_codes SET is_default_developer = 0, is_default_business = 0;
UPDATE plan_codes
SET is_default_developer = 1, is_default_business = 1
WHERE plan_key = 'DEFAULT_SIGNUP_PLAN' AND is_active = 1;

-- 5) Verify
SELECT id, plan_key, plan_code, is_active, is_default_developer, is_default_business
FROM plan_codes
ORDER BY plan_key;
