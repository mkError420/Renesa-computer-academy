-- Renesh Computer MySQL / MariaDB Schema
-- Uses InnoDB, utf8mb4, foreign-key constraints, and explicit B-tree indexes
-- optimized for certificate lookup, curriculum filtering, and audit queries.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS site_settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  practice_name VARCHAR(100) NOT NULL,
  logo_image_url VARCHAR(500) NOT NULL DEFAULT '',
  tagline VARCHAR(180) NOT NULL,
  hero_heading VARCHAR(200) NOT NULL,
  hero_summary TEXT NOT NULL,
  about_heading VARCHAR(180) NOT NULL DEFAULT 'আমাদের কথা',
  about_content MEDIUMTEXT NULL,
  about_image_url VARCHAR(500) NOT NULL DEFAULT '',
  contact_email VARCHAR(140) NOT NULL,
  whatsapp_number VARCHAR(40) NOT NULL DEFAULT '+880 1792-785028',
  office_location VARCHAR(120) NOT NULL,
  office_hours VARCHAR(120) NOT NULL,
  issuing_authority VARCHAR(140) NOT NULL,
  services_image_url VARCHAR(500) NOT NULL DEFAULT '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  training_image_url VARCHAR(500) NOT NULL DEFAULT '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_singleton_settings CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS about_team_members (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(100) NOT NULL,
  bio TEXT NULL,
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_about_team_published_order (is_published, sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS services (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  category VARCHAR(60) NOT NULL,
  engagement_model VARCHAR(60) NOT NULL,
  typical_duration VARCHAR(60) NOT NULL,
  summary TEXT NOT NULL,
  deliverables_json LONGTEXT NOT NULL,
  cover_image_url VARCHAR(500) NOT NULL DEFAULT '',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_services_published_order (is_published, sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS training_topics (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  course_code VARCHAR(20) NOT NULL,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(60) NOT NULL,
  level ENUM('Foundational', 'Intermediate', 'Advanced', 'Executive') NOT NULL,
  duration VARCHAR(60) NOT NULL,
  format VARCHAR(80) NOT NULL,
  audience VARCHAR(160) NOT NULL,
  summary TEXT NOT NULL,
  syllabus_json LONGTEXT NOT NULL,
  cover_image_url VARCHAR(500) NOT NULL DEFAULT '',
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_topics_course_code (course_code),
  INDEX idx_topics_published_cat_level (is_published, category, level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS certificates (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  certificate_code VARCHAR(40) NOT NULL,
  recipient_name VARCHAR(120) NOT NULL,
  recipient_email VARCHAR(160) NOT NULL,
  topic_id INT UNSIGNED NULL,
  program_title VARCHAR(180) NOT NULL,
  issue_date DATE NOT NULL,
  expiry_date DATE NULL,
  status ENUM('valid', 'revoked', 'expired') NOT NULL DEFAULT 'valid',
  instructor_name VARCHAR(120) NOT NULL,
  issuing_authority VARCHAR(140) NOT NULL,
  notes VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_certificates_code (certificate_code),
  INDEX idx_certificates_status (status),
  INDEX idx_certificates_topic_id (topic_id),
  CONSTRAINT fk_certificates_topic
    FOREIGN KEY (topic_id) REFERENCES training_topics(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(160) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'Super Admin',
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_admin_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS verification_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  certificate_code VARCHAR(40) NOT NULL,
  outcome VARCHAR(32) NOT NULL,
  checked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_verification_logs_code_time (certificate_code, checked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti VARCHAR(64) NOT NULL PRIMARY KEY,
  expires_at BIGINT UNSIGNED NOT NULL,
  revoked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_revoked_tokens_exp (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS job_circulars (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category ENUM('Govt', 'Non-Govt') NOT NULL DEFAULT 'Govt',
  description TEXT NULL,
  image_url VARCHAR(500) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_job_circulars_published_cat_order (is_published, category, sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
