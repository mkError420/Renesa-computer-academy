-- ============================================================================
-- phpMyAdmin Import Script for: if0_43599884_renesa_computer
-- Host: sql112.infinityfree.com
--
-- Instructions:
-- 1. Open phpMyAdmin from cPanel / InfinityFree VistaPanel.
-- 2. Select the database `if0_43599884_renesa_computer` on the left panel.
-- 3. Click the "Import" tab, choose this .sql file, and click "Go".
-- (CREATE DATABASE / USE statements are intentionally omitted for shared hosting.)
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- Table structure: site_settings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  `practice_name` VARCHAR(100) NOT NULL,
  `logo_image_url` VARCHAR(500) NOT NULL DEFAULT '',
  `tagline` VARCHAR(180) NOT NULL,
  `hero_heading` VARCHAR(200) NOT NULL,
  `hero_summary` TEXT NOT NULL,
  `about_heading` VARCHAR(180) NOT NULL DEFAULT 'আমাদের কথা',
  `about_content` MEDIUMTEXT NULL,
  `about_image_url` VARCHAR(500) NOT NULL DEFAULT '',
  `contact_email` VARCHAR(140) NOT NULL,
  `whatsapp_number` VARCHAR(40) NOT NULL DEFAULT '+880 1792-785028',
  `office_location` VARCHAR(120) NOT NULL,
  `office_hours` VARCHAR(120) NOT NULL,
  `issuing_authority` VARCHAR(140) NOT NULL,
  `services_image_url` VARCHAR(500) NOT NULL DEFAULT '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  `training_image_url` VARCHAR(500) NOT NULL DEFAULT '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_logo_image_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'logo_image_url'
);
SET @alter_logo_image_sql := IF(
  @has_logo_image_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `logo_image_url` VARCHAR(500) NOT NULL DEFAULT '''' AFTER `practice_name`',
  'SELECT 1'
);
PREPARE stmt_add_logo_image FROM @alter_logo_image_sql;
EXECUTE stmt_add_logo_image;
DEALLOCATE PREPARE stmt_add_logo_image;

SET @has_whatsapp_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'whatsapp_number'
);
SET @alter_wa_sql := IF(
  @has_whatsapp_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `whatsapp_number` VARCHAR(40) NOT NULL DEFAULT ''+880 1792-785028'' AFTER `contact_email`',
  'SELECT 1'
);
PREPARE stmt_add_wa FROM @alter_wa_sql;
EXECUTE stmt_add_wa;
DEALLOCATE PREPARE stmt_add_wa;

SET @has_svc_img_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'services_image_url'
);
SET @alter_svc_img_sql := IF(
  @has_svc_img_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `services_image_url` VARCHAR(500) NOT NULL DEFAULT ''/src/assets/images/classic_advisory_hall_1796272461351.jpg'' AFTER `issuing_authority`',
  'SELECT 1'
);
PREPARE stmt_add_svc_img FROM @alter_svc_img_sql;
EXECUTE stmt_add_svc_img;
DEALLOCATE PREPARE stmt_add_svc_img;

SET @has_trn_img_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'training_image_url'
);
SET @alter_trn_img_sql := IF(
  @has_trn_img_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `training_image_url` VARCHAR(500) NOT NULL DEFAULT ''/src/assets/images/classic_seminar_room_1796272463110.jpg'' AFTER `services_image_url`',
  'SELECT 1'
);
PREPARE stmt_add_trn_img FROM @alter_trn_img_sql;
EXECUTE stmt_add_trn_img;
DEALLOCATE PREPARE stmt_add_trn_img;

SET @has_about_heading_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'about_heading'
);
SET @alter_about_heading_sql := IF(
  @has_about_heading_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `about_heading` VARCHAR(180) NOT NULL DEFAULT ''আমাদের কথা'' AFTER `hero_summary`',
  'SELECT 1'
);
PREPARE stmt_add_about_heading FROM @alter_about_heading_sql;
EXECUTE stmt_add_about_heading;
DEALLOCATE PREPARE stmt_add_about_heading;

SET @has_about_content_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'about_content'
);
SET @alter_about_content_sql := IF(
  @has_about_content_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `about_content` MEDIUMTEXT NULL AFTER `about_heading`',
  'SELECT 1'
);
PREPARE stmt_add_about_content FROM @alter_about_content_sql;
EXECUTE stmt_add_about_content;
DEALLOCATE PREPARE stmt_add_about_content;

SET @has_about_image_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'about_image_url'
);
SET @alter_about_image_sql := IF(
  @has_about_image_col = 0,
  'ALTER TABLE `site_settings` ADD COLUMN `about_image_url` VARCHAR(500) NOT NULL DEFAULT '''' AFTER `about_content`',
  'SELECT 1'
);
PREPARE stmt_add_about_image FROM @alter_about_image_sql;
EXECUTE stmt_add_about_image;
DEALLOCATE PREPARE stmt_add_about_image;

-- ----------------------------------------------------------------------------
-- Table structure: about_team_members
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `about_team_members` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `role` VARCHAR(100) NOT NULL,
  `bio` TEXT NULL,
  `image_url` VARCHAR(500) NOT NULL DEFAULT '',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_about_team_published_order` (`is_published`, `sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table structure: services
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `services` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(140) NOT NULL,
  `category` VARCHAR(60) NOT NULL,
  `engagement_model` VARCHAR(60) NOT NULL,
  `typical_duration` VARCHAR(60) NOT NULL,
  `summary` TEXT NOT NULL,
  `deliverables_json` LONGTEXT NOT NULL,
  `cover_image_url` VARCHAR(500) NOT NULL DEFAULT '',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_services_published_order` (`is_published`, `sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_svc_cover_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'services' AND COLUMN_NAME = 'cover_image_url'
);
SET @alter_svc_cover_sql := IF(
  @has_svc_cover_col = 0,
  'ALTER TABLE `services` ADD COLUMN `cover_image_url` VARCHAR(500) NOT NULL DEFAULT '''' AFTER `deliverables_json`',
  'SELECT 1'
);
PREPARE stmt_add_svc_cover FROM @alter_svc_cover_sql;
EXECUTE stmt_add_svc_cover;
DEALLOCATE PREPARE stmt_add_svc_cover;

-- ----------------------------------------------------------------------------
-- Table structure: training_topics
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `training_topics` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `course_code` VARCHAR(20) NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `category` VARCHAR(60) NOT NULL,
  `level` ENUM('Foundational', 'Intermediate', 'Advanced', 'Executive') NOT NULL,
  `duration` VARCHAR(60) NOT NULL,
  `format` VARCHAR(80) NOT NULL,
  `audience` VARCHAR(160) NOT NULL,
  `summary` TEXT NOT NULL,
  `syllabus_json` LONGTEXT NOT NULL,
  `cover_image_url` VARCHAR(500) NOT NULL DEFAULT '',
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_topics_course_code` (`course_code`),
  INDEX `idx_topics_published_cat_level` (`is_published`, `category`, `level`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_topic_cover_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'training_topics' AND COLUMN_NAME = 'cover_image_url'
);
SET @alter_topic_cover_sql := IF(
  @has_topic_cover_col = 0,
  'ALTER TABLE `training_topics` ADD COLUMN `cover_image_url` VARCHAR(500) NOT NULL DEFAULT '''' AFTER `syllabus_json`',
  'SELECT 1'
);
PREPARE stmt_add_topic_cover FROM @alter_topic_cover_sql;
EXECUTE stmt_add_topic_cover;
DEALLOCATE PREPARE stmt_add_topic_cover;

-- ----------------------------------------------------------------------------
-- Table structure: certificates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `certificates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `certificate_code` VARCHAR(40) NOT NULL,
  `recipient_name` VARCHAR(120) NOT NULL,
  `recipient_email` VARCHAR(160) NOT NULL,
  `topic_id` INT UNSIGNED NULL,
  `program_title` VARCHAR(180) NOT NULL,
  `issue_date` DATE NOT NULL,
  `expiry_date` DATE NULL,
  `status` ENUM('valid', 'revoked', 'expired') NOT NULL DEFAULT 'valid',
  `instructor_name` VARCHAR(120) NOT NULL,
  `issuing_authority` VARCHAR(140) NOT NULL,
  `notes` VARCHAR(500) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_certificates_code` (`certificate_code`),
  INDEX `idx_certificates_status` (`status`),
  INDEX `idx_certificates_topic_id` (`topic_id`),
  CONSTRAINT `fk_certificates_topic`
    FOREIGN KEY (`topic_id`) REFERENCES `training_topics`(`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table structure: admin_users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(160) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'Super Admin',
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_admin_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_role_col := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'admin_users'
    AND COLUMN_NAME = 'role'
);
SET @alter_admin_sql := IF(
  @has_role_col = 0,
  'ALTER TABLE `admin_users` ADD COLUMN `role` VARCHAR(40) NOT NULL DEFAULT ''Super Admin'' AFTER `email`',
  'SELECT 1'
);
PREPARE stmt_add_role FROM @alter_admin_sql;
EXECUTE stmt_add_role;
DEALLOCATE PREPARE stmt_add_role;

-- ----------------------------------------------------------------------------
-- Table structure: verification_logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `verification_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `certificate_code` VARCHAR(40) NOT NULL,
  `outcome` VARCHAR(32) NOT NULL,
  `checked_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_verification_logs_code_time` (`certificate_code`, `checked_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table structure: revoked_tokens
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `revoked_tokens` (
  `jti` VARCHAR(64) NOT NULL PRIMARY KEY,
  `expires_at` BIGINT UNSIGNED NOT NULL,
  `revoked_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_revoked_tokens_exp` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table structure: job_circulars
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `job_circulars` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(180) NOT NULL,
  `category` ENUM('Govt', 'Non-Govt') NOT NULL DEFAULT 'Govt',
  `description` TEXT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_job_circulars_published_cat_order` (`is_published`, `category`, `sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table structure: tools
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tools` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(60) NOT NULL UNIQUE,
  `title` VARCHAR(140) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `section_name` VARCHAR(80) NOT NULL DEFAULT 'All Tools',
  `description` VARCHAR(500) NOT NULL DEFAULT '',
  `icon` VARCHAR(40) NOT NULL DEFAULT 'wrench',
  `accent_color` CHAR(7) NOT NULL DEFAULT '#4f46e5',
  `badge` VARCHAR(30) NOT NULL DEFAULT '',
  `tool_type` ENUM('builtin', 'external') NOT NULL DEFAULT 'builtin',
  `external_url` VARCHAR(500) NOT NULL DEFAULT '',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_tools_published_order` (`is_published`, `sort_order`, `id`),
  INDEX `idx_tools_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table structure: tool_access_users (Online Tools User/Password lock)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tool_access_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `notes` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ensure "Marriage memories" tool is present in the Popular section
INSERT IGNORE INTO `tools` (
  `slug`, `title`, `category`, `section_name`, `description`, `icon`, `accent_color`,
  `badge`, `tool_type`, `external_url`, `sort_order`, `is_featured`, `is_published`
) VALUES (
  'marriage-memories',
  'Marriage memories',
  'ID & Photo Studio',
  'Popular',
  'বিবাহের স্মারক কার্ড, কাপল ফটো ফ্রেম, মেমোরি কোলাজ অ্যালবাম ও বিবাহবার্ষিকী হিসাবসহ প্রিন্ট-রেডি PNG/PDF তৈরি করুন।',
  'heart-handshake',
  '#be123c',
  'Popular',
  'builtin',
  '',
  5,
  1,
  1
);

-- Ensure "Height & Weight Measurement" tool is present in the Popular section
INSERT IGNORE INTO `tools` (
  `slug`, `title`, `category`, `section_name`, `description`, `icon`, `accent_color`,
  `badge`, `tool_type`, `external_url`, `sort_order`, `is_featured`, `is_published`
) VALUES (
  'height-weight-measurement',
  'Height & Weight Measurement',
  'Calculators & Utilities',
  'Popular',
  'বাংলাদেশি (ফুট-ইঞ্চি, হাত, মণ, সের, ভরি-আনা-রতি) ও আন্তর্জাতিক এককে উচ্চতা-ওজন রূপান্তর এবং BMI ও আদর্শ ওজন ক্যালকুলেটর।',
  'ruler',
  '#0f766e',
  'New',
  'builtin',
  '',
  6,
  1,
  1
);

-- Ensure "Police GD Writing" tool is present in the Popular section
INSERT IGNORE INTO `tools` (
  `slug`, `title`, `category`, `section_name`, `description`, `icon`, `accent_color`,
  `badge`, `tool_type`, `external_url`, `sort_order`, `is_featured`, `is_published`
) VALUES (
  'police-gd-writing',
  'Police GD Writing',
  'Legal & Office Forms',
  'Popular',
  'বাংলা ও ইংরেজিতে মোবাইল, এনআইডি, পাসপোর্ট, সার্টিফিকেট বা যেকোনো হারানো জিনিসের পুলিশ জিডি (GD) আবেদন লিখে A4 প্রিন্ট করুন।',
  'shield-alert',
  '#1e3a8a',
  'Popular',
  'builtin',
  '',
  7,
  1,
  1
);

-- ----------------------------------------------------------------------------
-- Table structure: online_services (Bangladesh Government Portals Directory)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `online_services` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(160) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `url` VARCHAR(500) NOT NULL,
  `description` VARCHAR(400) NOT NULL DEFAULT '',
  `icon` VARCHAR(40) NOT NULL DEFAULT 'globe',
  `accent_color` CHAR(7) NOT NULL DEFAULT '#0f766e',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_online_services_published_order` (`is_published`, `sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Seed data: site_settings
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `site_settings` (
  `id`, `practice_name`, `tagline`, `hero_heading`, `hero_summary`,
  `about_heading`, `about_content`,
  `contact_email`, `whatsapp_number`, `office_location`, `office_hours`,
  `issuing_authority`, `services_image_url`, `training_image_url`
) VALUES (
  1,
  'রেনেশ কম্পিউটার',
  'সিস্টেম আর্কিটেকচার, সফটওয়্যার নিরাপত্তা ও কারিগরি কম্পিউটার প্রশিক্ষণ',
  'নির্ভরযোগ্য কারিগরি পরামর্শ এবং মানসম্মত কম্পিউটার প্রশিক্ষণ।',
  'আমরা বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ দিয়ে থাকি—যার প্রতিটি কোর্স শেষে থাকে অনলাইনে যাচাইযোগ্য সার্টিফিকেট।',
  'আমাদের কথা',
  'রেনেশ কম্পিউটার বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ প্রদান করে। আমাদের প্রশিক্ষণ কোর্স শেষে অনলাইনে যাচাইযোগ্য সার্টিফিকেট প্রদান করা হয়।',
  'inquiries@renesacomputer.example',
  '+880 1792-785028',
  'ঢাকা, বাংলাদেশ ও অনলাইন',
  'শনিবার – বৃহস্পতিবার, সকাল ০৯:০০ – সন্ধ্যা ০৬:০০',
  'রেনেশ কম্পিউটার',
  '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  '/src/assets/images/classic_seminar_room_1796272463110.jpg'
);

UPDATE `site_settings`
   SET `practice_name` = 'রেনেশ কম্পিউটার',
       `tagline` = 'সিস্টেম আর্কিটেকচার, সফটওয়্যার নিরাপত্তা ও কারিগরি কম্পিউটার প্রশিক্ষণ',
       `hero_heading` = 'নির্ভরযোগ্য কারিগরি পরামর্শ এবং মানসম্মত কম্পিউটার প্রশিক্ষণ।',
       `hero_summary` = 'আমরা বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ দিয়ে থাকি—যার প্রতিটি কোর্স শেষে থাকে অনলাইনে যাচাইযোগ্য সার্টিফিকেট।',
       `office_location` = 'ঢাকা, বাংলাদেশ ও অনলাইন',
       `office_hours` = 'শনিবার – বৃহস্পতিবার, সকাল ০৯:০০ – সন্ধ্যা ০৬:০০',
       `issuing_authority` = 'রেনেশ কম্পিউটার'
 WHERE `id` = 1
   AND `practice_name` IN ('Alden Advisory', 'Renesa Computer', 'Renesh Computer');

-- ----------------------------------------------------------------------------
-- Seed data: services
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `services` (
  `id`, `title`, `category`, `engagement_model`, `typical_duration`, `summary`,
  `deliverables_json`, `cover_image_url`, `sort_order`, `is_published`
) VALUES
(
  1,
  'ডেটাবেস আর্কিটেকচার ও কুয়েরি অপটিমাইজেশন',
  'ডেটা সিস্টেম',
  'নির্দিষ্ট মেয়াদি অডিট',
  '৩ – ৫ সপ্তাহ',
  'উচ্চ-গতির MySQL ও PostgreSQL সিস্টেমের জন্য রিলেশনাল স্কিমা, ইনডেক্সিং কৌশল, কুয়েরি এক্সিকিউশন প্ল্যান এবং ট্রানজ্যাকশনাল সুরক্ষার পূর্ণাঙ্গ পর্যালোচনা।',
  '["নরমালাইজড স্কিমা ও কম্পোজিট ইনডেক্সিং নির্দেশিকা","স্লো-কুয়েরি চিহ্নিতকরণ ও পারফরম্যান্স রিপোর্ট","স্বয়ংক্রিয় ব্যাকআপ, পয়েন্ট-ইন-টাইম রিকভারি ও ফেইলওভার রানবুক","প্রোডাকশন চালুর আগে লোড-টেস্ট ভিত্তিক যাচাইকরণ"]',
  '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  1,
  1
),
(
  2,
  'অ্যাপ্লিকেশন নিরাপত্তা ও ডিফেন্সিভ ইঞ্জিনিয়ারিং পর্যালোচনা',
  'নিরাপত্তা',
  'পরামর্শ সেবা',
  '৪ – ৬ সপ্তাহ',
  'ওয়েব অ্যাপ্লিকেশন এবং API নিরাপত্তার জন্য থ্রেট মডেলিং, কোড-লেভেল অডিট, প্যারামিটারাইজড ডেটাবেস অ্যাক্সেস যাচাই এবং অথেনটিকেশন সুরক্ষা।',
  '["থ্রেট মডেল এবং ট্রাস্ট-বাউন্ডারি আর্কিটেকচার ডকুমেন্টেশন","SQL ইনজেকশন, অ্যাক্সেস কন্ট্রোল ও সেশন নিরাপত্তা যাচাই","OpenAPI কন্ট্র্যাক্ট সুরক্ষা এবং ইনপুট ভ্যালিডেশন টেস্ট স্যুইট","ঝুঁকি অনুযায়ী অগ্রাধিকারভিত্তিক সমাধান নির্দেশিকা"]',
  '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  2,
  1
),
(
  3,
  'ক্লাউড অবকাঠামো ও স্বয়ংক্রিয় ডেলিভারি পাইপলাইন',
  'অবকাঠামো',
  'বাস্তবায়ন সহযোগী',
  '৬ – ৮ সপ্তাহ',
  'Terraform HCL মডিউল ব্যবহার করে পুনরুৎপাদনযোগ্য ক্লাউড পরিবেশ তৈরি এবং CI/CD অটোমেটেড টেস্টিং ও ডিপ্লয়মেন্ট পাইপলাইন সেটআপ।',
  '["রিমোট স্টেট লকিংসহ মডুলার Terraform HCL কনফিগারেশন","লিন্টিং, ইউনিট ও ইন্টিগ্রেশন টেস্টসহ CI/CD পাইপলাইন","স্বয়ংক্রিয় অফ-সাইট ডেটাবেস ব্যাকআপ ও পুনরুদ্ধার অনুশীলন","অপারেশনাল হ্যান্ডওভার ডকুমেন্টেশন ও টিম ওয়ার্কশপ"]',
  '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  3,
  1
),
(
  4,
  'কাস্টম কারিকুলাম ও টিম দক্ষতা উন্নয়ন প্রশিক্ষণ',
  'প্রশিক্ষণ ও শিক্ষা',
  'প্রাইভেট ব্যাচ',
  'প্রতি ট্র্যাকে ২ – ৪ দিন',
  'আপনার প্রতিষ্ঠানের প্রযুক্তির ওপর ভিত্তি করে হাতে-কলমে প্রশিক্ষণ কর্মশালা, বাস্তব প্রজেক্ট মূল্যায়ন এবং যাচাইযোগ্য সমাপনী সার্টিফিকেট।',
  '["কাজের ধরন অনুযায়ী সিলেবাস ও প্র্যাকটিক্যাল ল্যাব রিপোজিটরি","বাস্তব প্রজেক্টের কোড রিভিউ ক্লিনিক সেশন","লিখিত মূল্যায়ন রুব্রিক ও ব্যবহারিক দক্ষতা যাচাই","উত্তীর্ণ প্রত্যেক শিক্ষার্থীর জন্য রেজিস্ট্রি-ভুক্ত সার্টিফিকেট"]',
  '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  4,
  1
);

-- ----------------------------------------------------------------------------
-- Seed data: training_topics
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `training_topics` (
  `id`, `course_code`, `title`, `category`, `level`, `duration`, `format`,
  `audience`, `summary`, `syllabus_json`, `cover_image_url`, `is_published`
) VALUES
(
  1,
  'TRN-101',
  'নিরাপদ ওয়েব ইঞ্জিনিয়ারিং এবং ডিফেন্সিভ PHP / SQL',
  'নিরাপত্তা',
  'Intermediate',
  '৩ দিন (২১ ঘণ্টা)',
  'লাইভ সেমিনার ও ল্যাব',
  'ব্যাকএন্ড ও ফুল-স্ট্যাক ডেভেলপার',
  'প্রোডাকশন ওয়েব অ্যাপ্লিকেশনের জন্য প্রিপেয়ার্ড স্টেটমেন্ট, ইনপুট ভ্যালিডেশন, সুরক্ষিত সেশন ডিজাইন এবং নিরাপদ API তৈরি শিখুন।',
  '["মডিউল ১: ওয়েব এন্ট্রি পয়েন্ট ও ট্রাস্ট বাউন্ডারির থ্রেট মডেলিং","মডিউল ২: নেটিভ প্রিপেয়ার্ড স্টেটমেন্ট ও প্যারামিটারাইজড SQL কৌশল","মডিউল ৩: অথেনটিকেশন, পাসওয়ার্ড হ্যাশিং ও সেশন ব্যবস্থাপনা","মডিউল ৪: স্বয়ংক্রিয় নিরাপত্তা ও ইন্টিগ্রেশন টেস্টিং"]',
  '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  1
),
(
  2,
  'TRN-204',
  'রিলেশনাল ডেটাবেস ইনডেক্সিং ও হাই-অ্যাভেইলেবিলিটি MySQL',
  'ডেটা সিস্টেম',
  'Advanced',
  '২ দিন (১৪ ঘণ্টা)',
  'প্রশিক্ষক-পরিচালিত ওয়ার্কশপ',
  'সিনিয়র ইঞ্জিনিয়ার ও ডেটাবেস অ্যাডমিনিস্ট্রেটর',
  'B-tree ইনডেক্স সিলেক্টিভিটি, কম্পোজিট ইনডেক্সের ক্রম, InnoDB ট্রানজ্যাকশন, কুয়েরি ডায়াগনস্টিকস এবং জিরো-লস ব্যাকআপ আর্কিটেকচার নিয়ে গভীর আলোচনা।',
  '["মডিউল ১: B-Tree ইনডেক্স, সিলেক্টিভিটি ও কাভারিং ইনডেক্স","মডিউল ২: এক্সিকিউশন প্ল্যান বিশ্লেষণ ও লক সমাধান","মডিউল ৩: ডাউনটাইম ছাড়াই স্কিমা পরিবর্তন কৌশল","মডিউল ৪: স্বয়ংক্রিয় ব্যাকআপ, পয়েন্ট-ইন-টাইম রিকভারি ও অনুশীলন"]',
  '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  1
),
(
  3,
  'TRN-302',
  'API ডিজাইন, OpenAPI (Swagger) ও টেস্ট-ড্রিভেন ইন্টিগ্রেশন',
  'আর্কিটেকচার',
  'Intermediate',
  '২ দিন (১৪ ঘণ্টা)',
  'লাইভ সেমিনার ও ল্যাব',
  'সফটওয়্যার ইঞ্জিনিয়ার ও টেকনিক্যাল লিড',
  'OpenAPI 3.0 স্পেসিফিকেশনসহ মানসম্মত REST API ডিজাইন করুন এবং ইউনিট টেস্ট ও HTTP ইন্টিগ্রেশন টেস্টের মাধ্যমে যাচাই করা শিখুন।',
  '["মডিউল ১: রিসোর্স মডেলিং, পেজিনেশন ও এরর হ্যান্ডলিং","মডিউল ২: OpenAPI / Swagger দিয়ে কন্ট্র্যাক্ট-ফার্স্ট ডকুমেন্টেশন","মডিউল ৩: ডোমেইন লজিকের আলাদা ইউনিট টেস্টিং","মডিউল ৪: বিচ্ছিন্ন ডেটাবেসে এন্ড-টু-এন্ড ইন্টিগ্রেশন টেস্টিং"]',
  '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  1
),
(
  4,
  'TRN-401',
  'Terraform HCL ও CI/CD দিয়ে ইনফ্রাস্ট্রাকচার অটোমেশন',
  'অবকাঠামো',
  'Advanced',
  '৩ দিন (২১ ঘণ্টা)',
  'হাতে-কলমে ব্যাচ',
  'প্ল্যাটফর্ম, DevOps ও ব্যাকএন্ড ইঞ্জিনিয়ার',
  'Terraform HCL মডিউল, অটোমেটেড ডিপ্লয়মেন্ট গেট এবং নিরাপদ সিক্রেট ম্যানেজমেন্ট ব্যবহার করে অডিটযোগ্য ক্লাউড পরিবেশ তৈরি করুন।',
  '["মডিউল ১: ডিক্লারেটিভ আর্কিটেকচার ও HCL মডিউল গঠন","মডিউল ২: রিমোট স্টেট ম্যানেজমেন্ট, লকিং ও ড্রিফট শনাক্তকরণ","মডিউল ৩: ম্যানেজড SQL ইনস্ট্যান্স ও স্বয়ংক্রিয় ব্যাকআপ সেটআপ","মডিউল ৪: কন্টিনিউয়াস ইন্টিগ্রেশন ও ধাপে ধাপে প্রোডাকশন ডিপ্লয়মেন্ট"]',
  '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
  1
),
(
  5,
  'TRN-105',
  'React ও Tailwind CSS দিয়ে আধুনিক ফ্রন্টএন্ড আর্কিটেকচার',
  'ফ্রন্টএন্ড',
  'Foundational',
  '২ দিন (১৪ ঘণ্টা)',
  'লাইভ সেমিনার ও ল্যাব',
  'ফ্রন্টএন্ড ও ফুল-স্ট্যাক ডেভেলপার',
  'মডুলার কম্পোনেন্ট, সিমান্টিক HTML এবং পরিচ্ছন্ন CSS আর্কিটেকচার ব্যবহার করে রেসপন্সিভ ও সহজবোধ্য React ইন্টারফেস তৈরি করুন।',
  '["মডিউল ১: সিমান্টিক গঠন, অ্যাক্সেসিবিলিটি ও কনট্রাস্ট","মডিউল ২: মোবাইল, ট্যাবলেট ও ডেস্কটপের জন্য রেসপন্সিভ লেআউট","মডিউল ৩: স্টেট ম্যানেজমেন্ট, ডেটা ফেচিং ও এরর হ্যান্ডলিং","মডিউল ৪: কম্পোনেন্ট যাচাই ও বিল্ড পারফরম্যান্স অপটিমাইজেশন"]',
  '/src/assets/images/classic_seminar_room_1796272463110.jpg',
  1
);

-- ----------------------------------------------------------------------------
-- Seed data: certificates
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `certificates` (
  `certificate_code`, `recipient_name`, `recipient_email`, `topic_id`, `program_title`,
  `issue_date`, `expiry_date`, `status`, `instructor_name`, `issuing_authority`, `notes`
) VALUES
(
  'CERT-2026-001',
  'তানভীর আহমেদ',
  'tanvir.ahmed@example.com.bd',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-101' LIMIT 1),
  'নিরাপদ ওয়েব ইঞ্জিনিয়ারিং এবং ডিফেন্সিভ PHP / SQL',
  '2026-03-14',
  '2029-03-14',
  'valid',
  'মোঃ রাকিবুল ইসলাম',
  'রেনেশ কম্পিউটার',
  'সকল ব্যবহারিক নিরাপত্তা ল্যাব কৃতিত্বের সাথে সম্পন্ন করেছেন।'
),
(
  'CERT-2026-002',
  'নুসরাত জাহান',
  'nusrat.jahan@example.com.bd',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-204' LIMIT 1),
  'রিলেশনাল ডেটাবেস ইনডেক্সিং ও হাই-অ্যাভেইলেবিলিটি MySQL',
  '2026-05-22',
  '2029-05-22',
  'valid',
  'মোঃ রাকিবুল ইসলাম',
  'রেনেশ কম্পিউটার',
  'MySQL ইনডেক্সিং ও রিকভারি মূল্যায়নে উত্তীর্ণ হয়েছেন।'
),
(
  'CERT-2026-003',
  'সাব্বির হোসেন',
  'sabbir.hossain@example.com.bd',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-401' LIMIT 1),
  'Terraform HCL ও CI/CD দিয়ে ইনফ্রাস্ট্রাকচার অটোমেশন',
  '2026-08-10',
  NULL,
  'valid',
  'তাসনিম সুলতানা, প্রধান প্রশিক্ষক',
  'রেনেশ কম্পিউটার',
  'Terraform HCL ও CI/CD পাইপলাইন কোর্স সম্পন্ন করেছেন।'
),
(
  'CERT-2023-088',
  'মাহমুদুল হাসান',
  'mahmud.hasan@example.com.bd',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-302' LIMIT 1),
  'API ডিজাইন, OpenAPI (Swagger) ও টেস্ট-ড্রিভেন ইন্টিগ্রেশন',
  '2023-02-18',
  '2025-02-18',
  'valid',
  'মোঃ রাকিবুল ইসলাম',
  'রেনেশ কম্পিউটার',
  'সার্টিফিকেটের মেয়াদ শেষ হয়েছে; নবায়নের জন্য উপযুক্ত।'
),
(
  'CERT-2025-019',
  'ফারহান সাদিক',
  'farhan.sadiq@example.com.bd',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-101' LIMIT 1),
  'নিরাপদ ওয়েব ইঞ্জিনিয়ারিং এবং ডিফেন্সিভ PHP / SQL',
  '2025-06-05',
  '2028-06-05',
  'revoked',
  'মোঃ রাকিবুল ইসলাম',
  'রেনেশ কম্পিউটার',
  'পুনরায় সনদ ইস্যু করায় পূর্বের সনদটি বাতিল করা হয়েছে।'
);

-- ----------------------------------------------------------------------------
-- Seed data: admin_users (Default Admin: admin@renesacomputer.com / RenesaAdmin@2026)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `admin_users` (`email`, `role`, `password_hash`) VALUES (
  'admin@renesacomputer.com',
  'Super Admin',
  '$2y$12$Oj3GO8VRFXu035/Xf4s4LeNBz7YgiB19FdmsL.slzjYtLBcUuf93m'
);
