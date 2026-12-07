# Production SQL Update - Plans Schema Restructure

**Generated:** 2026-12-05  
**Source Migration:** `database/migrations/20261124_add_pricing_card_columns.sql` + `20261125_drop_plans_plan_code_unique_key.sql`

---

## ⚠️ Pre-Deployment Checklist

1. **Backup production database** before running any queries
2. Run the **Pre-Check** section first to verify current schema state
3. Execute sections in order (1 → 2 → 3 → 4 → 5 → 6)
4. Verify results with **Post-Check** queries
5. Test application functionality after deployment

---

## 🔍 Pre-Check: Current Schema State

```sql
-- Run this FIRST to see existing columns
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'plans'
ORDER BY ORDINAL_POSITION;

-- Check existing indexes
SELECT INDEX_NAME, NON_UNIQUE, COLUMN_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'plans'
ORDER BY INDEX_NAME, SEQ_IN_INDEX;

-- Check current data
SELECT id, card_type, plan_code, monthly_plan_code, annual_plan_code,
       is_developer, is_business, hide, is_active, short_description
FROM plans
ORDER BY id;
```

---

## 1️⃣ Schema Changes - Add New Columns

```sql
-- 1a) Add card_type (pricing card identity)
ALTER TABLE plans
  ADD COLUMN card_type ENUM('developer','business','enterprise_custom')
    NOT NULL DEFAULT 'developer' AFTER id;

-- 1b) Add monthly_plan_code
ALTER TABLE plans
  ADD COLUMN monthly_plan_code VARCHAR(120) NULL AFTER card_type;

-- 1c) Add annual_plan_code
ALTER TABLE plans
  ADD COLUMN annual_plan_code VARCHAR(120) NULL AFTER monthly_plan_code;

-- 1d) Add display_order
ALTER TABLE plans
  ADD COLUMN display_order INT UNSIGNED NOT NULL DEFAULT 0 AFTER annual_plan_code;

-- 1e) Add account-type flags (required by admin-plans.ts)
ALTER TABLE plans
  ADD COLUMN is_developer TINYINT(1) NOT NULL DEFAULT 0 AFTER plan_code;

ALTER TABLE plans
  ADD COLUMN is_business TINYINT(1) NOT NULL DEFAULT 0 AFTER is_developer;
```

> **Note:** If columns already exist, MySQL returns `ERROR 1060 (Duplicate column name)` — this is harmless and expected.

---

## 2️⃣ Backfill `card_type` from Existing Data (Idempotent)

```sql
-- 2a) Use existing is_business flag if populated
UPDATE plans
   SET card_type = 'business'
 WHERE is_business = 1
   AND card_type = 'developer';

-- 2b) Infer from plan_code pattern (BUSINESS)
UPDATE plans
   SET card_type = 'business'
 WHERE card_type = 'developer'
   AND UPPER(COALESCE(plan_code,'')) LIKE '%BUSINESS%';

-- 2c) Infer from plan_code pattern (ENTERPRISE)
UPDATE plans
   SET card_type = 'enterprise_custom'
 WHERE card_type = 'developer'
   AND UPPER(COALESCE(plan_code,'')) LIKE '%ENTERPRISE%';
```

---

## 3️⃣ Backfill Account-Type Flags from `card_type` (Idempotent)

```sql
-- 3a) Set is_developer = 1 for developer cards
UPDATE plans
   SET is_developer = 1
 WHERE card_type = 'developer' AND is_developer = 0;

-- 3b) Clear is_developer for non-developer cards
UPDATE plans
   SET is_developer = 0
 WHERE card_type <> 'developer' AND is_developer = 1;

-- 3c) Set is_business = 1 for business cards
UPDATE plans
   SET is_business = 1
 WHERE card_type = 'business' AND is_business = 0;

-- 3d) Clear is_business for non-business cards
UPDATE plans
   SET is_business = 0
 WHERE card_type <> 'business' AND is_business = 1;
```

---

## 4️⃣ Enforce Single Default Per Type (Application Invariant)

```sql
-- Keep only newest active developer default row
UPDATE plans p
JOIN (SELECT MAX(id) AS keep_id FROM plans WHERE is_developer = 1 AND is_active = 1) t
   SET p.is_developer = 0
 WHERE p.is_developer = 1 AND p.id <> t.keep_id;

-- Keep only newest active business default row
UPDATE plans p
JOIN (SELECT MAX(id) AS keep_id FROM plans WHERE is_business = 1 AND is_active = 1) t
   SET p.is_business = 0
 WHERE p.is_business = 1 AND p.id <> t.keep_id;
```

---

## 5️⃣ Backfill Plan Code Bindings (Separate Monthly/Annual)

```sql
-- 5a) Populate monthly_plan_code from legacy plan_code (non-annual)
UPDATE plans
   SET monthly_plan_code = plan_code
 WHERE (monthly_plan_code IS NULL OR monthly_plan_code = '')
   AND plan_code IS NOT NULL AND plan_code <> ''
   AND UPPER(plan_code) NOT LIKE '%ANNUAL%';

-- 5b) Populate annual_plan_code from legacy plan_code (annual only)
UPDATE plans
   SET annual_plan_code = plan_code
 WHERE (annual_plan_code IS NULL OR annual_plan_code = '')
   AND plan_code IS NOT NULL AND plan_code <> ''
   AND UPPER(plan_code) LIKE '%ANNUAL%';
```

> **Critical:** Annual codes must NEVER go into `monthly_plan_code` — this would charge wrong billing interval.

---

## 6️⃣ Drop Unique Key on `plan_code` (Required for Soft Deletes)

```sql
-- 6a) Conditionally drop unique index (safe to re-run)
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

-- 6b) Add plain index for lookups
ALTER TABLE plans ADD INDEX idx_plans_plan_code (plan_code);
```

> **Why:** `plan_code` is now a derived/optional field. Soft-deleted cards keep their code; unique key would block new cards with same code or empty string.

---

## ✅ Post-Check: Verify Final State

```sql
-- Verify columns (expect 17 columns)
SELECT COLUMN_NAME, COLUMN_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'plans'
ORDER BY ORDINAL_POSITION;

-- Verify indexes (expect idx_plans_plan_code NON_UNIQUE=1, NO uk_plans_plan_code)
SELECT INDEX_NAME, NON_UNIQUE, COLUMN_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'plans'
ORDER BY INDEX_NAME, SEQ_IN_INDEX;

-- Verify data
SELECT id, card_type, plan_code, monthly_plan_code, annual_plan_code,
       is_developer, is_business, hide, is_active, short_description
FROM plans
ORDER BY id;

-- Verify single defaults
SELECT card_type, COUNT(*) as default_count
FROM plans
WHERE is_developer = 1 OR is_business = 1
GROUP BY card_type;
```

---

## 📋 Expected Final `plans` Schema

| Column | Type | Null | Default | Notes |
|--------|------|------|---------|-------|
| `id` | INT UNSIGNED | NO | AUTO_INCREMENT | PK |
| `card_type` | ENUM('developer','business','enterprise_custom') | NO | 'developer' | Card identity |
| `monthly_plan_code` | VARCHAR(120) | YES | NULL | Zoho monthly code |
| `annual_plan_code` | VARCHAR(120) | YES | NULL | Zoho annual code |
| `display_order` | INT UNSIGNED | NO | 0 | Sort order |
| `plan_code` | VARCHAR(120) | YES | NULL | Legacy (derived) |
| `short_description` | TEXT | YES | NULL | |
| `highlighted_features` | LONGTEXT | YES | NULL | |
| `features` | LONGTEXT | YES | NULL | |
| `hide` | TINYINT(1) | NO | 0 | Hidden from UI |
| `is_active` | TINYINT(1) | NO | 1 | Soft delete |
| `is_developer` | TINYINT(1) | NO | 0 | Single default flag |
| `is_business` | TINYINT(1) | NO | 0 | Single default flag |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | |
| `created_by` | INT UNSIGNED | YES | NULL | Audit |
| `updated_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Auto-update |
| `updated_by` | INT UNSIGNED | YES | NULL | Audit |

**Indexes:**
- `PRIMARY KEY (id)`
- `KEY idx_plans_plan_code (plan_code)` — **NON_UNIQUE**
- `KEY idx_plans_hide (hide)`
- `KEY idx_plans_is_active (is_active)`
- `KEY idx_plans_created_by (created_by)`
- `KEY idx_plans_updated_by (updated_by)`

---

## 🔗 Related Tables (No Changes Required)

### `plan_codes` Table (Already Exists)
```sql
-- Managed separately via admin-plan-codes.ts
-- Contains: plan_key, plan_code (Zoho), is_default_developer, is_default_business
-- Migrations: database/migrations/20261007_create_plan_codes.sql,
--             20261120_add_default_plan_flags.sql, 20261120_seed_free_business_plan_code.sql
```

---

## 🚀 Deployment Order Summary

| Step | Action | File/Section |
|------|--------|--------------|
| 1 | Backup DB | — |
| 2 | Run Pre-Check | Section 🔍 |
| 3 | Add columns | Section 1️⃣ |
| 4 | Backfill card_type | Section 2️⃣ |
| 5 | Backfill flags | Section 3️⃣ |
| 6 | Enforce single defaults | Section 4️⃣ |
| 7 | Split plan codes | Section 5️⃣ |
| 8 | Drop unique key | Section 6️⃣ |
| 9 | Run Post-Check | Section ✅ |
| 10 | Deploy application code | — |
| 11 | Smoke test pricing page | — |

---

## 📝 Notes

- All UPDATE statements are **idempotent** (safe to re-run)
- Run on **replica first** if using replication
- Application code (`src/lib/admin-plans.ts`) expects new columns — deploy SQL **before** code
- `plan_codes` table is managed independently; no changes needed here