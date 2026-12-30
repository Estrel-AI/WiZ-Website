-- Also created automatically on first visit.
CREATE TABLE IF NOT EXISTS site_settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    value LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS solution_industries (
    name VARCHAR(120) PRIMARY KEY,
    short_name VARCHAR(120) NOT NULL DEFAULT '',
    icon VARCHAR(60) NOT NULL DEFAULT '',
    visible TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS solution_use_cases (
    id VARCHAR(24) PRIMARY KEY,
    industry VARCHAR(120) NOT NULL,
    dept VARCHAR(160) NOT NULL DEFAULT '',
    area VARCHAR(160) NOT NULL DEFAULT '',
    title VARCHAR(500) NOT NULL,
    status VARCHAR(40) NOT NULL,
    customer_label VARCHAR(255) NOT NULL DEFAULT '',
    sub_segment VARCHAR(255) NOT NULL DEFAULT '',
    geo VARCHAR(120) NOT NULL DEFAULT '',
    also_applies VARCHAR(500) NOT NULL DEFAULT '',
    result TEXT NULL,
    today_text TEXT NULL,
    with_wiiz_text TEXT NULL,
    kind VARCHAR(30) NOT NULL DEFAULT '',
    agent_flow LONGTEXT NULL,
    case_study LONGTEXT NULL,
    published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_industry (industry)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS connectors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(120) NOT NULL,
    name VARCHAR(120) NOT NULL,
    logo VARCHAR(500) NOT NULL DEFAULT '',
    visible TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    UNIQUE KEY uniq_connector (category, name)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
