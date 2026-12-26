/**
 * Relational SQL database layer built on SQLite (better-sqlite3) with WAL mode,
 * foreign-key enforcement, explicit B-tree indexing, 100% parameterized prepared
 * statements to prevent SQL injection, and safe JSON backup snapshots.
 */
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminDashboardStats,
  AdminRole,
  AdminUserRecord,
  AboutPageData,
  AboutTeamMember,
  BackupRecord,
  CertificateRecord,
  CertificateStatus,
  CertificateVerificationResponse,
  JobCategory,
  JobCircular,
  OnlineServiceItem,
  PublicOverviewResponse,
  ServiceItem,
  SiteSettings,
  ToolAccessUser,
  ToolItem,
  ToolType,
  TopicLevel,
  TrainingTopic,
  VerificationLogItem,
} from '../shared/types.ts';
import type {
  CertificateInput,
  AboutPageInput,
  AboutTeamMemberInput,
  JobCircularInput,
  OnlineServiceInput,
  ServiceInput,
  SettingsInput,
  ToolInput,
  TopicInput,
} from './validation.ts';
import { DEFAULT_ONLINE_SERVICES_SEED } from './onlineServicesSeed.ts';
import { DEFAULT_TOOLS_SEED } from './toolsSeed.ts';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_ABOUT_HEADING,
  DEFAULT_ABOUT_IMAGE_URL,
  DEFAULT_LOGO_HEIGHT,
  DEFAULT_LOGO_IMAGE_URL,
  DEFAULT_LOGO_WIDTH,
  DEFAULT_SERVICES_IMAGE_URL,
  DEFAULT_TRAINING_IMAGE_URL,
  DEFAULT_WHATSAPP_NUMBER,
  isSafeBackupFilename,
  normalizeCertificateCode,
} from './validation.ts';
import { hashPassword } from './security.ts';

interface ServiceRow {
  id: number;
  title: string;
  category: string;
  engagement_model: string;
  typical_duration: string;
  summary: string;
  deliverables_json: string;
  cover_image_url: string;
  sort_order: number;
  is_published: number;
  created_at: string;
  updated_at: string;
}

interface TopicRow {
  id: number;
  course_code: string;
  title: string;
  category: string;
  level: TopicLevel;
  duration: string;
  format: string;
  audience: string;
  summary: string;
  syllabus_json: string;
  cover_image_url: string;
  is_published: number;
  created_at: string;
  updated_at: string;
}

interface CertificateRow {
  id: number;
  certificate_code: string;
  recipient_name: string;
  recipient_email: string;
  topic_id: number | null;
  program_title: string;
  issue_date: string;
  expiry_date: string | null;
  status: CertificateStatus;
  instructor_name: string;
  issuing_authority: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface SettingsRow {
  practice_name: string;
  tagline: string;
  hero_heading: string;
  hero_summary: string;
  about_heading: string;
  about_content: string;
  about_image_url: string;
  contact_email: string;
  whatsapp_number: string;
  office_location: string;
  office_hours: string;
  issuing_authority: string;
  logo_image_url: string;
  logo_width: number;
  logo_height: number;
  services_image_url: string;
  training_image_url: string;
  updated_at: string;
}

interface AboutTeamMemberRow {
  id: number;
  name: string;
  role: string;
  bio: string;
  image_url: string;
  sort_order: number;
  is_published: number;
  created_at: string;
  updated_at: string;
}

interface JobCircularRow {
  id: number;
  title: string;
  category: JobCategory;
  description: string;
  image_url: string;
  sort_order: number;
  is_published: number;
  created_at: string;
  updated_at: string;
}

interface ToolRow {
  id: number;
  slug: string;
  title: string;
  category: string;
  section_name: string;
  description: string;
  icon: string;
  accent_color: string;
  badge: string;
  tool_type: ToolType;
  external_url: string;
  sort_order: number;
  is_featured: number;
  is_published: number;
  created_at: string;
  updated_at: string;
}

interface AdminUserRow {
  id: number;
  email: string;
  role: AdminRole;
  password_hash: string;
  created_at: string;
}

interface ToolAccessUserRow {
  id: number;
  username: string;
  password_hash: string;
  is_active: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface OnlineServiceRow {
  id: number;
  title: string;
  category: string;
  url: string;
  description: string;
  icon: string;
  accent_color: string;
  sort_order: number;
  is_published: number;
  created_at: string;
  updated_at: string;
}

function mapOnlineServiceRow(row: OnlineServiceRow): OnlineServiceItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    url: row.url,
    description: row.description || '',
    icon: row.icon || 'globe',
    accentColor: row.accent_color || '#0f766e',
    sortOrder: row.sort_order,
    isPublished: row.is_published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapToolAccessUserRow(row: ToolAccessUserRow): ToolAccessUser {
  return {
    id: row.id,
    username: row.username,
    isActive: row.is_active === 1,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface VerificationLogRow {
  id: number;
  certificate_code: string;
  outcome: string;
  checked_at: string;
}

function parseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function mapServiceRow(row: ServiceRow): ServiceItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    engagementModel: row.engagement_model,
    typicalDuration: row.typical_duration,
    summary: row.summary,
    deliverables: parseJsonArray(row.deliverables_json),
    coverImageUrl: row.cover_image_url || '',
    sortOrder: row.sort_order,
    isPublished: row.is_published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTopicRow(row: TopicRow): TrainingTopic {
  return {
    id: row.id,
    courseCode: row.course_code,
    title: row.title,
    category: row.category,
    level: row.level,
    duration: row.duration,
    format: row.format,
    audience: row.audience,
    summary: row.summary,
    syllabus: parseJsonArray(row.syllabus_json),
    coverImageUrl: row.cover_image_url || '',
    isPublished: row.is_published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCertificateRow(row: CertificateRow): CertificateRecord {
  return {
    id: row.id,
    certificateCode: row.certificate_code,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    topicId: row.topic_id,
    programTitle: row.program_title,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date,
    status: row.status,
    instructorName: row.instructor_name,
    issuingAuthority: row.issuing_authority,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSettingsRow(row: SettingsRow): SiteSettings {
  return {
    practiceName: row.practice_name,
    tagline: row.tagline,
    heroHeading: row.hero_heading,
    heroSummary: row.hero_summary,
    aboutHeading: row.about_heading || DEFAULT_ABOUT_HEADING,
    aboutContent: row.about_content || DEFAULT_ABOUT_CONTENT,
    aboutImageUrl: row.about_image_url || DEFAULT_ABOUT_IMAGE_URL,
    contactEmail: row.contact_email,
    whatsappNumber: row.whatsapp_number ?? DEFAULT_WHATSAPP_NUMBER,
    officeLocation: row.office_location,
    officeHours: row.office_hours,
    issuingAuthority: row.issuing_authority,
    logoImageUrl: row.logo_image_url || DEFAULT_LOGO_IMAGE_URL,
    logoWidth: Number(row.logo_width) || DEFAULT_LOGO_WIDTH,
    logoHeight: Number(row.logo_height) || DEFAULT_LOGO_HEIGHT,
    servicesImageUrl: row.services_image_url || DEFAULT_SERVICES_IMAGE_URL,
    trainingImageUrl: row.training_image_url || DEFAULT_TRAINING_IMAGE_URL,
    updatedAt: row.updated_at,
  };
}

function mapAboutTeamMemberRow(row: AboutTeamMemberRow): AboutTeamMember {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    bio: row.bio || '',
    imageUrl: row.image_url || '',
    sortOrder: row.sort_order,
    isPublished: row.is_published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapToolRow(row: ToolRow): ToolItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    sectionName: row.section_name || 'All Tools',
    description: row.description || '',
    icon: row.icon || 'wrench',
    accentColor: row.accent_color || '#4f46e5',
    badge: row.badge || '',
    toolType: row.tool_type === 'external' ? 'external' : 'builtin',
    externalUrl: row.external_url || '',
    sortOrder: row.sort_order,
    isFeatured: row.is_featured === 1,
    isPublished: row.is_published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapJobCircularRow(row: JobCircularRow): JobCircular {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description || '',
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    isPublished: row.is_published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Evaluates a certificate's effective status based on explicit revocation and expiry date.
 */
export function resolveEffectiveCertificateStatus(
  status: CertificateStatus,
  expiryDate: string | null,
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): CertificateStatus {
  if (status === 'revoked') {
    return 'revoked';
  }
  if (status === 'expired') {
    return 'expired';
  }
  if (expiryDate && expiryDate < referenceDateIso) {
    return 'expired';
  }
  return 'valid';
}

export function createDatabase(dbFilePath?: string) {
  const targetPath = dbFilePath || process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'alden.db');

  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = new Database(targetPath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  // Schema creation with normalized foreign keys and explicit B-tree indexes
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      practice_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      hero_heading TEXT NOT NULL,
      hero_summary TEXT NOT NULL,
      about_heading TEXT NOT NULL DEFAULT 'আমাদের কথা',
      about_content TEXT NOT NULL DEFAULT 'রেনেশ কম্পিউটার বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ প্রদান করে। আমাদের প্রশিক্ষণ কোর্স শেষে অনলাইনে যাচাইযোগ্য সার্টিফিকেট প্রদান করা হয়।',
      about_image_url TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL DEFAULT '+880 1792-785028',
      office_location TEXT NOT NULL,
      office_hours TEXT NOT NULL,
      issuing_authority TEXT NOT NULL,
      logo_image_url TEXT NOT NULL DEFAULT '',
      logo_width INTEGER NOT NULL DEFAULT 240,
      logo_height INTEGER NOT NULL DEFAULT 48,
      services_image_url TEXT NOT NULL DEFAULT '/src/assets/images/classic_advisory_hall_1796272461351.jpg',
      training_image_url TEXT NOT NULL DEFAULT '/src/assets/images/classic_seminar_room_1796272463110.jpg',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      engagement_model TEXT NOT NULL,
      typical_duration TEXT NOT NULL,
      summary TEXT NOT NULL,
      deliverables_json TEXT NOT NULL,
      cover_image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS training_topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('Foundational', 'Intermediate', 'Advanced', 'Executive')),
      duration TEXT NOT NULL,
      format TEXT NOT NULL,
      audience TEXT NOT NULL,
      summary TEXT NOT NULL,
      syllabus_json TEXT NOT NULL,
      cover_image_url TEXT NOT NULL DEFAULT '',
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS about_team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_circulars (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Govt' CHECK (category IN ('Govt', 'Non-Govt')),
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      section_name TEXT NOT NULL DEFAULT 'All Tools',
      description TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'wrench',
      accent_color TEXT NOT NULL DEFAULT '#4f46e5',
      badge TEXT NOT NULL DEFAULT '',
      tool_type TEXT NOT NULL DEFAULT 'builtin' CHECK (tool_type IN ('builtin', 'external')),
      external_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_code TEXT NOT NULL UNIQUE,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      topic_id INTEGER NULL REFERENCES training_topics(id) ON DELETE SET NULL,
      program_title TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      expiry_date TEXT NULL,
      status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'revoked', 'expired')),
      instructor_name TEXT NOT NULL,
      issuing_authority TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'Super Admin',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tool_access_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS online_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'globe',
      accent_color TEXT NOT NULL DEFAULT '#0f766e',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_online_services_published_order
      ON online_services(is_published, sort_order, id);

    CREATE TABLE IF NOT EXISTS verification_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_code TEXT NOT NULL,
      outcome TEXT NOT NULL,
      checked_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_services_published_order
      ON services(is_published, sort_order, id);

    CREATE INDEX IF NOT EXISTS idx_topics_published_cat_level
      ON training_topics(is_published, category, level);

    CREATE INDEX IF NOT EXISTS idx_topics_code
      ON training_topics(course_code);

    CREATE INDEX IF NOT EXISTS idx_about_team_published_order
      ON about_team_members(is_published, sort_order, id);

    CREATE INDEX IF NOT EXISTS idx_job_circulars_published_cat_order
      ON job_circulars(is_published, category, sort_order, id);

    CREATE INDEX IF NOT EXISTS idx_tools_published_order
      ON tools(is_published, sort_order, id);

    CREATE INDEX IF NOT EXISTS idx_tools_category
      ON tools(category);

    CREATE INDEX IF NOT EXISTS idx_certificates_code
      ON certificates(certificate_code);

    CREATE INDEX IF NOT EXISTS idx_certificates_status
      ON certificates(status);

    CREATE INDEX IF NOT EXISTS idx_certificates_topic_id
      ON certificates(topic_id);

    CREATE INDEX IF NOT EXISTS idx_verification_logs_code_time
      ON verification_logs(certificate_code, checked_at DESC);
  `);

  const adminCols = sqlite.prepare('PRAGMA table_info(admin_users)').all() as Array<{ name: string }>;
  if (!adminCols.some((c) => c.name === 'role')) {
    sqlite.exec("ALTER TABLE admin_users ADD COLUMN role TEXT NOT NULL DEFAULT 'Super Admin'");
  }

  const settingsCols = sqlite.prepare('PRAGMA table_info(site_settings)').all() as Array<{ name: string }>;
  if (!settingsCols.some((c) => c.name === 'whatsapp_number')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN whatsapp_number TEXT NOT NULL DEFAULT '${DEFAULT_WHATSAPP_NUMBER}'`);
  }
  if (!settingsCols.some((c) => c.name === 'services_image_url')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN services_image_url TEXT NOT NULL DEFAULT '${DEFAULT_SERVICES_IMAGE_URL}'`);
  }
  if (!settingsCols.some((c) => c.name === 'about_heading')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN about_heading TEXT NOT NULL DEFAULT '${DEFAULT_ABOUT_HEADING}'`);
  }
  if (!settingsCols.some((c) => c.name === 'about_content')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN about_content TEXT NOT NULL DEFAULT '${DEFAULT_ABOUT_CONTENT}'`);
  }
  if (!settingsCols.some((c) => c.name === 'about_image_url')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN about_image_url TEXT NOT NULL DEFAULT '${DEFAULT_ABOUT_IMAGE_URL}'`);
  }
  if (!settingsCols.some((c) => c.name === 'logo_image_url')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN logo_image_url TEXT NOT NULL DEFAULT '${DEFAULT_LOGO_IMAGE_URL}'`);
  }
  if (!settingsCols.some((c) => c.name === 'logo_width')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN logo_width INTEGER NOT NULL DEFAULT ${DEFAULT_LOGO_WIDTH}`);
  }
  if (!settingsCols.some((c) => c.name === 'logo_height')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN logo_height INTEGER NOT NULL DEFAULT ${DEFAULT_LOGO_HEIGHT}`);
  }

  const serviceCols = sqlite.prepare('PRAGMA table_info(services)').all() as Array<{ name: string }>;
  if (!serviceCols.some((c) => c.name === 'cover_image_url')) {
    sqlite.exec("ALTER TABLE services ADD COLUMN cover_image_url TEXT NOT NULL DEFAULT ''");
  }

  const topicCols = sqlite.prepare('PRAGMA table_info(training_topics)').all() as Array<{ name: string }>;
  if (!topicCols.some((c) => c.name === 'cover_image_url')) {
    sqlite.exec("ALTER TABLE training_topics ADD COLUMN cover_image_url TEXT NOT NULL DEFAULT ''");
  }
  if (!settingsCols.some((c) => c.name === 'training_image_url')) {
    sqlite.exec(`ALTER TABLE site_settings ADD COLUMN training_image_url TEXT NOT NULL DEFAULT '${DEFAULT_TRAINING_IMAGE_URL}'`);
  }

  seedInitialData(sqlite);

  // Prepared statements (100% parameterized queries — zero string interpolation)
  const stmtGetSettings = sqlite.prepare('SELECT * FROM site_settings WHERE id = 1');
  const stmtUpdateSettings = sqlite.prepare(`
    UPDATE site_settings
    SET practice_name = ?,
        tagline = ?,
        hero_heading = ?,
        hero_summary = ?,
        contact_email = ?,
        whatsapp_number = ?,
        office_location = ?,
        office_hours = ?,
        issuing_authority = ?,
        logo_image_url = ?,
        logo_width = ?,
        logo_height = ?,
        services_image_url = ?,
        training_image_url = ?,
        updated_at = datetime('now')
    WHERE id = 1
  `);
  const stmtUpdateAboutPage = sqlite.prepare(`
    UPDATE site_settings
    SET about_heading = ?,
        about_content = ?,
        about_image_url = ?,
        updated_at = datetime('now')
    WHERE id = 1
  `);
  const stmtListPublishedAboutTeam = sqlite.prepare(
    'SELECT * FROM about_team_members WHERE is_published = 1 ORDER BY sort_order ASC, id ASC'
  );
  const stmtListAllAboutTeam = sqlite.prepare(
    'SELECT * FROM about_team_members ORDER BY sort_order ASC, id ASC'
  );
  const stmtGetAboutTeamMember = sqlite.prepare('SELECT * FROM about_team_members WHERE id = ?');
  const stmtInsertAboutTeamMember = sqlite.prepare(`
    INSERT INTO about_team_members (
      name, role, bio, image_url, sort_order, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateAboutTeamMember = sqlite.prepare(`
    UPDATE about_team_members
    SET name = ?, role = ?, bio = ?, image_url = ?, sort_order = ?,
        is_published = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteAboutTeamMember = sqlite.prepare('DELETE FROM about_team_members WHERE id = ?');

  const stmtListPublishedJobs = sqlite.prepare(
    'SELECT * FROM job_circulars WHERE is_published = 1 ORDER BY sort_order ASC, id DESC'
  );
  const stmtListPublishedJobsByCategory = sqlite.prepare(
    'SELECT * FROM job_circulars WHERE is_published = 1 AND category = ? ORDER BY sort_order ASC, id DESC'
  );
  const stmtListAllJobs = sqlite.prepare(
    'SELECT * FROM job_circulars ORDER BY sort_order ASC, id DESC'
  );
  const stmtGetJobCircular = sqlite.prepare('SELECT * FROM job_circulars WHERE id = ?');
  const stmtInsertJobCircular = sqlite.prepare(`
    INSERT INTO job_circulars (
      title, category, description, image_url, sort_order, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateJobCircular = sqlite.prepare(`
    UPDATE job_circulars
    SET title = ?, category = ?, description = ?, image_url = ?, sort_order = ?,
        is_published = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteJobCircular = sqlite.prepare('DELETE FROM job_circulars WHERE id = ?');

  const stmtListPublishedTools = sqlite.prepare(
    'SELECT * FROM tools WHERE is_published = 1 ORDER BY sort_order ASC, id ASC'
  );
  const stmtListAllTools = sqlite.prepare(
    'SELECT * FROM tools ORDER BY sort_order ASC, id ASC'
  );
  const stmtGetToolById = sqlite.prepare('SELECT * FROM tools WHERE id = ?');
  const stmtInsertTool = sqlite.prepare(`
    INSERT INTO tools (
      slug, title, category, section_name, description, icon, accent_color,
      badge, tool_type, external_url, sort_order, is_featured, is_published,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateTool = sqlite.prepare(`
    UPDATE tools
    SET slug = ?, title = ?, category = ?, section_name = ?, description = ?,
        icon = ?, accent_color = ?, badge = ?, tool_type = ?, external_url = ?,
        sort_order = ?, is_featured = ?, is_published = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteTool = sqlite.prepare('DELETE FROM tools WHERE id = ?');

  const stmtListPublishedServices = sqlite.prepare(
    'SELECT * FROM services WHERE is_published = 1 ORDER BY sort_order ASC, id ASC'
  );
  const stmtListAllServices = sqlite.prepare(
    'SELECT * FROM services ORDER BY sort_order ASC, id ASC'
  );
  const stmtGetServiceById = sqlite.prepare('SELECT * FROM services WHERE id = ?');
  const stmtInsertService = sqlite.prepare(`
    INSERT INTO services (
      title, category, engagement_model, typical_duration, summary,
      deliverables_json, cover_image_url, sort_order, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateService = sqlite.prepare(`
    UPDATE services
    SET title = ?,
        category = ?,
        engagement_model = ?,
        typical_duration = ?,
        summary = ?,
        deliverables_json = ?,
        cover_image_url = ?,
        sort_order = ?,
        is_published = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteService = sqlite.prepare('DELETE FROM services WHERE id = ?');

  const stmtListPublishedTopics = sqlite.prepare(
    'SELECT * FROM training_topics WHERE is_published = 1 ORDER BY course_code ASC, id ASC'
  );
  const stmtListAllTopics = sqlite.prepare(
    'SELECT * FROM training_topics ORDER BY course_code ASC, id ASC'
  );
  const stmtGetTopicById = sqlite.prepare('SELECT * FROM training_topics WHERE id = ?');
  const stmtInsertTopic = sqlite.prepare(`
    INSERT INTO training_topics (
      course_code, title, category, level, duration, format, audience,
      summary, syllabus_json, cover_image_url, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateTopic = sqlite.prepare(`
    UPDATE training_topics
    SET course_code = ?,
        title = ?,
        category = ?,
        level = ?,
        duration = ?,
        format = ?,
        audience = ?,
        summary = ?,
        syllabus_json = ?,
        cover_image_url = ?,
        is_published = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteTopic = sqlite.prepare('DELETE FROM training_topics WHERE id = ?');

  const stmtListAllCertificates = sqlite.prepare(
    'SELECT * FROM certificates ORDER BY issue_date DESC, id DESC'
  );
  const stmtGetCertificateById = sqlite.prepare('SELECT * FROM certificates WHERE id = ?');
  const stmtGetCertificateByCode = sqlite.prepare(
    'SELECT * FROM certificates WHERE certificate_code = ?'
  );
  const stmtInsertCertificate = sqlite.prepare(`
    INSERT INTO certificates (
      certificate_code, recipient_name, recipient_email, topic_id, program_title,
      issue_date, expiry_date, status, instructor_name, issuing_authority,
      notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateCertificate = sqlite.prepare(`
    UPDATE certificates
    SET certificate_code = ?,
        recipient_name = ?,
        recipient_email = ?,
        topic_id = ?,
        program_title = ?,
        issue_date = ?,
        expiry_date = ?,
        status = ?,
        instructor_name = ?,
        issuing_authority = ?,
        notes = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteCertificate = sqlite.prepare('DELETE FROM certificates WHERE id = ?');

  const stmtInsertVerificationLog = sqlite.prepare(`
    INSERT INTO verification_logs (certificate_code, outcome, checked_at)
    VALUES (?, ?, datetime('now'))
  `);
  const stmtRecentVerificationLogs = sqlite.prepare(`
    SELECT id, certificate_code, outcome, checked_at
    FROM verification_logs
    ORDER BY id DESC
    LIMIT ?
  `);

  const stmtCountAdmins = sqlite.prepare('SELECT COUNT(*) AS count FROM admin_users');
  const stmtListAdmins = sqlite.prepare('SELECT id, email, role, created_at FROM admin_users ORDER BY id ASC');
  const stmtGetAdminById = sqlite.prepare('SELECT id, email, role, created_at FROM admin_users WHERE id = ?');
  const stmtGetAdminByEmail = sqlite.prepare('SELECT * FROM admin_users WHERE lower(email) = lower(?)');
  const stmtGetFirstAdmin = sqlite.prepare('SELECT * FROM admin_users ORDER BY id ASC LIMIT 1');
  const stmtInsertAdmin = sqlite.prepare(`
    INSERT INTO admin_users (email, role, password_hash, created_at)
    VALUES (?, ?, ?, datetime('now'))
  `);
  const stmtUpdateAdminWithPassword = sqlite.prepare(`
    UPDATE admin_users SET email = ?, role = ?, password_hash = ? WHERE id = ?
  `);
  const stmtUpdateAdminWithoutPassword = sqlite.prepare(`
    UPDATE admin_users SET email = ?, role = ? WHERE id = ?
  `);
  const stmtDeleteAdmin = sqlite.prepare('DELETE FROM admin_users WHERE id = ?');

  const stmtListToolAccessUsers = sqlite.prepare(
    'SELECT * FROM tool_access_users ORDER BY id DESC'
  );
  const stmtGetToolAccessUserById = sqlite.prepare(
    'SELECT * FROM tool_access_users WHERE id = ?'
  );
  const stmtGetToolAccessUserByUsername = sqlite.prepare(
    'SELECT * FROM tool_access_users WHERE lower(username) = lower(?)'
  );
  const stmtInsertToolAccessUser = sqlite.prepare(`
    INSERT INTO tool_access_users (username, password_hash, is_active, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateToolAccessUserWithPassword = sqlite.prepare(`
    UPDATE tool_access_users
    SET username = ?, password_hash = ?, is_active = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtUpdateToolAccessUserWithoutPassword = sqlite.prepare(`
    UPDATE tool_access_users
    SET username = ?, is_active = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteToolAccessUser = sqlite.prepare('DELETE FROM tool_access_users WHERE id = ?');

  const stmtListPublishedOnlineServices = sqlite.prepare(
    'SELECT * FROM online_services WHERE is_published = 1 ORDER BY sort_order ASC, id ASC'
  );
  const stmtListAllOnlineServices = sqlite.prepare(
    'SELECT * FROM online_services ORDER BY sort_order ASC, id ASC'
  );
  const stmtGetOnlineServiceById = sqlite.prepare('SELECT * FROM online_services WHERE id = ?');
  const stmtInsertOnlineService = sqlite.prepare(`
    INSERT INTO online_services (
      title, category, url, description, icon, accent_color, sort_order, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateOnlineService = sqlite.prepare(`
    UPDATE online_services
    SET title = ?, category = ?, url = ?, description = ?, icon = ?, accent_color = ?,
        sort_order = ?, is_published = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const stmtDeleteOnlineService = sqlite.prepare('DELETE FROM online_services WHERE id = ?');

  const claimInitialAdminTx = sqlite.transaction((email: string, passwordHash: string) => {
    const existing = stmtCountAdmins.get() as { count: number };
    if (existing.count > 0) {
      return null;
    }
    const result = stmtInsertAdmin.run(email.toLowerCase(), 'Super Admin', passwordHash);
    return { id: Number(result.lastInsertRowid), email: email.toLowerCase() };
  });

  return {
    // Settings
    getSettings(): SiteSettings {
      const row = stmtGetSettings.get() as SettingsRow;
      return mapSettingsRow(row);
    },

    updateSettings(input: SettingsInput): SiteSettings {
      stmtUpdateSettings.run(
        input.practiceName,
        input.tagline,
        input.heroHeading,
        input.heroSummary,
        input.contactEmail,
        input.whatsappNumber,
        input.officeLocation,
        input.officeHours,
        input.issuingAuthority,
        input.logoImageUrl,
        input.logoWidth,
        input.logoHeight,
        input.servicesImageUrl,
        input.trainingImageUrl
      );
      return this.getSettings();
    },

    updateAboutPage(input: AboutPageInput): SiteSettings {
      stmtUpdateAboutPage.run(input.aboutHeading, input.aboutContent, input.aboutImageUrl);
      return this.getSettings();
    },

    getPublicAboutPage(): AboutPageData {
      const settings = this.getSettings();
      return {
        aboutHeading: settings.aboutHeading,
        aboutContent: settings.aboutContent,
        aboutImageUrl: settings.aboutImageUrl,
        practiceName: settings.practiceName,
        officeLocation: settings.officeLocation,
        officeHours: settings.officeHours,
        teamMembers: this.listAboutTeamMembers(false),
      };
    },

    listAboutTeamMembers(includeUnpublished: boolean): AboutTeamMember[] {
      const rows = (includeUnpublished
        ? stmtListAllAboutTeam.all()
        : stmtListPublishedAboutTeam.all()) as AboutTeamMemberRow[];
      return rows.map(mapAboutTeamMemberRow);
    },

    getAboutTeamMember(id: number): AboutTeamMember | null {
      const row = stmtGetAboutTeamMember.get(id) as AboutTeamMemberRow | undefined;
      return row ? mapAboutTeamMemberRow(row) : null;
    },

    createAboutTeamMember(input: AboutTeamMemberInput): AboutTeamMember {
      const result = stmtInsertAboutTeamMember.run(
        input.name,
        input.role,
        input.bio,
        input.imageUrl,
        input.sortOrder,
        input.isPublished ? 1 : 0
      );
      return this.getAboutTeamMember(Number(result.lastInsertRowid))!;
    },

    updateAboutTeamMember(id: number, input: AboutTeamMemberInput): AboutTeamMember | null {
      if (!this.getAboutTeamMember(id)) return null;
      stmtUpdateAboutTeamMember.run(
        input.name,
        input.role,
        input.bio,
        input.imageUrl,
        input.sortOrder,
        input.isPublished ? 1 : 0,
        id
      );
      return this.getAboutTeamMember(id);
    },

    deleteAboutTeamMember(id: number): boolean {
      return stmtDeleteAboutTeamMember.run(id).changes > 0;
    },

    // Job Circulars
    listJobCirculars(includeUnpublished: boolean, category?: JobCategory): JobCircular[] {
      if (includeUnpublished) {
        const rows = stmtListAllJobs.all() as JobCircularRow[];
        return rows.map(mapJobCircularRow);
      }
      const rows = (category
        ? stmtListPublishedJobsByCategory.all(category)
        : stmtListPublishedJobs.all()) as JobCircularRow[];
      return rows.map(mapJobCircularRow);
    },

    getJobCircular(id: number): JobCircular | null {
      const row = stmtGetJobCircular.get(id) as JobCircularRow | undefined;
      return row ? mapJobCircularRow(row) : null;
    },

    createJobCircular(input: JobCircularInput): JobCircular {
      const result = stmtInsertJobCircular.run(
        input.title,
        input.category,
        input.description,
        input.imageUrl,
        input.sortOrder,
        input.isPublished ? 1 : 0
      );
      return this.getJobCircular(Number(result.lastInsertRowid))!;
    },

    updateJobCircular(id: number, input: JobCircularInput): JobCircular | null {
      if (!this.getJobCircular(id)) return null;
      stmtUpdateJobCircular.run(
        input.title,
        input.category,
        input.description,
        input.imageUrl,
        input.sortOrder,
        input.isPublished ? 1 : 0,
        id
      );
      return this.getJobCircular(id);
    },

    deleteJobCircular(id: number): boolean {
      return stmtDeleteJobCircular.run(id).changes > 0;
    },

    // Tools Catalog
    listTools(includeUnpublished = false, filters?: { category?: string; q?: string }): ToolItem[] {
      const rows = (includeUnpublished ? stmtListAllTools.all() : stmtListPublishedTools.all()) as ToolRow[];
      let items = rows.map(mapToolRow);
      if (filters?.category && filters.category.trim() !== '' && filters.category !== 'All') {
        const cat = filters.category.trim().toLowerCase();
        items = items.filter((t) => t.category.toLowerCase() === cat);
      }
      if (filters?.q && filters.q.trim() !== '') {
        const q = filters.q.trim().toLowerCase();
        items = items.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            t.slug.toLowerCase().includes(q)
        );
      }
      return items;
    },

    getToolById(id: number): ToolItem | null {
      const row = stmtGetToolById.get(id) as ToolRow | undefined;
      return row ? mapToolRow(row) : null;
    },

    createTool(input: ToolInput): ToolItem {
      const result = stmtInsertTool.run(
        input.slug,
        input.title,
        input.category,
        input.sectionName,
        input.description,
        input.icon,
        input.accentColor,
        input.badge,
        input.toolType,
        input.externalUrl,
        input.sortOrder,
        input.isFeatured ? 1 : 0,
        input.isPublished ? 1 : 0
      );
      return this.getToolById(Number(result.lastInsertRowid))!;
    },

    updateTool(id: number, input: ToolInput): ToolItem | null {
      if (!this.getToolById(id)) return null;
      stmtUpdateTool.run(
        input.slug,
        input.title,
        input.category,
        input.sectionName,
        input.description,
        input.icon,
        input.accentColor,
        input.badge,
        input.toolType,
        input.externalUrl,
        input.sortOrder,
        input.isFeatured ? 1 : 0,
        input.isPublished ? 1 : 0,
        id
      );
      return this.getToolById(id);
    },

    deleteTool(id: number): boolean {
      return stmtDeleteTool.run(id).changes > 0;
    },

    // Public Overview
    getPublicOverview(): PublicOverviewResponse {
      const settings = this.getSettings();
      const services = this.listServices(false);
      const topics = this.listTopics(false);
      const allCerts = this.listCertificates();
      const validCerts = allCerts.filter(
        (c) => resolveEffectiveCertificateStatus(c.status, c.expiryDate) === 'valid'
      );

      const sampleCodes: Array<{ code: string; label: string }> = [];
      const firstValid = allCerts.find(
        (c) => resolveEffectiveCertificateStatus(c.status, c.expiryDate) === 'valid'
      );
      const firstExpired = allCerts.find(
        (c) => resolveEffectiveCertificateStatus(c.status, c.expiryDate) === 'expired'
      );
      const firstRevoked = allCerts.find((c) => c.status === 'revoked');

      if (firstValid) sampleCodes.push({ code: firstValid.certificateCode, label: 'Valid' });
      if (firstExpired) sampleCodes.push({ code: firstExpired.certificateCode, label: 'Expired' });
      if (firstRevoked) sampleCodes.push({ code: firstRevoked.certificateCode, label: 'Revoked' });

      return {
        settings,
        counts: {
          services: services.length,
          topics: topics.length,
          validCertificates: validCerts.length,
        },
        sampleCodes,
      };
    },

    // Services
    listServices(includeUnpublished: boolean): ServiceItem[] {
      const rows = (includeUnpublished
        ? stmtListAllServices.all()
        : stmtListPublishedServices.all()) as ServiceRow[];
      return rows.map(mapServiceRow);
    },

    getServiceById(id: number): ServiceItem | null {
      const row = stmtGetServiceById.get(id) as ServiceRow | undefined;
      return row ? mapServiceRow(row) : null;
    },

    createService(input: ServiceInput): ServiceItem {
      const result = stmtInsertService.run(
        input.title,
        input.category,
        input.engagementModel,
        input.typicalDuration,
        input.summary,
        JSON.stringify(input.deliverables),
        input.coverImageUrl ?? '',
        input.sortOrder,
        input.isPublished ? 1 : 0
      );
      return this.getServiceById(Number(result.lastInsertRowid))!;
    },

    updateService(id: number, input: ServiceInput): ServiceItem | null {
      const existing = this.getServiceById(id);
      if (!existing) return null;
      stmtUpdateService.run(
        input.title,
        input.category,
        input.engagementModel,
        input.typicalDuration,
        input.summary,
        JSON.stringify(input.deliverables),
        input.coverImageUrl ?? '',
        input.sortOrder,
        input.isPublished ? 1 : 0,
        id
      );
      return this.getServiceById(id);
    },

    deleteService(id: number): boolean {
      const result = stmtDeleteService.run(id);
      return result.changes > 0;
    },

    // Training Topics
    listTopics(includeUnpublished: boolean): TrainingTopic[] {
      const rows = (includeUnpublished
        ? stmtListAllTopics.all()
        : stmtListPublishedTopics.all()) as TopicRow[];
      return rows.map(mapTopicRow);
    },

    getTopicById(id: number): TrainingTopic | null {
      const row = stmtGetTopicById.get(id) as TopicRow | undefined;
      return row ? mapTopicRow(row) : null;
    },

    createTopic(input: TopicInput): TrainingTopic {
      const result = stmtInsertTopic.run(
        input.courseCode,
        input.title,
        input.category,
        input.level,
        input.duration,
        input.format,
        input.audience,
        input.summary,
        JSON.stringify(input.syllabus),
        input.coverImageUrl ?? '',
        input.isPublished ? 1 : 0
      );
      return this.getTopicById(Number(result.lastInsertRowid))!;
    },

    updateTopic(id: number, input: TopicInput): TrainingTopic | null {
      const existing = this.getTopicById(id);
      if (!existing) return null;
      stmtUpdateTopic.run(
        input.courseCode,
        input.title,
        input.category,
        input.level,
        input.duration,
        input.format,
        input.audience,
        input.summary,
        JSON.stringify(input.syllabus),
        input.coverImageUrl ?? '',
        input.isPublished ? 1 : 0,
        id
      );
      return this.getTopicById(id);
    },

    deleteTopic(id: number): boolean {
      const result = stmtDeleteTopic.run(id);
      return result.changes > 0;
    },

    // Certificates
    listCertificates(): CertificateRecord[] {
      const rows = stmtListAllCertificates.all() as CertificateRow[];
      return rows.map(mapCertificateRow);
    },

    getCertificateById(id: number): CertificateRecord | null {
      const row = stmtGetCertificateById.get(id) as CertificateRow | undefined;
      return row ? mapCertificateRow(row) : null;
    },

    createCertificate(input: CertificateInput): CertificateRecord {
      const result = stmtInsertCertificate.run(
        input.certificateCode,
        input.recipientName,
        input.recipientEmail,
        input.topicId ?? null,
        input.programTitle,
        input.issueDate,
        input.expiryDate ?? null,
        input.status,
        input.instructorName,
        input.issuingAuthority,
        input.notes ?? ''
      );
      return this.getCertificateById(Number(result.lastInsertRowid))!;
    },

    updateCertificate(id: number, input: CertificateInput): CertificateRecord | null {
      const existing = this.getCertificateById(id);
      if (!existing) return null;
      stmtUpdateCertificate.run(
        input.certificateCode,
        input.recipientName,
        input.recipientEmail,
        input.topicId ?? null,
        input.programTitle,
        input.issueDate,
        input.expiryDate ?? null,
        input.status,
        input.instructorName,
        input.issuingAuthority,
        input.notes ?? '',
        id
      );
      return this.getCertificateById(id);
    },

    deleteCertificate(id: number): boolean {
      const result = stmtDeleteCertificate.run(id);
      return result.changes > 0;
    },

    /**
     * Public certificate lookup by normalized ID using indexed column lookup.
     * Omits private PII (recipientEmail, notes) and records a verification audit log entry.
     */
    verifyCertificateByCode(rawCode: string): CertificateVerificationResponse {
      const checkedCode = normalizeCertificateCode(rawCode);
      const checkedAt = new Date().toISOString();
      const row = stmtGetCertificateByCode.get(checkedCode) as CertificateRow | undefined;

      if (!row) {
        stmtInsertVerificationLog.run(checkedCode, 'not_found');
        return {
          found: false,
          isValid: false,
          checkedCode,
          checkedAt,
          statusLabel: 'Record Not Found',
          message: `No certificate matching identifier "${checkedCode}" exists in the official registry.`,
          certificate: null,
        };
      }

      const cert = mapCertificateRow(row);
      const effectiveStatus = resolveEffectiveCertificateStatus(cert.status, cert.expiryDate);
      stmtInsertVerificationLog.run(checkedCode, effectiveStatus);

      let statusLabel: CertificateVerificationResponse['statusLabel'] = 'Valid Certificate';
      let message = 'This credential is authentic and active in the official registry.';

      if (effectiveStatus === 'revoked') {
        statusLabel = 'Revoked Certificate';
        message = 'This credential has been revoked by the issuing authority and is no longer valid.';
      } else if (effectiveStatus === 'expired') {
        statusLabel = 'Expired Certificate';
        message = 'This credential was legitimately issued but has passed its validity date.';
      }

      return {
        found: true,
        isValid: effectiveStatus === 'valid',
        checkedCode,
        checkedAt,
        statusLabel,
        message,
        certificate: {
          certificateCode: cert.certificateCode,
          recipientName: cert.recipientName,
          programTitle: cert.programTitle,
          issueDate: cert.issueDate,
          expiryDate: cert.expiryDate,
          status: cert.status,
          effectiveStatus,
          instructorName: cert.instructorName,
          issuingAuthority: cert.issuingAuthority,
        },
      };
    },

    // Admin Users & Auth
    hasDatabaseAdmin(): boolean {
      const row = stmtCountAdmins.get() as { count: number };
      return row.count > 0;
    },

    claimInitialAdmin(email: string, passwordHash: string) {
      return claimInitialAdminTx(email, passwordHash);
    },

    findAdminByEmail(email?: string): AdminUserRow | null {
      if (email) {
        return (stmtGetAdminByEmail.get(email) as AdminUserRow | undefined) || null;
      }
      return (stmtGetFirstAdmin.get() as AdminUserRow | undefined) || null;
    },

    listAdmins(): AdminUserRecord[] {
      const rows = stmtListAdmins.all() as Array<{
        id: number;
        email: string;
        role: AdminRole;
        created_at: string;
      }>;
      return rows.map((r) => ({
        id: r.id,
        email: r.email,
        role: r.role || 'Admin',
        createdAt: r.created_at,
      }));
    },

    getAdminById(id: number): AdminUserRecord | null {
      const r = stmtGetAdminById.get(id) as
        | { id: number; email: string; role: AdminRole; created_at: string }
        | undefined;
      return r
        ? { id: r.id, email: r.email, role: r.role || 'Admin', createdAt: r.created_at }
        : null;
    },

    createAdmin(email: string, role: AdminRole, passwordHash: string): AdminUserRecord {
      const result = stmtInsertAdmin.run(email.toLowerCase(), role, passwordHash);
      return this.getAdminById(Number(result.lastInsertRowid))!;
    },

    updateAdmin(
      id: number,
      email: string,
      role: AdminRole,
      passwordHash?: string
    ): AdminUserRecord | null {
      const existing = this.getAdminById(id);
      if (!existing) return null;
      if (passwordHash) {
        stmtUpdateAdminWithPassword.run(email.toLowerCase(), role, passwordHash, id);
      } else {
        stmtUpdateAdminWithoutPassword.run(email.toLowerCase(), role, id);
      }
      return this.getAdminById(id);
    },

    deleteAdmin(id: number): boolean {
      const result = stmtDeleteAdmin.run(id);
      return result.changes > 0;
    },

    // Tool Access Users (separate credentials for Online Tools section)
    listToolAccessUsers(): ToolAccessUser[] {
      const rows = stmtListToolAccessUsers.all() as ToolAccessUserRow[];
      return rows.map(mapToolAccessUserRow);
    },

    getToolAccessUserById(id: number): ToolAccessUser | null {
      const row = stmtGetToolAccessUserById.get(id) as ToolAccessUserRow | undefined;
      return row ? mapToolAccessUserRow(row) : null;
    },

    findToolAccessUserByUsername(username: string): ToolAccessUserRow | null {
      return (
        (stmtGetToolAccessUserByUsername.get(username.trim()) as ToolAccessUserRow | undefined) ||
        null
      );
    },

    createToolAccessUser(input: {
      username: string;
      passwordHash: string;
      isActive: boolean;
      notes: string;
    }): ToolAccessUser {
      const result = stmtInsertToolAccessUser.run(
        input.username.trim(),
        input.passwordHash,
        input.isActive ? 1 : 0,
        input.notes.trim()
      );
      return this.getToolAccessUserById(Number(result.lastInsertRowid))!;
    },

    updateToolAccessUser(
      id: number,
      input: {
        username: string;
        passwordHash?: string;
        isActive: boolean;
        notes: string;
      }
    ): ToolAccessUser | null {
      const existing = this.getToolAccessUserById(id);
      if (!existing) return null;
      if (input.passwordHash) {
        stmtUpdateToolAccessUserWithPassword.run(
          input.username.trim(),
          input.passwordHash,
          input.isActive ? 1 : 0,
          input.notes.trim(),
          id
        );
      } else {
        stmtUpdateToolAccessUserWithoutPassword.run(
          input.username.trim(),
          input.isActive ? 1 : 0,
          input.notes.trim(),
          id
        );
      }
      return this.getToolAccessUserById(id);
    },

    deleteToolAccessUser(id: number): boolean {
      const result = stmtDeleteToolAccessUser.run(id);
      return result.changes > 0;
    },

    // Online Services (Bangladesh Government Portals Directory)
    listOnlineServices(
      includeUnpublished = false,
      filters?: { category?: string; q?: string }
    ): OnlineServiceItem[] {
      const rows = (
        includeUnpublished
          ? stmtListAllOnlineServices.all()
          : stmtListPublishedOnlineServices.all()
      ) as OnlineServiceRow[];
      const items = rows.map(mapOnlineServiceRow);
      const cat = filters?.category?.trim().toLocaleLowerCase();
      const needle = filters?.q?.trim().toLocaleLowerCase();
      return items.filter((item) => {
        if (cat && cat !== 'all' && cat !== 'সব সেবা' && item.category.toLocaleLowerCase() !== cat) {
          return false;
        }
        if (needle) {
          const hay = `${item.title} ${item.category} ${item.description} ${item.url}`.toLocaleLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      });
    },

    getOnlineServiceById(id: number): OnlineServiceItem | null {
      const row = stmtGetOnlineServiceById.get(id) as OnlineServiceRow | undefined;
      return row ? mapOnlineServiceRow(row) : null;
    },

    createOnlineService(input: OnlineServiceInput): OnlineServiceItem {
      const res = stmtInsertOnlineService.run(
        input.title,
        input.category,
        input.url,
        input.description,
        input.icon,
        input.accentColor,
        input.sortOrder,
        input.isPublished ? 1 : 0
      );
      return this.getOnlineServiceById(Number(res.lastInsertRowid))!;
    },

    updateOnlineService(id: number, input: OnlineServiceInput): OnlineServiceItem | null {
      if (!this.getOnlineServiceById(id)) return null;
      stmtUpdateOnlineService.run(
        input.title,
        input.category,
        input.url,
        input.description,
        input.icon,
        input.accentColor,
        input.sortOrder,
        input.isPublished ? 1 : 0,
        id
      );
      return this.getOnlineServiceById(id);
    },

    deleteOnlineService(id: number): boolean {
      return stmtDeleteOnlineService.run(id).changes > 0;
    },

    // Dashboard & Audit Logs
    getRecentVerifications(limit: number = 12): VerificationLogItem[] {
      const rows = stmtRecentVerificationLogs.all(limit) as VerificationLogRow[];
      return rows.map((r) => ({
        id: r.id,
        certificateCode: r.certificate_code,
        outcome: r.outcome,
        checkedAt: r.checked_at,
      }));
    },

    getDashboardStats(backupDir: string): AdminDashboardStats {
      const services = this.listServices(true);
      const topics = this.listTopics(true);
      const certs = this.listCertificates();

      let validCertificates = 0;
      let revokedCertificates = 0;
      let expiredCertificates = 0;

      for (const cert of certs) {
        const eff = resolveEffectiveCertificateStatus(cert.status, cert.expiryDate);
        if (eff === 'valid') validCertificates++;
        else if (eff === 'revoked') revokedCertificates++;
        else expiredCertificates++;
      }

      const backups = this.listBackups(backupDir);

      return {
        totalServices: services.length,
        publishedServices: services.filter((s) => s.isPublished).length,
        totalTopics: topics.length,
        publishedTopics: topics.filter((t) => t.isPublished).length,
        totalCertificates: certs.length,
        validCertificates,
        revokedCertificates,
        expiredCertificates,
        recentVerifications: this.getRecentVerifications(10),
        latestBackup: backups.length > 0 ? backups[0] : null,
      };
    },

    // Backups with strict path confinement
    createBackupSnapshot(backupDir: string): BackupRecord {
      const resolvedDir = path.resolve(backupDir);
      fs.mkdirSync(resolvedDir, { recursive: true });

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup-${timestamp}.json`;
      const targetFile = path.resolve(resolvedDir, filename);

      if (!targetFile.startsWith(resolvedDir + path.sep)) {
        throw new Error('Invalid backup destination path');
      }

      const services = this.listServices(true);
      const topics = this.listTopics(true);
      const certificates = this.listCertificates();
      const aboutTeamMembers = this.listAboutTeamMembers(true);
      const jobCirculars = this.listJobCirculars(true);
      const settings = this.getSettings();

      const payload = {
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        counts: {
          services: services.length,
          topics: topics.length,
          certificates: certificates.length,
          aboutTeamMembers: aboutTeamMembers.length,
          jobCirculars: jobCirculars.length,
        },
        data: {
          settings,
          services,
          trainingTopics: topics,
          certificates,
          aboutTeamMembers,
          jobCirculars,
        },
      };

      const serialized = JSON.stringify(payload, null, 2);
      fs.writeFileSync(targetFile, serialized, 'utf8');
      const stats = fs.statSync(targetFile);

      return {
        filename,
        createdAt: payload.exportedAt,
        sizeBytes: stats.size,
        serviceCount: services.length,
        topicCount: topics.length,
        certificateCount: certificates.length,
      };
    },

    listBackups(backupDir: string): BackupRecord[] {
      const resolvedDir = path.resolve(backupDir);
      if (!fs.existsSync(resolvedDir)) {
        return [];
      }
      const files = fs
        .readdirSync(resolvedDir)
        .filter((f) => isSafeBackupFilename(f))
        .sort()
        .reverse();

      const records: BackupRecord[] = [];
      for (const filename of files) {
        const resolvedFile = path.resolve(resolvedDir, filename);
        if (!resolvedFile.startsWith(resolvedDir + path.sep)) continue;
        try {
          const stat = fs.statSync(resolvedFile);
          const parsed = JSON.parse(fs.readFileSync(resolvedFile, 'utf8')) as {
            exportedAt?: string;
            counts?: { services?: number; topics?: number; certificates?: number };
          };
          records.push({
            filename,
            createdAt: parsed.exportedAt || stat.mtime.toISOString(),
            sizeBytes: stat.size,
            serviceCount: parsed.counts?.services ?? 0,
            topicCount: parsed.counts?.topics ?? 0,
            certificateCount: parsed.counts?.certificates ?? 0,
          });
        } catch {
          // Skip unreadable files
        }
      }
      return records;
    },

    readBackupFile(backupDir: string, filename: string): string | null {
      if (!isSafeBackupFilename(filename)) {
        return null;
      }
      const resolvedDir = path.resolve(backupDir);
      const resolvedFile = path.resolve(resolvedDir, filename);
      if (!resolvedFile.startsWith(resolvedDir + path.sep)) {
        return null;
      }
      if (!fs.existsSync(resolvedFile)) {
        return null;
      }
      return fs.readFileSync(resolvedFile, 'utf8');
    },

    /**
     * Returns database schema index names for verification and test assertions.
     */
    listIndexes(): string[] {
      const rows = sqlite
        .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name")
        .all() as Array<{ name: string }>;
      return rows.map((r) => r.name);
    },

    close() {
      sqlite.close();
    },
  };
}

function seedInitialData(sqlite: Database.Database) {
  const settingsCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM site_settings').get() as { c: number }).c;
  if (settingsCount === 0) {
    sqlite
      .prepare(
        `INSERT INTO site_settings (
          id, practice_name, tagline, hero_heading, hero_summary,
          about_heading, about_content, contact_email, whatsapp_number, office_location, office_hours,
          issuing_authority, logo_image_url, services_image_url, training_image_url
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        'রেনেশ কম্পিউটার',
        'সিস্টেম আর্কিটেকচার, সফটওয়্যার নিরাপত্তা ও কারিগরি কম্পিউটার প্রশিক্ষণ',
        'নির্ভরযোগ্য কারিগরি পরামর্শ এবং মানসম্মত কম্পিউটার প্রশিক্ষণ।',
        'আমরা বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ দিয়ে থাকি—যার প্রতিটি কোর্স শেষে থাকে অনলাইনে যাচাইযোগ্য সার্টিফিকেট।',
        DEFAULT_ABOUT_HEADING,
        DEFAULT_ABOUT_CONTENT,
        'inquiries@renesacomputer.example',
        DEFAULT_WHATSAPP_NUMBER,
        'ঢাকা, বাংলাদেশ ও অনলাইন',
        'শনিবার – বৃহস্পতিবার, সকাল ০৯:০০ – সন্ধ্যা ০৬:০০',
        'রেনেশ কম্পিউটার',
        DEFAULT_LOGO_IMAGE_URL,
        DEFAULT_SERVICES_IMAGE_URL,
        DEFAULT_TRAINING_IMAGE_URL
      );
  }

  const serviceCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM services').get() as { c: number }).c;
  if (serviceCount === 0) {
    const insertService = sqlite.prepare(`
      INSERT INTO services (
        title, category, engagement_model, typical_duration, summary,
        deliverables_json, cover_image_url, sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const seedServices = [
      {
        title: 'ডেটাবেস আর্কিটেকচার ও কুয়েরি অপটিমাইজেশন',
        category: 'ডেটা সিস্টেম',
        engagementModel: 'নির্দিষ্ট মেয়াদি অডিট',
        typicalDuration: '৩ – ৫ সপ্তাহ',
        summary:
          'উচ্চ-গতির MySQL ও PostgreSQL সিস্টেমের জন্য রিলেশনাল স্কিমা, ইনডেক্সিং কৌশল, কুয়েরি এক্সিকিউশন প্ল্যান এবং ট্রানজ্যাকশনাল সুরক্ষার পূর্ণাঙ্গ পর্যালোচনা।',
        deliverables: [
          'নরমালাইজড স্কিমা ও কম্পোজিট ইনডেক্সিং নির্দেশিকা',
          'স্লো-কুয়েরি চিহ্নিতকরণ ও পারফরম্যান্স রিপোর্ট',
          'স্বয়ংক্রিয় ব্যাকআপ, পয়েন্ট-ইন-টাইম রিকভারি ও ফেইলওভার রানবুক',
          'প্রোডাকশন চালুর আগে লোড-টেস্ট ভিত্তিক যাচাইকরণ',
        ],
        coverImageUrl: DEFAULT_SERVICES_IMAGE_URL,
        sortOrder: 1,
      },
      {
        title: 'অ্যাপ্লিকেশন নিরাপত্তা ও ডিফেন্সিভ ইঞ্জিনিয়ারিং পর্যালোচনা',
        category: 'নিরাপত্তা',
        engagementModel: 'পরামর্শ সেবা',
        typicalDuration: '৪ – ৬ সপ্তাহ',
        summary:
          'ওয়েব অ্যাপ্লিকেশন এবং API নিরাপত্তার জন্য থ্রেট মডেলিং, কোড-লেভেল অডিট, প্যারামিটারাইজড ডেটাবেস অ্যাক্সেস যাচাই এবং অথেনটিকেশন সুরক্ষা।',
        deliverables: [
          'থ্রেট মডেল এবং ট্রাস্ট-বাউন্ডারি আর্কিটেকচার ডকুমেন্টেশন',
          'SQL ইনজেকশন, অ্যাক্সেস কন্ট্রোল ও সেশন নিরাপত্তা যাচাই',
          'OpenAPI কন্ট্র্যাক্ট সুরক্ষা এবং ইনপুট ভ্যালিডেশন টেস্ট স্যুইট',
          'ঝুঁকি অনুযায়ী অগ্রাধিকারভিত্তিক সমাধান নির্দেশিকা',
        ],
        coverImageUrl: DEFAULT_TRAINING_IMAGE_URL,
        sortOrder: 2,
      },
      {
        title: 'ক্লাউড অবকাঠামো ও স্বয়ংক্রিয় ডেলিভারি পাইপলাইন',
        category: 'অবকাঠামো',
        engagementModel: 'বাস্তবায়ন সহযোগী',
        typicalDuration: '৬ – ৮ সপ্তাহ',
        summary:
          'Terraform HCL মডিউল ব্যবহার করে পুনরুৎপাদনযোগ্য ক্লাউড পরিবেশ তৈরি এবং CI/CD অটোমেটেড টেস্টিং ও ডিপ্লয়মেন্ট পাইপলাইন সেটআপ।',
        deliverables: [
          'রিমোট স্টেট লকিংসহ মডুলার Terraform HCL কনফিগারেশন',
          'লিন্টিং, ইউনিট ও ইন্টিগ্রেশন টেস্টসহ CI/CD পাইপলাইন',
          'স্বয়ংক্রিয় অফ-সাইট ডেটাবেস ব্যাকআপ ও পুনরুদ্ধার অনুশীলন',
          'অপারেশনাল হ্যান্ডওভার ডকুমেন্টেশন ও টিম ওয়ার্কশপ',
        ],
        coverImageUrl: DEFAULT_SERVICES_IMAGE_URL,
        sortOrder: 3,
      },
      {
        title: 'কাস্টম কারিকুলাম ও টিম দক্ষতা উন্নয়ন প্রশিক্ষণ',
        category: 'প্রশিক্ষণ ও শিক্ষা',
        engagementModel: 'প্রাইভেট ব্যাচ',
        typicalDuration: 'প্রতি ট্র্যাকে ২ – ৪ দিন',
        summary:
          'আপনার প্রতিষ্ঠানের প্রযুক্তির ওপর ভিত্তি করে হাতে-কলমে প্রশিক্ষণ কর্মশালা, বাস্তব প্রজেক্ট মূল্যায়ন এবং যাচাইযোগ্য সমাপনী সার্টিফিকেট।',
        deliverables: [
          'কাজের ধরন অনুযায়ী সিলেবাস ও প্র্যাকটিক্যাল ল্যাব রিপোজিটরি',
          'বাস্তব প্রজেক্টের কোড রিভিউ ক্লিনিক সেশন',
          'লিখিত মূল্যায়ন রুব্রিক ও ব্যবহারিক দক্ষতা যাচাই',
          'উত্তীর্ণ প্রত্যেক শিক্ষার্থীর জন্য রেজিস্ট্রি-ভুক্ত সার্টিফিকেট',
        ],
        coverImageUrl: DEFAULT_TRAINING_IMAGE_URL,
        sortOrder: 4,
      },
    ];

    for (const svc of seedServices) {
      insertService.run(
        svc.title,
        svc.category,
        svc.engagementModel,
        svc.typicalDuration,
        svc.summary,
        JSON.stringify(svc.deliverables),
        svc.coverImageUrl,
        svc.sortOrder
      );
    }
  }

  const topicCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM training_topics').get() as { c: number }).c;
  if (topicCount === 0) {
    const insertTopic = sqlite.prepare(`
      INSERT INTO training_topics (
        course_code, title, category, level, duration, format, audience,
        summary, syllabus_json, cover_image_url, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const seedTopics = [
      {
        courseCode: 'TRN-101',
        title: 'নিরাপদ ওয়েব ইঞ্জিনিয়ারিং এবং ডিফেন্সিভ PHP / SQL',
        category: 'নিরাপত্তা',
        level: 'Intermediate',
        duration: '৩ দিন (২১ ঘণ্টা)',
        format: 'লাইভ সেমিনার ও ল্যাব',
        audience: 'ব্যাকএন্ড ও ফুল-স্ট্যাক ডেভেলপার',
        summary:
          'প্রোডাকশন ওয়েব অ্যাপ্লিকেশনের জন্য প্রিপেয়ার্ড স্টেটমেন্ট, ইনপুট ভ্যালিডেশন, সুরক্ষিত সেশন ডিজাইন এবং নিরাপদ API তৈরি শিখুন।',
        syllabus: [
          'মডিউল ১: ওয়েব এন্ট্রি পয়েন্ট ও ট্রাস্ট বাউন্ডারির থ্রেট মডেলিং',
          'মডিউল ২: নেটিভ প্রিপেয়ার্ড স্টেটমেন্ট ও প্যারামিটারাইজড SQL কৌশল',
          'মডিউল ৩: অথেনটিকেশন, পাসওয়ার্ড হ্যাশিং ও সেশন ব্যবস্থাপনা',
          'মডিউল ৪: স্বয়ংক্রিয় নিরাপত্তা ও ইন্টিগ্রেশন টেস্টিং',
        ],
        coverImageUrl: DEFAULT_TRAINING_IMAGE_URL,
      },
      {
        courseCode: 'TRN-204',
        title: 'রিলেশনাল ডেটাবেস ইনডেক্সিং ও হাই-অ্যাভেইলেবিলিটি MySQL',
        category: 'ডেটা সিস্টেম',
        level: 'Advanced',
        duration: '২ দিন (১৪ ঘণ্টা)',
        format: 'প্রশিক্ষক-পরিচালিত ওয়ার্কশপ',
        audience: 'সিনিয়র ইঞ্জিনিয়ার ও ডেটাবেস অ্যাডমিনিস্ট্রেটর',
        summary:
          'B-tree ইনডেক্স সিলেক্টিভিটি, কম্পোজিট ইনডেক্সের ক্রম, InnoDB ট্রানজ্যাকশন, কুয়েরি ডায়াগনস্টিকস এবং জিরো-লস ব্যাকআপ আর্কিটেকচার নিয়ে গভীর আলোচনা।',
        syllabus: [
          'মডিউল ১: B-Tree ইনডেক্স, সিলেক্টিভিটি ও কাভারিং ইনডেক্স',
          'মডিউল ২: এক্সিকিউশন প্ল্যান বিশ্লেষণ ও লক সমাধান',
          'মডিউল ৩: ডাউনটাইম ছাড়াই স্কিমা পরিবর্তন কৌশল',
          'মডিউল ৪: স্বয়ংক্রিয় ব্যাকআপ, পয়েন্ট-ইন-টাইম রিকভারি ও অনুশীলন',
        ],
        coverImageUrl: DEFAULT_SERVICES_IMAGE_URL,
      },
      {
        courseCode: 'TRN-302',
        title: 'API ডিজাইন, OpenAPI (Swagger) ও টেস্ট-ড্রিভেন ইন্টিগ্রেশন',
        category: 'আর্কিটেকচার',
        level: 'Intermediate',
        duration: '২ দিন (১৪ ঘণ্টা)',
        format: 'লাইভ সেমিনার ও ল্যাব',
        audience: 'সফটওয়্যার ইঞ্জিনিয়ার ও টেকনিক্যাল লিড',
        summary:
          'OpenAPI 3.0 স্পেসিফিকেশনসহ মানসম্মত REST API ডিজাইন করুন এবং ইউনিট টেস্ট ও HTTP ইন্টিগ্রেশন টেস্টের মাধ্যমে যাচাই করা শিখুন।',
        syllabus: [
          'মডিউল ১: রিসোর্স মডেলিং, পেজিনেশন ও এরর হ্যান্ডলিং',
          'মডিউল ২: OpenAPI / Swagger দিয়ে কন্ট্র্যাক্ট-ফার্স্ট ডকুমেন্টেশন',
          'মডিউল ৩: ডোমেইন লজিকের আলাদা ইউনিট টেস্টিং',
          'মডিউল ৪: বিচ্ছিন্ন ডেটাবেসে এন্ড-টু-এন্ড ইন্টিগ্রেশন টেস্টিং',
        ],
        coverImageUrl: DEFAULT_TRAINING_IMAGE_URL,
      },
      {
        courseCode: 'TRN-401',
        title: 'Terraform HCL ও CI/CD দিয়ে ইনফ্রাস্ট্রাকচার অটোমেশন',
        category: 'অবকাঠামো',
        level: 'Advanced',
        duration: '৩ দিন (২১ ঘণ্টা)',
        format: 'হাতে-কলমে ব্যাচ',
        audience: 'প্ল্যাটফর্ম, DevOps ও ব্যাকএন্ড ইঞ্জিনিয়ার',
        summary:
          'Terraform HCL মডিউল, অটোমেটেড ডিপ্লয়মেন্ট গেট এবং নিরাপদ সিক্রেট ম্যানেজমেন্ট ব্যবহার করে অডিটযোগ্য ক্লাউড পরিবেশ তৈরি করুন।',
        syllabus: [
          'মডিউল ১: ডিক্লারেটিভ আর্কিটেকচার ও HCL মডিউল গঠন',
          'মডিউল ২: রিমোট স্টেট ম্যানেজমেন্ট, লকিং ও ড্রিফট শনাক্তকরণ',
          'মডিউল ৩: ম্যানেজড SQL ইনস্ট্যান্স ও স্বয়ংক্রিয় ব্যাকআপ সেটআপ',
          'মডিউল ৪: কন্টিনিউয়াস ইন্টিগ্রেশন ও ধাপে ধাপে প্রোডাকশন ডিপ্লয়মেন্ট',
        ],
        coverImageUrl: DEFAULT_SERVICES_IMAGE_URL,
      },
      {
        courseCode: 'TRN-105',
        title: 'React ও Tailwind CSS দিয়ে আধুনিক ফ্রন্টএন্ড আর্কিটেকচার',
        category: 'ফ্রন্টএন্ড',
        level: 'Foundational',
        duration: '২ দিন (১৪ ঘণ্টা)',
        format: 'লাইভ সেমিনার ও ল্যাব',
        audience: 'ফ্রন্টএন্ড ও ফুল-স্ট্যাক ডেভেলপার',
        summary:
          'মডুলার কম্পোনেন্ট, সিমান্টিক HTML এবং পরিচ্ছন্ন CSS আর্কিটেকচার ব্যবহার করে রেসপন্সিভ ও সহজবোধ্য React ইন্টারফেস তৈরি করুন।',
        syllabus: [
          'মডিউল ১: সিমান্টিক গঠন, অ্যাক্সেসিবিলিটি ও কনট্রাস্ট',
          'মডিউল ২: মোবাইল, ট্যাবলেট ও ডেস্কটপের জন্য রেসপন্সিভ লেআউট',
          'মডিউল ৩: স্টেট ম্যানেজমেন্ট, ডেটা ফেচিং ও এরর হ্যান্ডলিং',
          'মডিউল ৪: কম্পোনেন্ট যাচাই ও বিল্ড পারফরম্যান্স অপটিমাইজেশন',
        ],
        coverImageUrl: DEFAULT_TRAINING_IMAGE_URL,
      },
    ];

    for (const topic of seedTopics) {
      insertTopic.run(
        topic.courseCode,
        topic.title,
        topic.category,
        topic.level,
        topic.duration,
        topic.format,
        topic.audience,
        topic.summary,
        JSON.stringify(topic.syllabus),
        topic.coverImageUrl
      );
    }
  }

  const certCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM certificates').get() as { c: number }).c;
  if (certCount === 0) {
    const topics = sqlite.prepare('SELECT id, course_code, title FROM training_topics').all() as Array<{
      id: number;
      course_code: string;
      title: string;
    }>;
    const byCode = new Map(topics.map((t) => [t.course_code, t]));

    const insertCert = sqlite.prepare(`
      INSERT INTO certificates (
        certificate_code, recipient_name, recipient_email, topic_id, program_title,
        issue_date, expiry_date, status, instructor_name, issuing_authority, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedCerts = [
      {
        code: 'CERT-2026-001',
        recipientName: 'তানভীর আহমেদ',
        recipientEmail: 'tanvir.ahmed@example.com.bd',
        topicCode: 'TRN-101',
        issueDate: '2026-03-14',
        expiryDate: '2029-03-14',
        status: 'valid',
        instructorName: 'মোঃ রাকিবুল ইসলাম',
        issuingAuthority: 'রেনেশ কম্পিউটার',
        notes: 'সকল ব্যবহারিক নিরাপত্তা ল্যাব কৃতিত্বের সাথে সম্পন্ন করেছেন।',
      },
      {
        code: 'CERT-2026-002',
        recipientName: 'নুসরাত জাহান',
        recipientEmail: 'nusrat.jahan@example.com.bd',
        topicCode: 'TRN-204',
        issueDate: '2026-05-22',
        expiryDate: '2029-05-22',
        status: 'valid',
        instructorName: 'মোঃ রাকিবুল ইসলাম',
        issuingAuthority: 'রেনেশ কম্পিউটার',
        notes: 'MySQL ইনডেক্সিং ও রিকভারি মূল্যায়নে উত্তীর্ণ হয়েছেন।',
      },
      {
        code: 'CERT-2026-003',
        recipientName: 'সাব্বির হোসেন',
        recipientEmail: 'sabbir.hossain@example.com.bd',
        topicCode: 'TRN-401',
        issueDate: '2026-08-10',
        expiryDate: null,
        status: 'valid',
        instructorName: 'তাসনিম সুলতানা, প্রধান প্রশিক্ষক',
        issuingAuthority: 'রেনেশ কম্পিউটার',
        notes: 'Terraform HCL ও CI/CD পাইপলাইন কোর্স সম্পন্ন করেছেন।',
      },
      {
        code: 'CERT-2023-088',
        recipientName: 'মাহমুদুল হাসান',
        recipientEmail: 'mahmud.hasan@example.com.bd',
        topicCode: 'TRN-302',
        issueDate: '2023-02-18',
        expiryDate: '2025-02-18',
        status: 'valid',
        instructorName: 'মোঃ রাকিবুল ইসলাম',
        issuingAuthority: 'রেনেশ কম্পিউটার',
        notes: 'সার্টিফিকেটের মেয়াদ শেষ হয়েছে; নবায়নের জন্য উপযুক্ত।',
      },
      {
        code: 'CERT-2025-019',
        recipientName: 'ফারহান সাদিক',
        recipientEmail: 'farhan.sadiq@example.com.bd',
        topicCode: 'TRN-101',
        issueDate: '2025-06-05',
        expiryDate: '2028-06-05',
        status: 'revoked',
        instructorName: 'মোঃ রাকিবুল ইসলাম',
        issuingAuthority: 'রেনেশ কম্পিউটার',
        notes: 'পুনরায় সনদ ইস্যু করায় পূর্বের সনদটি বাতিল করা হয়েছে।',
      },
    ];

    for (const cert of seedCerts) {
      const topic = byCode.get(cert.topicCode);
      insertCert.run(
        cert.code,
        cert.recipientName,
        cert.recipientEmail,
        topic ? topic.id : null,
        topic ? topic.title : 'Technical Engineering Program',
        cert.issueDate,
        cert.expiryDate,
        cert.status,
        cert.instructorName,
        cert.issuingAuthority,
        cert.notes
      );
    }
  }

  const adminCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM admin_users').get() as { c: number }).c;
  if (adminCount === 0) {
    sqlite
      .prepare("INSERT INTO admin_users (email, role, password_hash) VALUES (?, 'Super Admin', ?)")
      .run('admin@renesacomputer.com', hashPassword('RenesaAdmin@2026'));
  }

  const toolsCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM tools').get() as { c: number }).c;
  if (toolsCount === 0) {
    const insertTool = sqlite.prepare(`
      INSERT INTO tools (
        slug, title, category, section_name, description, icon, accent_color,
        badge, tool_type, external_url, sort_order, is_featured, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const tool of DEFAULT_TOOLS_SEED) {
      insertTool.run(
        tool.slug,
        tool.title,
        tool.category,
        tool.sectionName,
        tool.description,
        tool.icon,
        tool.accentColor,
        tool.badge,
        tool.toolType,
        tool.externalUrl,
        tool.sortOrder,
        tool.isFeatured ? 1 : 0,
        tool.isPublished ? 1 : 0
      );
    }
  } else {
    // Ensure newly added popular tools are available in existing databases without overwriting customizations
    const ensuredSlugs = ['marriage-memories', 'height-weight-measurement', 'police-gd-writing'];
    const insertIgnoreTool = sqlite.prepare(`
      INSERT OR IGNORE INTO tools (
        slug, title, category, section_name, description, icon, accent_color,
        badge, tool_type, external_url, sort_order, is_featured, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const slug of ensuredSlugs) {
      const item = DEFAULT_TOOLS_SEED.find((t) => t.slug === slug);
      if (item) {
        insertIgnoreTool.run(
          item.slug,
          item.title,
          item.category,
          item.sectionName,
          item.description,
          item.icon,
          item.accentColor,
          item.badge,
          item.toolType,
          item.externalUrl,
          item.sortOrder,
          item.isFeatured ? 1 : 0,
          item.isPublished ? 1 : 0
        );
      }
    }
  }

  const onlineServicesCount = (
    sqlite.prepare('SELECT COUNT(*) AS c FROM online_services').get() as { c: number }
  ).c;
  if (onlineServicesCount === 0) {
    const insertOnline = sqlite.prepare(`
      INSERT INTO online_services (
        title, category, url, description, icon, accent_color, sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of DEFAULT_ONLINE_SERVICES_SEED) {
      insertOnline.run(
        item.title,
        item.category,
        item.url,
        item.description,
        item.icon,
        item.accentColor,
        item.sortOrder,
        item.isPublished ? 1 : 0
      );
    }
  }
}

export type AppDatabase = ReturnType<typeof createDatabase>;
