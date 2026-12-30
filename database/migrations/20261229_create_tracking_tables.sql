-- Tables behind lead status, terms-acceptance records and site analytics. Safe to run more than once.
CREATE TABLE IF NOT EXISTS `policy_versions` (
  `hash` char(64) NOT NULL,
  `policy_key` varchar(20) NOT NULL,
  `title` varchar(255) NOT NULL,
  `last_updated` varchar(100) NOT NULL DEFAULT '',
  `content` longtext NOT NULL,
  `first_seen` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `policy_acceptances` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `event` varchar(20) NOT NULL,
  `email` varchar(255) NOT NULL,
  `name` varchar(160) NOT NULL DEFAULT '',
  `organisation` varchar(160) NOT NULL DEFAULT '',
  `account_type` varchar(20) NOT NULL,
  `plan` varchar(100) NOT NULL DEFAULT '',
  `method` varchar(20) NOT NULL DEFAULT '',
  `ticked` tinyint(1) NOT NULL DEFAULT '0',
  `terms_hash` char(64) NOT NULL,
  `privacy_hash` char(64) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `created_at` (`created_at`),
  KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `site_events` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(32) NOT NULL,
  `path` varchar(160) NOT NULL,
  `label` varchar(80) NOT NULL DEFAULT '',
  `target` varchar(160) NOT NULL DEFAULT '',
  `session` char(16) NOT NULL,
  `device` varchar(8) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql := IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'site_enquiries' AND column_name = 'status') = 0,
  'ALTER TABLE site_enquiries ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT ''New''', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
SET @sql := IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'site_enquiries' AND column_name = 'note') = 0,
  'ALTER TABLE site_enquiries ADD COLUMN note VARCHAR(1000) NOT NULL DEFAULT ''''', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
