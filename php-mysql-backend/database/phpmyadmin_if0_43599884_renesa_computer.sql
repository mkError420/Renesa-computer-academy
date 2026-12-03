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
  `tagline` VARCHAR(180) NOT NULL,
  `hero_heading` VARCHAR(200) NOT NULL,
  `hero_summary` TEXT NOT NULL,
  `contact_email` VARCHAR(140) NOT NULL,
  `office_location` VARCHAR(120) NOT NULL,
  `office_hours` VARCHAR(120) NOT NULL,
  `issuing_authority` VARCHAR(140) NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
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
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_services_published_order` (`is_published`, `sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_topics_course_code` (`course_code`),
  INDEX `idx_topics_published_cat_level` (`is_published`, `category`, `level`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_admin_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
-- Seed data: site_settings
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `site_settings` (
  `id`, `practice_name`, `tagline`, `hero_heading`, `hero_summary`,
  `contact_email`, `office_location`, `office_hours`, `issuing_authority`
) VALUES (
  1,
  'Renesh Computer',
  'Systems Architecture, Security Engineering & Technical Education',
  'Disciplined engineering advisory and accredited technical training.',
  'We partner with engineering leadership to strengthen software architecture, harden relational data systems, and deliver rigorous practitioner training backed by verifiable credentials.',
  'inquiries@renesacomputer.example',
  'Boston & Remote Worldwide',
  'Monday – Friday, 09:00 – 17:30 EST',
  'Renesh Computer'
);

UPDATE `site_settings`
   SET `practice_name` = 'Renesh Computer',
       `issuing_authority` = 'Renesh Computer'
 WHERE `id` = 1
   AND `practice_name` IN ('Alden Advisory', 'Renesa Computer');

-- ----------------------------------------------------------------------------
-- Seed data: services
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `services` (
  `id`, `title`, `category`, `engagement_model`, `typical_duration`, `summary`,
  `deliverables_json`, `sort_order`, `is_published`
) VALUES
(
  1,
  'Database Architecture & Query Optimization',
  'Data Systems',
  'Fixed-Scope Audit',
  '3 – 5 Weeks',
  'Comprehensive review of relational schemas, indexing strategies, query execution plans, and transactional isolation for high-throughput MySQL and PostgreSQL workloads.',
  '["Normalized schema & composite index remediation blueprint","Query plan profiling and slow-query elimination report","Automated backup, point-in-time recovery, and failover runbook","Load-tested benchmark validation prior to production rollout"]',
  1,
  1
),
(
  2,
  'Application Security & Defensive Engineering Review',
  'Security',
  'Advisory Retainer',
  '4 – 6 Weeks',
  'End-to-end threat modeling, code-level security audits, parameterized data access verification, and authentication architecture hardening across web and API surfaces.',
  '["Threat model and trust-boundary architecture documentation","SQL injection, access control, and session security verification","OpenAPI contract hardening and input validation test suite","Executive remediation roadmap prioritized by operational risk"]',
  2,
  1
),
(
  3,
  'Cloud Infrastructure & Automated Delivery Pipelines',
  'Infrastructure',
  'Implementation Partner',
  '6 – 8 Weeks',
  'Codifying reproducible cloud environments using Terraform HCL modules paired with continuous integration, automated test gates, and zero-downtime deployment pipelines.',
  '["Modular Terraform HCL configurations with remote state locking","CI/CD pipeline enforcing linting, unit tests, and integration checks","Automated off-site database backup scheduling and restoration drills","Operator handover documentation and team pairing workshops"]',
  3,
  1
),
(
  4,
  'Custom Curriculum & Engineering Team Enablement',
  'Education',
  'Private Cohort',
  '2 – 4 Days per Track',
  'Tailored instructor-led workshops built around your production stack, culminating in practical capstones and publicly verifiable completion certificates.',
  '["Role-calibrated curriculum and hands-on lab repositories","Live code review clinics on real internal engineering scenarios","Written assessment rubric and practical capability evaluation","Registry-backed completion credentials for every qualified participant"]',
  4,
  1
);

-- ----------------------------------------------------------------------------
-- Seed data: training_topics
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `training_topics` (
  `id`, `course_code`, `title`, `category`, `level`, `duration`, `format`,
  `audience`, `summary`, `syllabus_json`, `is_published`
) VALUES
(
  1,
  'TRN-101',
  'Secure Web Engineering & Defensive PHP / SQL',
  'Security',
  'Intermediate',
  '3 Days (21 Hours)',
  'Live Seminar & Labs',
  'Backend & Full-Stack Engineers',
  'Master prepared statements, defense-in-depth input validation, cryptographic session design, and resilient API boundaries for production web applications.',
  '["Module 1: Threat Modeling Web Entry Points and Trust Boundaries","Module 2: Native Prepared Statements and Parameterized SQL Patterns","Module 3: Authentication, Password Hashing, and Session Lifecycle","Module 4: Automated Security Regression & Integration Testing"]',
  1
),
(
  2,
  'TRN-204',
  'Relational Database Indexing & High-Availability MySQL',
  'Data Systems',
  'Advanced',
  '2 Days (14 Hours)',
  'Instructor-Led Workshop',
  'Senior Engineers & Database Administrators',
  'Deep dive into B-tree index selectivity, composite index ordering, InnoDB transaction internals, query execution diagnostics, and zero-loss backup architectures.',
  '["Module 1: B-Tree Internals, Selectivity, and Covering Indexes","Module 2: Diagnosing Execution Plans and Lock Contention","Module 3: Schema Evolution Without Downtime","Module 4: Automated Backups, Point-in-Time Recovery, and Drills"]',
  1
),
(
  3,
  'TRN-302',
  'API Design, OpenAPI (Swagger) & Test-Driven Integration',
  'Architecture',
  'Intermediate',
  '2 Days (14 Hours)',
  'Live Seminar & Labs',
  'Software Engineers & Technical Leads',
  'Design consistent REST interfaces documented with OpenAPI 3.0 specifications, supported by independent unit tests and repeatable HTTP integration suites.',
  '["Module 1: Resource Modeling, Pagination, and Error Semantics","Module 2: Contract-First Documentation with OpenAPI / Swagger","Module 3: Unit Testing Domain Logic in Isolation","Module 4: End-to-End Integration Testing Against Isolated Databases"]',
  1
),
(
  4,
  'TRN-401',
  'Infrastructure as Code with Terraform HCL & CI/CD',
  'Infrastructure',
  'Advanced',
  '3 Days (21 Hours)',
  'Hands-On Cohort',
  'Platform, DevOps & Backend Engineers',
  'Build auditable, version-controlled cloud environments using Terraform HCL modules, automated deployment gates, and secure secret injection workflows.',
  '["Module 1: Declarative Architecture and HCL Module Composition","Module 2: Remote State Management, Locking, and Drift Detection","Module 3: Provisioning Managed SQL Instances & Automated Backups","Module 4: Continuous Integration & Staged Production Deployments"]',
  1
),
(
  5,
  'TRN-105',
  'Clean Frontend Architecture with React & Tailwind CSS',
  'Frontend',
  'Foundational',
  '2 Days (14 Hours)',
  'Live Seminar & Labs',
  'Frontend & Full-Stack Developers',
  'Construct accessible, responsive, high-legibility React interfaces using modular component boundaries, semantic HTML, and disciplined CSS architecture.',
  '["Module 1: Semantic Structure, Keyboard Accessibility, and Contrast","Module 2: Responsive Layouts Across Mobile, Tablet, and Desktop","Module 3: State Management, Data Fetching, and Error Isolation","Module 4: Component Verification and Build Performance Hygiene"]',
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
  'Eleanor Vance',
  'e.vance@northbridge.example',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-101' LIMIT 1),
  'Secure Web Engineering & Defensive PHP / SQL',
  '2026-03-14',
  '2029-03-14',
  'valid',
  'Dr. Arthur Alden',
  'Renesh Computer',
  'Completed all practical security assessment labs with distinction.'
),
(
  'CERT-2026-002',
  'Marcus Chen',
  'm.chen@harborline.example',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-204' LIMIT 1),
  'Relational Database Indexing & High-Availability MySQL',
  '2026-05-22',
  '2029-05-22',
  'valid',
  'Dr. Arthur Alden',
  'Renesh Computer',
  'Passed MySQL indexing and recovery capstone evaluation.'
),
(
  'CERT-2026-003',
  'Nadia Al-Mansoor',
  'n.almansoor@meridianlabs.example',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-401' LIMIT 1),
  'Infrastructure as Code with Terraform HCL & CI/CD',
  '2026-08-10',
  NULL,
  'valid',
  'Claire Thornton, Principal Engineer',
  'Renesh Computer',
  'Completed Terraform HCL and CI/CD pipeline track.'
),
(
  'CERT-2023-088',
  'David Kowalski',
  'd.kowalski@veritas-eng.example',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-302' LIMIT 1),
  'API Design, OpenAPI (Swagger) & Test-Driven Integration',
  '2023-02-18',
  '2025-02-18',
  'valid',
  'Dr. Arthur Alden',
  'Renesh Computer',
  'Validity period elapsed; eligible for renewal cohort.'
),
(
  'CERT-2025-019',
  'Samuel Okafor',
  's.okafor@example.org',
  (SELECT `id` FROM `training_topics` WHERE `course_code` = 'TRN-101' LIMIT 1),
  'Secure Web Engineering & Defensive PHP / SQL',
  '2025-06-05',
  '2028-06-05',
  'revoked',
  'Dr. Arthur Alden',
  'Renesh Computer',
  'Revoked following administrative credential re-issuance.'
);

-- ----------------------------------------------------------------------------
-- Seed data: admin_users (Default Admin: admin@renesacomputer.com / RenesaAdmin@2026)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `admin_users` (`email`, `password_hash`) VALUES (
  'admin@renesacomputer.com',
  '$2y$12$Oj3GO8VRFXu035/Xf4s4LeNBz7YgiB19FdmsL.slzjYtLBcUuf93m'
);
