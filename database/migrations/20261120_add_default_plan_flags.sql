-- Billing Codes Registry: allow one default plan code per account type.
-- Generated marker columns + unique indexes guarantee at most one developer
-- default and at most one business default, while allowing many non-defaults.

ALTER TABLE plan_codes
  ADD COLUMN is_default_developer TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active,
  ADD COLUMN is_default_business TINYINT(1) NOT NULL DEFAULT 0 AFTER is_default_developer;

ALTER TABLE plan_codes
  ADD COLUMN default_developer_marker TINYINT GENERATED ALWAYS AS (CASE WHEN is_default_developer = 1 THEN 1 ELSE NULL END) STORED;

ALTER TABLE plan_codes
  ADD UNIQUE KEY uk_plan_codes_default_developer (default_developer_marker);

ALTER TABLE plan_codes
  ADD COLUMN default_business_marker TINYINT GENERATED ALWAYS AS (CASE WHEN is_default_business = 1 THEN 1 ELSE NULL END) STORED;

ALTER TABLE plan_codes
  ADD UNIQUE KEY uk_plan_codes_default_business (default_business_marker);
