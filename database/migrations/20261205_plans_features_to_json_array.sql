-- ============================================================================
-- plans.highlighted_features / plans.features : HTML list -> JSON array
--
--   BEFORE: <ul><li>5,000 credits</li><li>Email support</li></ul>
--   AFTER : ["5,000 credits","Email support"]
--
-- * Inner tags (<strong>, <br>, ...) are stripped, HTML entities decoded,
--   whitespace collapsed, empty items dropped, item order preserved.
-- * Text without <li> (e.g. a bare <p>) becomes a one-item array.
-- * Empty values / empty lists become NULL.
-- * Rows that already hold a JSON array are left untouched -> SAFE TO RE-RUN.
-- * Portable: MySQL 5.7+/8.x and MariaDB 10.2+ (no JSON_ARRAYAGG / CTE needed).
-- * Supports up to 100 <li> items per row.
-- ============================================================================

SET NAMES utf8mb4;
SET SESSION group_concat_max_len = 1048576;

-- ---------------------------------------------------------------------------
-- 1) highlighted_features: <li> items -> JSON array
-- ---------------------------------------------------------------------------
UPDATE plans p
JOIN (
  SELECT x.id,
         CONCAT('[', GROUP_CONCAT(JSON_QUOTE(x.item) ORDER BY x.n SEPARATOR ','), ']') AS json_items
    FROM (
      SELECT pl.id, n.n,
             TRIM(REGEXP_REPLACE(
               REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
                 REGEXP_REPLACE(
                   SUBSTRING_INDEX(
                     SUBSTRING(
                       SUBSTRING_INDEX(SUBSTRING_INDEX(pl.highlighted_features, '<li', n.n + 1), '<li', -1),
                       LOCATE('>', SUBSTRING_INDEX(SUBSTRING_INDEX(pl.highlighted_features, '<li', n.n + 1), '<li', -1)) + 1
                     ),
                     '</li>', 1),
                   '<[^>]*>', ' '),
                 '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'),
               '[[:space:]]+', ' ')) AS item
        FROM plans pl
        JOIN (SELECT a.d + b.d * 10 + 1 AS n
                FROM (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
                      UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) a
               CROSS JOIN
                     (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
                      UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) b
             ) n
          ON n.n <= (CHAR_LENGTH(pl.highlighted_features) - CHAR_LENGTH(REPLACE(pl.highlighted_features, '<li', ''))) / 3
       WHERE pl.highlighted_features LIKE '%<li%'
         AND COALESCE(JSON_VALID(pl.highlighted_features), 0) = 0
    ) x
   WHERE x.item <> ''
   GROUP BY x.id
) j ON j.id = p.id
SET p.highlighted_features = j.json_items;

-- ---------------------------------------------------------------------------
-- 2) features: <li> items -> JSON array
-- ---------------------------------------------------------------------------
UPDATE plans p
JOIN (
  SELECT x.id,
         CONCAT('[', GROUP_CONCAT(JSON_QUOTE(x.item) ORDER BY x.n SEPARATOR ','), ']') AS json_items
    FROM (
      SELECT pl.id, n.n,
             TRIM(REGEXP_REPLACE(
               REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
                 REGEXP_REPLACE(
                   SUBSTRING_INDEX(
                     SUBSTRING(
                       SUBSTRING_INDEX(SUBSTRING_INDEX(pl.features, '<li', n.n + 1), '<li', -1),
                       LOCATE('>', SUBSTRING_INDEX(SUBSTRING_INDEX(pl.features, '<li', n.n + 1), '<li', -1)) + 1
                     ),
                     '</li>', 1),
                   '<[^>]*>', ' '),
                 '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'),
               '[[:space:]]+', ' ')) AS item
        FROM plans pl
        JOIN (SELECT a.d + b.d * 10 + 1 AS n
                FROM (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
                      UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) a
               CROSS JOIN
                     (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
                      UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) b
             ) n
          ON n.n <= (CHAR_LENGTH(pl.features) - CHAR_LENGTH(REPLACE(pl.features, '<li', ''))) / 3
       WHERE pl.features LIKE '%<li%'
         AND COALESCE(JSON_VALID(pl.features), 0) = 0
    ) x
   WHERE x.item <> ''
   GROUP BY x.id
) j ON j.id = p.id
SET p.features = j.json_items;

-- ---------------------------------------------------------------------------
-- 3) Leftovers that are still not JSON (no <li>, or only empty <li>s):
--    plain text -> one-item array, empty -> NULL
-- ---------------------------------------------------------------------------
UPDATE plans
   SET highlighted_features = NULLIF(TRIM(REGEXP_REPLACE(
         REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
           REGEXP_REPLACE(highlighted_features, '<[^>]*>', ' '),
         '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'),
         '[[:space:]]+', ' ')), '')
 WHERE highlighted_features IS NOT NULL
   AND COALESCE(JSON_VALID(highlighted_features), 0) = 0;

UPDATE plans
   SET highlighted_features = JSON_ARRAY(highlighted_features)
 WHERE highlighted_features IS NOT NULL
   AND COALESCE(JSON_VALID(highlighted_features), 0) = 0;

UPDATE plans
   SET features = NULLIF(TRIM(REGEXP_REPLACE(
         REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
           REGEXP_REPLACE(features, '<[^>]*>', ' '),
         '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'),
         '[[:space:]]+', ' ')), '')
 WHERE features IS NOT NULL
   AND COALESCE(JSON_VALID(features), 0) = 0;

UPDATE plans
   SET features = JSON_ARRAY(features)
 WHERE features IS NOT NULL
   AND COALESCE(JSON_VALID(features), 0) = 0;

-- Empty arrays -> NULL
UPDATE plans SET highlighted_features = NULL WHERE highlighted_features = '[]';
UPDATE plans SET features = NULL WHERE features = '[]';

-- ---------------------------------------------------------------------------
-- 4) Make the columns JSON so the DB itself rejects anything that is not JSON.
--    (MySQL: native JSON type. MariaDB: LONGTEXT + CHECK(JSON_VALID(...)).)
-- ---------------------------------------------------------------------------
ALTER TABLE plans
  MODIFY COLUMN highlighted_features JSON NULL,
  MODIFY COLUMN features JSON NULL;

-- ---------------------------------------------------------------------------
-- VERIFY — every non-NULL value must be valid JSON (expect 0 rows)
-- ---------------------------------------------------------------------------
SELECT id, highlighted_features, features
  FROM plans
 WHERE (highlighted_features IS NOT NULL AND JSON_VALID(highlighted_features) = 0)
    OR (features IS NOT NULL AND JSON_VALID(features) = 0);

SELECT id, card_type, highlighted_features, features FROM plans ORDER BY id;
