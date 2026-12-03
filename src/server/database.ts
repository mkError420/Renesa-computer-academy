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
  BackupRecord,
  CertificateRecord,
  CertificateStatus,
  CertificateVerificationResponse,
  PublicOverviewResponse,
  ServiceItem,
  SiteSettings,
  TopicLevel,
  TrainingTopic,
  VerificationLogItem,
} from '../shared/types.ts';
import type {
  CertificateInput,
  ServiceInput,
  SettingsInput,
  TopicInput,
} from './validation.ts';
import { isSafeBackupFilename, normalizeCertificateCode } from './validation.ts';
import { hashPassword } from './security.ts';

interface ServiceRow {
  id: number;
  title: string;
  category: string;
  engagement_model: string;
  typical_duration: string;
  summary: string;
  deliverables_json: string;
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
  contact_email: string;
  office_location: string;
  office_hours: string;
  issuing_authority: string;
  updated_at: string;
}

interface AdminUserRow {
  id: number;
  email: string;
  password_hash: string;
  created_at: string;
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
    contactEmail: row.contact_email,
    officeLocation: row.office_location,
    officeHours: row.office_hours,
    issuingAuthority: row.issuing_authority,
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
      contact_email TEXT NOT NULL,
      office_location TEXT NOT NULL,
      office_hours TEXT NOT NULL,
      issuing_authority TEXT NOT NULL,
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
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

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

    CREATE INDEX IF NOT EXISTS idx_certificates_code
      ON certificates(certificate_code);

    CREATE INDEX IF NOT EXISTS idx_certificates_status
      ON certificates(status);

    CREATE INDEX IF NOT EXISTS idx_certificates_topic_id
      ON certificates(topic_id);

    CREATE INDEX IF NOT EXISTS idx_verification_logs_code_time
      ON verification_logs(certificate_code, checked_at DESC);
  `);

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
        office_location = ?,
        office_hours = ?,
        issuing_authority = ?,
        updated_at = datetime('now')
    WHERE id = 1
  `);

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
      deliverables_json, sort_order, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const stmtUpdateService = sqlite.prepare(`
    UPDATE services
    SET title = ?,
        category = ?,
        engagement_model = ?,
        typical_duration = ?,
        summary = ?,
        deliverables_json = ?,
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
      summary, syllabus_json, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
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
  const stmtGetAdminByEmail = sqlite.prepare('SELECT * FROM admin_users WHERE lower(email) = lower(?)');
  const stmtGetFirstAdmin = sqlite.prepare('SELECT * FROM admin_users ORDER BY id ASC LIMIT 1');
  const stmtInsertAdmin = sqlite.prepare(`
    INSERT INTO admin_users (email, password_hash, created_at)
    VALUES (?, ?, datetime('now'))
  `);

  const claimInitialAdminTx = sqlite.transaction((email: string, passwordHash: string) => {
    const existing = stmtCountAdmins.get() as { count: number };
    if (existing.count > 0) {
      return null;
    }
    const result = stmtInsertAdmin.run(email.toLowerCase(), passwordHash);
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
        input.officeLocation,
        input.officeHours,
        input.issuingAuthority
      );
      return this.getSettings();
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
      const settings = this.getSettings();

      const payload = {
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        counts: {
          services: services.length,
          topics: topics.length,
          certificates: certificates.length,
        },
        data: {
          settings,
          services,
          trainingTopics: topics,
          certificates,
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
          contact_email, office_location, office_hours, issuing_authority
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        'Renesh Computer',
        'Systems Architecture, Security Engineering & Technical Education',
        'Disciplined engineering advisory and accredited technical training.',
        'We partner with engineering leadership to strengthen software architecture, harden relational data systems, and deliver rigorous practitioner training backed by verifiable credentials.',
        'inquiries@renesacomputer.example',
        'Boston & Remote Worldwide',
        'Monday – Friday, 09:00 – 17:30 EST',
        'Renesh Computer'
      );
  }

  const serviceCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM services').get() as { c: number }).c;
  if (serviceCount === 0) {
    const insertService = sqlite.prepare(`
      INSERT INTO services (
        title, category, engagement_model, typical_duration, summary,
        deliverables_json, sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const seedServices = [
      {
        title: 'Database Architecture & Query Optimization',
        category: 'Data Systems',
        engagementModel: 'Fixed-Scope Audit',
        typicalDuration: '3 – 5 Weeks',
        summary:
          'Comprehensive review of relational schemas, indexing strategies, query execution plans, and transactional isolation for high-throughput MySQL and PostgreSQL workloads.',
        deliverables: [
          'Normalized schema & composite index remediation blueprint',
          'Query plan profiling and slow-query elimination report',
          'Automated backup, point-in-time recovery, and failover runbook',
          'Load-tested benchmark validation prior to production rollout',
        ],
        sortOrder: 1,
      },
      {
        title: 'Application Security & Defensive Engineering Review',
        category: 'Security',
        engagementModel: 'Advisory Retainer',
        typicalDuration: '4 – 6 Weeks',
        summary:
          'End-to-end threat modeling, code-level security audits, parameterized data access verification, and authentication architecture hardening across web and API surfaces.',
        deliverables: [
          'Threat model and trust-boundary architecture documentation',
          'SQL injection, access control, and session security verification',
          'OpenAPI contract hardening and input validation test suite',
          'Executive remediation roadmap prioritized by operational risk',
        ],
        sortOrder: 2,
      },
      {
        title: 'Cloud Infrastructure & Automated Delivery Pipelines',
        category: 'Infrastructure',
        engagementModel: 'Implementation Partner',
        typicalDuration: '6 – 8 Weeks',
        summary:
          'Codifying reproducible cloud environments using Terraform HCL modules paired with continuous integration, automated test gates, and zero-downtime deployment pipelines.',
        deliverables: [
          'Modular Terraform HCL configurations with remote state locking',
          'CI/CD pipeline enforcing linting, unit tests, and integration checks',
          'Automated off-site database backup scheduling and restoration drills',
          'Operator handover documentation and team pairing workshops',
        ],
        sortOrder: 3,
      },
      {
        title: 'Custom Curriculum & Engineering Team Enablement',
        category: 'Education',
        engagementModel: 'Private Cohort',
        typicalDuration: '2 – 4 Days per Track',
        summary:
          'Tailored instructor-led workshops built around your production stack, culminating in practical capstones and publicly verifiable completion certificates.',
        deliverables: [
          'Role-calibrated curriculum and hands-on lab repositories',
          'Live code review clinics on real internal engineering scenarios',
          'Written assessment rubric and practical capability evaluation',
          'Registry-backed completion credentials for every qualified participant',
        ],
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
        svc.sortOrder
      );
    }
  }

  const topicCount = (sqlite.prepare('SELECT COUNT(*) AS c FROM training_topics').get() as { c: number }).c;
  if (topicCount === 0) {
    const insertTopic = sqlite.prepare(`
      INSERT INTO training_topics (
        course_code, title, category, level, duration, format, audience,
        summary, syllabus_json, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const seedTopics = [
      {
        courseCode: 'TRN-101',
        title: 'Secure Web Engineering & Defensive PHP / SQL',
        category: 'Security',
        level: 'Intermediate',
        duration: '3 Days (21 Hours)',
        format: 'Live Seminar & Labs',
        audience: 'Backend & Full-Stack Engineers',
        summary:
          'Master prepared statements, defense-in-depth input validation, cryptographic session design, and resilient API boundaries for production web applications.',
        syllabus: [
          'Module 1: Threat Modeling Web Entry Points and Trust Boundaries',
          'Module 2: Native Prepared Statements and Parameterized SQL Patterns',
          'Module 3: Authentication, Password Hashing, and Session Lifecycle',
          'Module 4: Automated Security Regression & Integration Testing',
        ],
      },
      {
        courseCode: 'TRN-204',
        title: 'Relational Database Indexing & High-Availability MySQL',
        category: 'Data Systems',
        level: 'Advanced',
        duration: '2 Days (14 Hours)',
        format: 'Instructor-Led Workshop',
        audience: 'Senior Engineers & Database Administrators',
        summary:
          'Deep dive into B-tree index selectivity, composite index ordering, InnoDB transaction internals, query execution diagnostics, and zero-loss backup architectures.',
        syllabus: [
          'Module 1: B-Tree Internals, Selectivity, and Covering Indexes',
          'Module 2: Diagnosing Execution Plans and Lock Contention',
          'Module 3: Schema Evolution Without Downtime',
          'Module 4: Automated Backups, Point-in-Time Recovery, and Drills',
        ],
      },
      {
        courseCode: 'TRN-302',
        title: 'API Design, OpenAPI (Swagger) & Test-Driven Integration',
        category: 'Architecture',
        level: 'Intermediate',
        duration: '2 Days (14 Hours)',
        format: 'Live Seminar & Labs',
        audience: 'Software Engineers & Technical Leads',
        summary:
          'Design consistent REST interfaces documented with OpenAPI 3.0 specifications, supported by independent unit tests and repeatable HTTP integration suites.',
        syllabus: [
          'Module 1: Resource Modeling, Pagination, and Error Semantics',
          'Module 2: Contract-First Documentation with OpenAPI / Swagger',
          'Module 3: Unit Testing Domain Logic in Isolation',
          'Module 4: End-to-End Integration Testing Against Isolated Databases',
        ],
      },
      {
        courseCode: 'TRN-401',
        title: 'Infrastructure as Code with Terraform HCL & CI/CD',
        category: 'Infrastructure',
        level: 'Advanced',
        duration: '3 Days (21 Hours)',
        format: 'Hands-On Cohort',
        audience: 'Platform, DevOps & Backend Engineers',
        summary:
          'Build auditable, version-controlled cloud environments using Terraform HCL modules, automated deployment gates, and secure secret injection workflows.',
        syllabus: [
          'Module 1: Declarative Architecture and HCL Module Composition',
          'Module 2: Remote State Management, Locking, and Drift Detection',
          'Module 3: Provisioning Managed SQL Instances & Automated Backups',
          'Module 4: Continuous Integration & Staged Production Deployments',
        ],
      },
      {
        courseCode: 'TRN-105',
        title: 'Clean Frontend Architecture with React & Tailwind CSS',
        category: 'Frontend',
        level: 'Foundational',
        duration: '2 Days (14 Hours)',
        format: 'Live Seminar & Labs',
        audience: 'Frontend & Full-Stack Developers',
        summary:
          'Construct accessible, responsive, high-legibility React interfaces using modular component boundaries, semantic HTML, and disciplined CSS architecture.',
        syllabus: [
          'Module 1: Semantic Structure, Keyboard Accessibility, and Contrast',
          'Module 2: Responsive Layouts Across Mobile, Tablet, and Desktop',
          'Module 3: State Management, Data Fetching, and Error Isolation',
          'Module 4: Component Verification and Build Performance Hygiene',
        ],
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
        JSON.stringify(topic.syllabus)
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
        recipientName: 'Eleanor Vance',
        recipientEmail: 'e.vance@northbridge.example',
        topicCode: 'TRN-101',
        issueDate: '2026-03-14',
        expiryDate: '2029-03-14',
        status: 'valid',
        instructorName: 'Dr. Arthur Alden',
        issuingAuthority: 'Renesh Computer',
        notes: 'Completed all practical security assessment labs with distinction.',
      },
      {
        code: 'CERT-2026-002',
        recipientName: 'Marcus Chen',
        recipientEmail: 'm.chen@harborline.example',
        topicCode: 'TRN-204',
        issueDate: '2026-05-22',
        expiryDate: '2029-05-22',
        status: 'valid',
        instructorName: 'Dr. Arthur Alden',
        issuingAuthority: 'Renesh Computer',
        notes: 'Passed MySQL indexing and recovery capstone evaluation.',
      },
      {
        code: 'CERT-2026-003',
        recipientName: 'Nadia Al-Mansoor',
        recipientEmail: 'n.almansoor@meridianlabs.example',
        topicCode: 'TRN-401',
        issueDate: '2026-08-10',
        expiryDate: null,
        status: 'valid',
        instructorName: 'Claire Thornton, Principal Engineer',
        issuingAuthority: 'Renesh Computer',
        notes: 'Completed Terraform HCL and CI/CD pipeline track.',
      },
      {
        code: 'CERT-2023-088',
        recipientName: 'David Kowalski',
        recipientEmail: 'd.kowalski@veritas-eng.example',
        topicCode: 'TRN-302',
        issueDate: '2023-02-18',
        expiryDate: '2025-02-18',
        status: 'valid',
        instructorName: 'Dr. Arthur Alden',
        issuingAuthority: 'Renesh Computer',
        notes: 'Validity period elapsed; eligible for renewal cohort.',
      },
      {
        code: 'CERT-2025-019',
        recipientName: 'Samuel Okafor',
        recipientEmail: 's.okafor@example.org',
        topicCode: 'TRN-101',
        issueDate: '2025-06-05',
        expiryDate: '2028-06-05',
        status: 'revoked',
        instructorName: 'Dr. Arthur Alden',
        issuingAuthority: 'Renesh Computer',
        notes: 'Revoked following administrative credential re-issuance.',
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
      .prepare('INSERT INTO admin_users (email, password_hash) VALUES (?, ?)')
      .run('admin@renesacomputer.com', hashPassword('RenesaAdmin@2026'));
  }
}

export type AppDatabase = ReturnType<typeof createDatabase>;
