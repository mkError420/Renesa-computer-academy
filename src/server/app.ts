/**
 * Express REST API factory for Renesh Computer.
 * Exported as a factory function so integration tests can spin up isolated
 * instances backed by temporary databases without port conflicts.
 */
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ZodError } from 'zod';
import { createDatabase, type AppDatabase } from './database.ts';
import { buildOpenApiSpec, renderSwaggerHtml } from './openapi.ts';
import {
  createRateLimiter,
  createTokenManager,
  extractBearerToken,
  hashPassword,
  verifyEnvPasscode,
  verifyPassword,
  type SessionClaims,
} from './security.ts';
import {
  adminCreateSchema,
  adminLoginSchema,
  adminSetupSchema,
  adminUpdateSchema,
  aboutPageInputSchema,
  aboutTeamMemberSchema,
  certificateInputSchema,
  imageUploadSchema,
  isSafeBackupFilename,
  isValidCertificateCodeFormat,
  jobCircularSchema,
  normalizeCertificateCode,
  onlineServiceInputSchema,
  parsePositiveIntId,
  serviceInputSchema,
  settingsInputSchema,
  toolAccessLoginSchema,
  toolAccessUserCreateSchema,
  toolAccessUserUpdateSchema,
  toolInputSchema,
  topicInputSchema,
} from './validation.ts';

export interface ApiAppOptions {
  dbPath?: string;
  backupDir?: string;
  uploadsDir?: string;
  adminPasscode?: string;
  tokenSecret?: string;
  disableRateLimiting?: boolean;
}

interface AuthenticatedRequest extends Request {
  admin?: SessionClaims;
}

function formatZodError(err: ZodError): { error: string; details: string[] } {
  const details = err.issues.map((issue) => {
    const field = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
    return `${field}${issue.message}`;
  });
  return {
    error: details[0] || 'Invalid request payload',
    details,
  };
}

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: string; message?: string };
  return (
    record.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    (typeof record.message === 'string' && record.message.includes('UNIQUE constraint failed'))
  );
}

function detectImageExtension(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  if (buffer.length >= 6 && buffer.subarray(0, 3).toString('ascii') === 'GIF') {
    return 'gif';
  }
  return null;
}

export function createApiApp(options: ApiAppOptions = {}): {
  app: express.Express;
  db: AppDatabase;
  close: () => void;
} {
  const db = createDatabase(options.dbPath);
  const backupDir = options.backupDir || path.resolve(process.cwd(), 'backups');
  const uploadsDir = options.uploadsDir || path.resolve(process.cwd(), 'uploads');
  const configuredPasscode =
    options.adminPasscode !== undefined ? options.adminPasscode : process.env.ADMIN_PASSCODE || '';
  const tokens = createTokenManager(options.tokenSecret);

  const app = express();
  app.disable('x-powered-by');
  app.use('/api/admin/upload-image', express.json({ limit: '12mb' }));
  app.use(express.json({ limit: '256kb' }));
  app.use('/uploads', express.static(uploadsDir));

  // Baseline security headers (avoiding X-Frame-Options so iframe preview works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const noopLimiter = (_req: Request, _res: Response, next: NextFunction) => next();
  const verifyLimiter = options.disableRateLimiting
    ? noopLimiter
    : createRateLimiter({ windowMs: 60_000, maxRequests: 60 });
  const authLimiter = options.disableRateLimiting
    ? noopLimiter
    : createRateLimiter({ windowMs: 15 * 60_000, maxRequests: 25 });

  function getAuthMode(): 'env_passcode' | 'database_admin' | 'setup_required' {
    if (configuredPasscode.trim().length > 0) {
      return 'env_passcode';
    }
    return db.hasDatabaseAdmin() ? 'database_admin' : 'setup_required';
  }

  function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const rawToken = extractBearerToken(req.headers.authorization);
    if (!rawToken) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const claims = tokens.verify(rawToken);
    if (!claims || claims.sub.startsWith('tool-user:')) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    req.admin = claims;
    next();
  }

  function verifyToolAccessClaims(authHeader?: string): { id: number; username: string; jti: string } | null {
    const rawToken = extractBearerToken(authHeader);
    if (!rawToken) return null;
    const claims = tokens.verify(rawToken);
    if (!claims || !claims.sub.startsWith('tool-user:')) return null;
    const id = parsePositiveIntId(claims.sub.slice('tool-user:'.length));
    if (!id) return null;
    const user = db.getToolAccessUserById(id);
    if (!user || !user.isActive) return null;
    return { id: user.id, username: user.username, jti: claims.jti };
  }

  // ---------------------------------------------------------------------------
  // Public Endpoints & Swagger / OpenAPI Documentation
  // ---------------------------------------------------------------------------

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/openapi.json', (_req, res) => {
    res.json(buildOpenApiSpec('/'));
  });

  app.get('/api/docs', (_req, res) => {
    res.type('html').send(renderSwaggerHtml());
  });

  app.get('/api/public/overview', (_req, res) => {
    try {
      res.json(db.getPublicOverview());
    } catch (err) {
      console.error('Overview query error:', err);
      res.status(500).json({ error: 'Unable to load practice overview.' });
    }
  });

  app.get('/api/public/about', (_req, res) => {
    try {
      res.json(db.getPublicAboutPage());
    } catch (err) {
      console.error('About page query error:', err);
      res.status(500).json({ error: 'Unable to load About page.' });
    }
  });

  app.get('/api/services', (_req, res) => {
    try {
      res.json(db.listServices(false));
    } catch (err) {
      console.error('Services query error:', err);
      res.status(500).json({ error: 'Unable to load services.' });
    }
  });

  app.get('/api/jobs', (req, res) => {
    try {
      const rawCat = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const category = rawCat === 'Govt' || rawCat === 'Non-Govt' ? rawCat : undefined;
      res.json(db.listJobCirculars(false, category));
    } catch (err) {
      console.error('Job circulars query error:', err);
      res.status(500).json({ error: 'Unable to load job circulars.' });
    }
  });

  app.get('/api/tools', (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
      res.json(db.listTools(false, { category, q }));
    } catch (err) {
      console.error('Tools query error:', err);
      res.status(500).json({ error: 'Unable to load tools.' });
    }
  });

  app.get('/api/online-services', (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
      res.json(db.listOnlineServices(false, { category, q }));
    } catch (err) {
      console.error('Online services query error:', err);
      res.status(500).json({ error: 'Unable to load online services.' });
    }
  });

  // Tool Access Authentication (separate from Admin auth)
  app.get('/api/tools/auth/status', (req, res) => {
    const verified = verifyToolAccessClaims(req.headers.authorization);
    res.json({
      authenticated: verified !== null,
      username: verified ? verified.username : null,
    });
  });

  app.post('/api/tools/auth/login', authLimiter, (req, res) => {
    const parsed = toolAccessLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    const user = db.findToolAccessUserByUsername(parsed.data.username);
    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      res.status(401).json({ error: 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।' });
      return;
    }
    if (user.is_active !== 1) {
      res.status(403).json({ error: 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।' });
      return;
    }
    const session = tokens.sign(`tool-user:${user.id}`, user.username);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      username: user.username,
    });
  });

  app.post('/api/tools/auth/logout', (req, res) => {
    const rawToken = extractBearerToken(req.headers.authorization);
    if (rawToken) {
      tokens.revoke(rawToken);
    }
    res.json({ ok: true });
  });

  app.get('/api/topics', (req, res) => {
    try {
      let topics = db.listTopics(false);
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      if (category && category !== 'All') {
        topics = topics.filter((t) => t.category.toLowerCase() === category.toLowerCase());
      }
      if (level && level !== 'All') {
        topics = topics.filter((t) => t.level.toLowerCase() === level.toLowerCase());
      }
      if (q) {
        topics = topics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.courseCode.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
        );
      }

      res.json(topics);
    } catch (err) {
      console.error('Topics query error:', err);
      res.status(500).json({ error: 'Unable to load training topics.' });
    }
  });

  app.get('/api/certificates/verify/:code', verifyLimiter, (req, res) => {
    const rawCode = String(req.params.code || '');
    const normalized = normalizeCertificateCode(rawCode);
    if (!isValidCertificateCodeFormat(normalized)) {
      res.status(400).json({
        error: 'Certificate ID must be 4–40 letters, digits, or hyphens (for example, CERT-2026-001).',
      });
      return;
    }

    try {
      const result = db.verifyCertificateByCode(normalized);
      res.json(result);
    } catch (err) {
      console.error('Certificate verification error:', err);
      res.status(500).json({ error: 'Unable to verify certificate right now.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Admin Authentication Endpoints
  // ---------------------------------------------------------------------------

  app.get('/api/admin/auth/status', (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    const claims = token ? tokens.verify(token) : null;
    res.json({
      mode: getAuthMode(),
      authenticated: Boolean(claims),
      adminEmail: claims ? claims.email : null,
    });
  });

  app.post('/api/admin/auth/setup', authLimiter, (req, res) => {
    if (getAuthMode() !== 'setup_required') {
      res.status(409).json({
        error: 'Administrator credentials are already configured. Please sign in.',
      });
      return;
    }

    const parsed = adminSetupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }

    const passwordHash = hashPassword(parsed.data.password);
    const created = db.claimInitialAdmin(parsed.data.email, passwordHash);
    if (!created) {
      res.status(409).json({
        error: 'Administrator credentials were already claimed. Please sign in.',
      });
      return;
    }

    const session = tokens.sign(`admin:${created.id}`, created.email);
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      adminEmail: created.email,
      mode: 'database_admin',
    });
  });

  app.post('/api/admin/auth/login', authLimiter, (req, res) => {
    const mode = getAuthMode();
    if (mode === 'setup_required') {
      res.status(400).json({
        error: 'No administrator account has been set up yet. Complete initial setup first.',
      });
      return;
    }

    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }

    if (mode === 'env_passcode') {
      if (!verifyEnvPasscode(parsed.data.password, configuredPasscode)) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const adminEmail = parsed.data.email || 'administrator@renesacomputer.example';
      const session = tokens.sign('admin:env', adminEmail);
      res.json({
        token: session.token,
        expiresAt: session.expiresAt,
        adminEmail,
        mode,
      });
      return;
    }

    const admin = db.findAdminByEmail(parsed.data.email);
    if (!admin || !verifyPassword(parsed.data.password, admin.password_hash)) {
      res.status(401).json({ error: 'Invalid administrator email or password.' });
      return;
    }

    const session = tokens.sign(`admin:${admin.id}`, admin.email);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      adminEmail: admin.email,
      mode,
    });
  });

  app.post('/api/admin/auth/logout', requireAdmin, (req, res) => {
    const rawToken = extractBearerToken(req.headers.authorization);
    if (rawToken) {
      tokens.revoke(rawToken);
    }
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Protected Admin Operations
  // ---------------------------------------------------------------------------

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    try {
      res.json(db.getDashboardStats(backupDir));
    } catch (err) {
      console.error('Dashboard stats error:', err);
      res.status(500).json({ error: 'Unable to load dashboard summary.' });
    }
  });

  // Admin Services CRUD
  app.get('/api/admin/services', requireAdmin, (_req, res) => {
    res.json(db.listServices(true));
  });

  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const parsed = serviceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const created = db.createService(parsed.data);
      res.status(201).json(created);
    } catch (err) {
      console.error('Create service error:', err);
      res.status(500).json({ error: 'Unable to create service.' });
    }
  });

  app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    const parsed = serviceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    const updated = db.updateService(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    const deleted = db.deleteService(id);
    if (!deleted) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Training Topics CRUD
  app.get('/api/admin/topics', requireAdmin, (_req, res) => {
    res.json(db.listTopics(true));
  });

  app.post('/api/admin/topics', requireAdmin, (req, res) => {
    const parsed = topicInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const created = db.createTopic(parsed.data);
      res.status(201).json(created);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'A training topic with that course code already exists.' });
        return;
      }
      console.error('Create topic error:', err);
      res.status(500).json({ error: 'Unable to create training topic.' });
    }
  });

  app.put('/api/admin/topics/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid topic ID.' });
      return;
    }
    const parsed = topicInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const updated = db.updateTopic(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Training topic not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'A training topic with that course code already exists.' });
        return;
      }
      console.error('Update topic error:', err);
      res.status(500).json({ error: 'Unable to update training topic.' });
    }
  });

  app.delete('/api/admin/topics/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid topic ID.' });
      return;
    }
    const deleted = db.deleteTopic(id);
    if (!deleted) {
      res.status(404).json({ error: 'Training topic not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Certificates CRUD
  app.get('/api/admin/certificates', requireAdmin, (_req, res) => {
    res.json(db.listCertificates());
  });

  app.post('/api/admin/certificates', requireAdmin, (req, res) => {
    const parsed = certificateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const created = db.createCertificate(parsed.data);
      res.status(201).json(created);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'A certificate with that ID number already exists.' });
        return;
      }
      console.error('Create certificate error:', err);
      res.status(500).json({ error: 'Unable to issue certificate.' });
    }
  });

  app.put('/api/admin/certificates/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid certificate ID.' });
      return;
    }
    const parsed = certificateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const updated = db.updateCertificate(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Certificate not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'Another certificate already uses that ID number.' });
        return;
      }
      console.error('Update certificate error:', err);
      res.status(500).json({ error: 'Unable to update certificate.' });
    }
  });

  app.delete('/api/admin/certificates/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid certificate ID.' });
      return;
    }
    const deleted = db.deleteCertificate(id);
    if (!deleted) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Site Settings
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json(db.getSettings());
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const parsed = settingsInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    res.json(db.updateSettings(parsed.data));
  });

  app.put('/api/admin/about', requireAdmin, (req, res) => {
    const parsed = aboutPageInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    res.json(db.updateAboutPage(parsed.data));
  });

  app.get('/api/admin/about/team', requireAdmin, (_req, res) => {
    res.json(db.listAboutTeamMembers(true));
  });

  app.post('/api/admin/about/team', requireAdmin, (req, res) => {
    const parsed = aboutTeamMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    res.status(201).json(db.createAboutTeamMember(parsed.data));
  });

  app.put('/api/admin/about/team/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid About team member ID.' });
      return;
    }
    const parsed = aboutTeamMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    const updated = db.updateAboutTeamMember(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'About team member not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/about/team/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid About team member ID.' });
      return;
    }
    if (!db.deleteAboutTeamMember(id)) {
      res.status(404).json({ error: 'About team member not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Job Circulars CRUD
  app.get('/api/admin/jobs', requireAdmin, (_req, res) => {
    res.json(db.listJobCirculars(true));
  });

  app.post('/api/admin/jobs', requireAdmin, (req, res) => {
    const parsed = jobCircularSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    res.status(201).json(db.createJobCircular(parsed.data));
  });

  app.put('/api/admin/jobs/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid job circular ID.' });
      return;
    }
    const parsed = jobCircularSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    const updated = db.updateJobCircular(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Job circular not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/jobs/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid job circular ID.' });
      return;
    }
    if (!db.deleteJobCircular(id)) {
      res.status(404).json({ error: 'Job circular not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Tools CRUD
  app.get('/api/admin/tools', requireAdmin, (_req, res) => {
    res.json(db.listTools(true));
  });

  app.post('/api/admin/tools', requireAdmin, (req, res) => {
    const parsed = toolInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      res.status(201).json(db.createTool(parsed.data));
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'A tool with this slug already exists.' });
        return;
      }
      throw err;
    }
  });

  app.put('/api/admin/tools/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid tool ID.' });
      return;
    }
    const parsed = toolInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const updated = db.updateTool(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Tool not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'A tool with this slug already exists.' });
        return;
      }
      throw err;
    }
  });

  app.delete('/api/admin/tools/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid tool ID.' });
      return;
    }
    if (!db.deleteTool(id)) {
      res.status(404).json({ error: 'Tool not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Tool Access Users CRUD (for locking Online Tools section)
  app.get('/api/admin/tool-users', requireAdmin, (_req, res) => {
    res.json(db.listToolAccessUsers());
  });

  app.post('/api/admin/tool-users', requireAdmin, (req, res) => {
    const parsed = toolAccessUserCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const passwordHash = hashPassword(parsed.data.password);
      const created = db.createToolAccessUser({
        username: parsed.data.username,
        passwordHash,
        isActive: parsed.data.isActive,
        notes: parsed.data.notes,
      });
      res.status(201).json(created);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'এই ইউজারনেমটি আগে থেকেই আছে।' });
        return;
      }
      console.error('Create tool access user error:', err);
      res.status(500).json({ error: 'টুল ইউজার তৈরি করা যায়নি।' });
    }
  });

  app.put('/api/admin/tool-users/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'অবৈধ ইউজার আইডি।' });
      return;
    }
    const parsed = toolAccessUserUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const passwordHash =
        parsed.data.password && parsed.data.password.length >= 4
          ? hashPassword(parsed.data.password)
          : undefined;
      const updated = db.updateToolAccessUser(id, {
        username: parsed.data.username,
        passwordHash,
        isActive: parsed.data.isActive,
        notes: parsed.data.notes,
      });
      if (!updated) {
        res.status(404).json({ error: 'ইউজার খুঁজে পাওয়া যায়নি।' });
        return;
      }
      res.json(updated);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'অন্য একটি অ্যাকাউন্টে এই ইউজারনেমটি ব্যবহৃত হচ্ছে।' });
        return;
      }
      console.error('Update tool access user error:', err);
      res.status(500).json({ error: 'ইউজারের তথ্য হালনাগাদ করা যায়নি।' });
    }
  });

  app.delete('/api/admin/tool-users/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'অবৈধ ইউজার আইডি।' });
      return;
    }
    if (!db.deleteToolAccessUser(id)) {
      res.status(404).json({ error: 'ইউজার খুঁজে পাওয়া যায়নি।' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Online Services CRUD (Bangladesh Government Portals Directory)
  app.get('/api/admin/online-services', requireAdmin, (_req, res) => {
    res.json(db.listOnlineServices(true));
  });

  app.post('/api/admin/online-services', requireAdmin, (req, res) => {
    const parsed = onlineServiceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    res.status(201).json(db.createOnlineService(parsed.data));
  });

  app.put('/api/admin/online-services/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'অবৈধ আইডি।' });
      return;
    }
    const parsed = onlineServiceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    const updated = db.updateOnlineService(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'সেবাটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/online-services/:id', requireAdmin, (req, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'অবৈধ আইডি।' });
      return;
    }
    if (!db.deleteOnlineService(id)) {
      res.status(404).json({ error: 'সেবাটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Image Upload (site branding and page images)
  app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
    const parsed = imageUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }

    const base64Clean = parsed.data.dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      res.status(400).json({ error: 'ছবির আকার সর্বোচ্চ ৮ মেগাবাইট হতে পারবে।' });
      return;
    }

    const ext = detectImageExtension(buffer);
    if (!ext) {
      res.status(400).json({ error: 'শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।' });
      return;
    }

    fs.mkdirSync(uploadsDir, { recursive: true });
    const filename = `${parsed.data.target}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const targetPath = path.resolve(uploadsDir, filename);
    if (!targetPath.startsWith(path.resolve(uploadsDir) + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Admin Users & Roles Management
  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    res.json(db.listAdmins());
  });

  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const parsed = adminCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const passwordHash = hashPassword(parsed.data.password);
      const created = db.createAdmin(parsed.data.email, parsed.data.role, passwordHash);
      res.status(201).json(created);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'এই ইমেইলটি দিয়ে আগেই একটি অ্যাডমিন অ্যাকাউন্ট রয়েছে।' });
        return;
      }
      console.error('Create admin user error:', err);
      res.status(500).json({ error: 'অ্যাডমিন অ্যাকাউন্ট তৈরি করা যায়নি।' });
    }
  });

  app.put('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'অবৈধ অ্যাডমিন আইডি।' });
      return;
    }
    const parsed = adminUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error));
      return;
    }
    try {
      const newHash =
        parsed.data.password && parsed.data.password.length >= 8
          ? hashPassword(parsed.data.password)
          : undefined;
      const updated = db.updateAdmin(id, parsed.data.email, parsed.data.role, newHash);
      if (!updated) {
        res.status(404).json({ error: 'অ্যাডমিন অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' });
        return;
      }

      let refreshedSession: { token: string; expiresAt: string; adminEmail: string } | undefined;
      if (req.admin?.sub === `admin:${id}`) {
        const session = tokens.sign(`admin:${updated.id}`, updated.email);
        refreshedSession = {
          token: session.token,
          expiresAt: session.expiresAt,
          adminEmail: updated.email,
        };
      }

      res.json({ user: updated, refreshedSession });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        res.status(409).json({ error: 'অন্য একটি অ্যাকাউন্টে এই ইমেইলটি ব্যবহৃত হচ্ছে।' });
        return;
      }
      console.error('Update admin user error:', err);
      res.status(500).json({ error: 'অ্যাডমিন তথ্য হালনাগাদ করা যায়নি।' });
    }
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = parsePositiveIntId(String(req.params.id || ''));
    if (!id) {
      res.status(400).json({ error: 'অবৈধ অ্যাডমিন আইডি।' });
      return;
    }
    if (req.admin?.sub === `admin:${id}`) {
      res.status(400).json({ error: 'বর্তমানে লগইন থাকা নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না।' });
      return;
    }
    const admins = db.listAdmins();
    if (admins.length <= 1) {
      res.status(400).json({ error: 'সিস্টেমে অন্তত একজন অ্যাডমিন থাকা আবশ্যক।' });
      return;
    }
    if (!db.deleteAdmin(id)) {
      res.status(404).json({ error: 'অ্যাডমিন অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Admin Backups
  app.get('/api/admin/backups', requireAdmin, (_req, res) => {
    res.json(db.listBackups(backupDir));
  });

  app.post('/api/admin/backups', requireAdmin, (_req, res) => {
    try {
      const record = db.createBackupSnapshot(backupDir);
      res.status(201).json(record);
    } catch (err) {
      console.error('Backup snapshot error:', err);
      res.status(500).json({ error: 'Unable to create backup snapshot.' });
    }
  });

  app.get('/api/admin/backups/:filename', requireAdmin, (req, res) => {
    const filename = String(req.params.filename || '');
    if (!isSafeBackupFilename(filename)) {
      res.status(400).json({ error: 'Invalid backup filename.' });
      return;
    }
    const content = db.readBackupFile(backupDir, filename);
    if (content === null) {
      res.status(404).json({ error: 'Backup file not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  });

  // Catch-all for unknown API routes so SPA fallback never hides 404 API calls
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return {
    app,
    db,
    close: () => db.close(),
  };
}
