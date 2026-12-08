-- Seed the shared registration default plan (free_trial) and keep the
-- business free code available in the registry. Safe to re-run.

INSERT INTO plan_codes (plan_key, plan_code, description, is_active) VALUES
  ('DEFAULT_SIGNUP_PLAN', 'free_trial', 'Default free trial plan for developer and business registration', 1),
  ('BUSINESS_FREE', 'WIIZ_FREE_BUSINESS_PLAN_V2', 'Free Plan Business', 1)
ON DUPLICATE KEY UPDATE
  plan_code = VALUES(plan_code),
  description = VALUES(description),
  is_active = 1;

-- Both account types use free_trial as their registration default.
UPDATE plan_codes SET is_default_developer = 0, is_default_business = 0;
UPDATE plan_codes
SET is_default_developer = 1, is_default_business = 1
WHERE plan_key = 'DEFAULT_SIGNUP_PLAN' AND is_active = 1;
