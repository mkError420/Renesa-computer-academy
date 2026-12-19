/**
 * End-to-end HTTP integration tests exercising the live Express API against
 * an isolated temporary SQLite database and backup directory.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApiApp } from '../src/server/app.ts';

let server: http.Server;
let baseUrl = '';
let tempDir = '';
let closeDb: () => void = () => {};

async function apiRequest(
  routePath: string,
  options: { method?: string; body?: unknown; token?: string } = {}
) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${routePath}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, body: json };
}

describe('HTTP API Integration Tests', () => {
  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'alden-integration-'));
    const dbPath = path.join(tempDir, 'test.db');
    const backupDir = path.join(tempDir, 'backups');
    const uploadsDir = path.join(tempDir, 'uploads');

    const instance = createApiApp({
      dbPath,
      backupDir,
      uploadsDir,
      adminPasscode: '',
      tokenSecret: 'integration-test-secret-key-32-chars',
      disableRateLimiting: true,
    });
    closeDb = instance.close;

    server = await new Promise<http.Server>((resolve) => {
      const s = instance.app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to bind ephemeral port');
    }
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    closeDb();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('serves health check, OpenAPI 3.0 spec, and HTML Swagger docs', async () => {
    const health = await apiRequest('/api/health');
    assert.equal(health.status, 200);
    assert.equal((health.body as { status: string }).status, 'ok');

    const spec = await apiRequest('/api/openapi.json');
    assert.equal(spec.status, 200);
    assert.equal((spec.body as { openapi: string }).openapi, '3.0.3');

    const docsHtml = await apiRequest('/api/docs');
    assert.equal(docsHtml.status, 200);
    assert.ok(String(docsHtml.body).includes('OpenAPI'));
  });

  it('returns seeded public services and filtered training topics', async () => {
    const services = await apiRequest('/api/services');
    assert.equal(services.status, 200);
    assert.ok(Array.isArray(services.body) && services.body.length >= 4);

    const securityTopics = await apiRequest(`/api/topics?category=${encodeURIComponent('নিরাপত্তা')}`);
    assert.equal(securityTopics.status, 200);
    assert.ok(Array.isArray(securityTopics.body) && securityTopics.body.length >= 1);
  });

  it('serves the complete published tools catalog with category and text filters', async () => {
    const tools = await apiRequest('/api/tools');
    assert.equal(tools.status, 200);
    assert.ok(Array.isArray(tools.body) && tools.body.length >= 95);

    const imageTools = await apiRequest(`/api/tools?category=${encodeURIComponent('Image & BG Tools')}`);
    assert.equal(imageTools.status, 200);
    assert.ok(Array.isArray(imageTools.body) && imageTools.body.length > 0);
    assert.ok((imageTools.body as Array<{ category: string }>).every((tool) => tool.category === 'Image & BG Tools'));

    const searched = await apiRequest('/api/tools?q=passport');
    assert.equal(searched.status, 200);
    assert.ok((searched.body as Array<{ title: string; description: string; slug: string }>).every((tool) =>
      `${tool.title} ${tool.description} ${tool.slug}`.toLowerCase().includes('passport')
    ));
  });

  it('verifies valid, expired, revoked, missing, and malformed certificates without leaking PII', async () => {
    const valid = await apiRequest('/api/certificates/verify/CERT-2026-001');
    assert.equal(valid.status, 200);
    const validBody = valid.body as {
      found: boolean;
      isValid: boolean;
      statusLabel: string;
      certificate: Record<string, unknown>;
    };
    assert.equal(validBody.found, true);
    assert.equal(validBody.isValid, true);
    assert.equal(validBody.statusLabel, 'Valid Certificate');
    assert.equal('recipientEmail' in validBody.certificate, false, 'Must omit private email PII');
    assert.equal('notes' in validBody.certificate, false, 'Must omit private admin notes');

    const expired = await apiRequest('/api/certificates/verify/CERT-2023-088');
    assert.equal(expired.status, 200);
    assert.equal((expired.body as { statusLabel: string }).statusLabel, 'Expired Certificate');

    const revoked = await apiRequest('/api/certificates/verify/CERT-2025-019');
    assert.equal(revoked.status, 200);
    assert.equal((revoked.body as { statusLabel: string }).statusLabel, 'Revoked Certificate');

    const missing = await apiRequest('/api/certificates/verify/CERT-9999-404');
    assert.equal(missing.status, 200);
    assert.equal((missing.body as { found: boolean }).found, false);

    const sqli = await apiRequest(
      `/api/certificates/verify/${encodeURIComponent("' OR '1'='1")}`
    );
    assert.equal(sqli.status, 400);
  });

  it('blocks unauthenticated admin requests and enforces one-time admin setup + CRUD + backups', async () => {
    // 1. Unauthenticated requests are rejected with 401
    const unauth = await apiRequest('/api/admin/dashboard');
    assert.equal(unauth.status, 401);

    // 2. Initial auth status reports pre-seeded database_admin (no public registration)
    const statusBefore = await apiRequest('/api/admin/auth/status');
    assert.equal((statusBefore.body as { mode: string }).mode, 'database_admin');

    // 3. Public setup endpoint is locked with 409 Conflict
    const setupAttempt = await apiRequest('/api/admin/auth/setup', {
      method: 'POST',
      body: { email: 'attacker@example.com', password: 'OtherPassword2026!' },
    });
    assert.equal(setupAttempt.status, 409);

    // 4. Wrong credentials fail with 401 and seeded admin credentials succeed
    const badLogin = await apiRequest('/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'admin@renesacomputer.com', password: 'WrongPassword!' },
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await apiRequest('/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'admin@renesacomputer.com', password: 'RenesaAdmin@2026' },
    });
    assert.equal(loginRes.status, 200);
    const token = (loginRes.body as { token: string }).token;
    assert.ok(token.length > 20);
    const unauthTools = await apiRequest('/api/admin/tools');
    assert.equal(unauthTools.status, 401);

    const addedTool = await apiRequest('/api/admin/tools', {
      method: 'POST',
      token,
      body: {
        slug: 'integration-tool',
        title: 'Integration Tool',
        category: 'Testing',
        sectionName: 'Tests',
        description: 'Tool added by API integration test.',
        icon: 'wrench',
        accentColor: '#4f46e5',
        badge: '',
        toolType: 'builtin',
        externalUrl: '',
        sortOrder: 999,
        isFeatured: false,
        isPublished: true,
      },
    });
    assert.equal(addedTool.status, 201);
    const addedToolId = (addedTool.body as { id: number }).id;
    const visibleTool = await apiRequest('/api/tools?category=Testing');
    assert.equal(visibleTool.status, 200);
    assert.equal((visibleTool.body as Array<{ id: number }>)[0]?.id, addedToolId);

    const invalidExternal = await apiRequest('/api/admin/tools', {
      method: 'POST',
      token,
      body: {
        slug: 'missing-external-url',
        title: 'Missing URL',
        category: 'Testing',
        toolType: 'external',
      },
    });
    assert.equal(invalidExternal.status, 400);

    const unpublishedTool = await apiRequest(`/api/admin/tools/${addedToolId}`, {
      method: 'PUT',
      token,
      body: {
        slug: 'integration-tool',
        title: 'Integration Tool',
        category: 'Testing',
        sectionName: 'Tests',
        description: 'Tool added by API integration test.',
        icon: 'wrench',
        accentColor: '#4f46e5',
        badge: '',
        toolType: 'builtin',
        externalUrl: '',
        sortOrder: 999,
        isFeatured: false,
        isPublished: false,
      },
    });
    assert.equal(unpublishedTool.status, 200);
    assert.equal((unpublishedTool.body as { isPublished: boolean }).isPublished, false);
    const hiddenTools = await apiRequest('/api/tools?category=Testing');
    assert.deepEqual(hiddenTools.body, []);

    const removedTool = await apiRequest(`/api/admin/tools/${addedToolId}`, { method: 'DELETE', token });
    assert.equal(removedTool.status, 200);

    const maxSizeImage = Buffer.alloc(8 * 1024 * 1024);
    maxSizeImage.set([0xff, 0xd8, 0xff]);
    const maxSizeUpload = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'service',
        mimeType: 'image/jpeg',
        dataBase64: maxSizeImage.toString('base64'),
      },
    });
    assert.equal(maxSizeUpload.status, 201);

    const oversizedImage = Buffer.alloc(8 * 1024 * 1024 + 1);
    oversizedImage.set([0xff, 0xd8, 0xff]);
    const oversizedUpload = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'service',
        mimeType: 'image/jpeg',
        dataBase64: oversizedImage.toString('base64'),
      },
    });
    assert.equal(oversizedUpload.status, 400);
    assert.equal(
      (oversizedUpload.body as { error: string }).error,
      'ছবির আকার সর্বোচ্চ ৮ মেগাবাইট হতে পারবে।'
    );

    // 5. Issue a new certificate and verify it publicly immediately
    const createdCert = await apiRequest('/api/admin/certificates', {
      method: 'POST',
      token,
      body: {
        certificateCode: 'CERT-2026-777',
        recipientName: 'Ada Lovelace',
        recipientEmail: 'ada@analytical.example',
        topicId: null,
        programTitle: 'Applied Analytical Computing',
        issueDate: '2026-10-01',
        expiryDate: '2030-10-01',
        status: 'valid',
        instructorName: 'Dr. Arthur Alden',
        issuingAuthority: 'Renesh Computer',
        notes: 'Integration test certificate',
      },
    });
    assert.equal(createdCert.status, 201);
    const certId = (createdCert.body as { id: number }).id;

    const verifyNew = await apiRequest('/api/certificates/verify/CERT-2026-777');
    assert.equal(verifyNew.status, 200);
    assert.equal((verifyNew.body as { isValid: boolean }).isValid, true);

    // 6. Revoke certificate and confirm public check reflects revocation
    const updateCert = await apiRequest(`/api/admin/certificates/${certId}`, {
      method: 'PUT',
      token,
      body: {
        certificateCode: 'CERT-2026-777',
        recipientName: 'Ada Lovelace',
        recipientEmail: 'ada@analytical.example',
        topicId: null,
        programTitle: 'Applied Analytical Computing',
        issueDate: '2026-10-01',
        expiryDate: '2030-10-01',
        status: 'revoked',
        instructorName: 'Dr. Arthur Alden',
        issuingAuthority: 'Renesh Computer',
        notes: 'Revoked during test',
      },
    });
    assert.equal(updateCert.status, 200);

    const verifyRevoked = await apiRequest('/api/certificates/verify/CERT-2026-777');
    assert.equal((verifyRevoked.body as { isValid: boolean }).isValid, false);
    assert.equal((verifyRevoked.body as { statusLabel: string }).statusLabel, 'Revoked Certificate');

    // 7. Upload a service cover image, create/update a service, create & download a backup snapshot
    const uploadSvcCover = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'service',
        mimeType: 'image/png',
        dataBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      },
    });
    assert.equal(uploadSvcCover.status, 201);
    const svcCoverUrl = (uploadSvcCover.body as { url: string }).url;
    assert.ok(svcCoverUrl.startsWith('/uploads/service-'));

    const newSvc = await apiRequest('/api/admin/services', {
      method: 'POST',
      token,
      body: {
        title: 'API Reliability Assessment',
        category: 'Architecture',
        engagementModel: 'Fixed-Scope Audit',
        typicalDuration: '2 Weeks',
        summary: 'Targeted review of REST API stability, timeouts, and observability.',
        deliverables: ['Reliability audit report'],
        coverImageUrl: svcCoverUrl,
        sortOrder: 10,
        isPublished: true,
      },
    });
    assert.equal(newSvc.status, 201);
    const createdSvc = newSvc.body as { id: number; coverImageUrl: string };
    assert.equal(createdSvc.coverImageUrl, svcCoverUrl);

    const publicServicesAfter = await apiRequest('/api/services');
    assert.equal(publicServicesAfter.status, 200);
    const foundSvc = (publicServicesAfter.body as Array<{ id: number; coverImageUrl: string }>).find(
      (s) => s.id === createdSvc.id
    );
    assert.equal(foundSvc?.coverImageUrl, svcCoverUrl);

    const uploadTopicCover = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'topic',
        mimeType: 'image/png',
        dataBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      },
    });
    assert.equal(uploadTopicCover.status, 201);
    const topicCoverUrl = (uploadTopicCover.body as { url: string }).url;
    assert.ok(topicCoverUrl.startsWith('/uploads/topic-'));

    const newTopic = await apiRequest('/api/admin/topics', {
      method: 'POST',
      token,
      body: {
        courseCode: 'TRN-909',
        title: 'Production Systems Engineering',
        category: 'Architecture',
        level: 'Intermediate',
        duration: '2 Days',
        format: 'Live Lab',
        audience: 'Engineers',
        summary: 'Hands-on systems reliability and observability workshop.',
        syllabus: ['Module 1: Telemetry & SLOs'],
        coverImageUrl: topicCoverUrl,
        isPublished: true,
      },
    });
    assert.equal(newTopic.status, 201);
    const createdTopic = newTopic.body as { id: number; coverImageUrl: string };
    assert.equal(createdTopic.coverImageUrl, topicCoverUrl);

    const publicTopicsAfter = await apiRequest('/api/topics');
    assert.equal(publicTopicsAfter.status, 200);
    const foundTopic = (publicTopicsAfter.body as Array<{ id: number; coverImageUrl: string }>).find(
      (t) => t.id === createdTopic.id
    );
    assert.equal(foundTopic?.coverImageUrl, topicCoverUrl);

    const backupRes = await apiRequest('/api/admin/backups', { method: 'POST', token });
    assert.equal(backupRes.status, 201);
    const backupFilename = (backupRes.body as { filename: string }).filename;

    const downloadRes = await apiRequest(`/api/admin/backups/${backupFilename}`, { token });
    assert.equal(downloadRes.status, 200);
    assert.equal((downloadRes.body as { schemaVersion: string }).schemaVersion, '1.0');

    // Path traversal attempt must fail with 400
    const traversal = await apiRequest('/api/admin/backups/..%2Fpackage.json', { token });
    assert.equal(traversal.status, 400);

    // 8. Admin role creation, email/password updates, and deletion safeguards
    const adminsList = await apiRequest('/api/admin/users', { token });
    assert.equal(adminsList.status, 200);
    const initialAdmins = adminsList.body as Array<{ id: number; email: string; role: string }>;
    assert.equal(initialAdmins.length, 1);
    assert.equal(initialAdmins[0].role, 'Super Admin');

    // Cannot delete self
    const selfDelete = await apiRequest(`/api/admin/users/${initialAdmins[0].id}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(selfDelete.status, 400);

    // Create a second admin with Editor role
    const createAdminRes = await apiRequest('/api/admin/users', {
      method: 'POST',
      token,
      body: {
        email: 'editor@renesacomputer.com',
        role: 'Editor',
        password: 'EditorPassword2026!',
      },
    });
    assert.equal(createAdminRes.status, 201);
    const editorId = (createAdminRes.body as { id: number }).id;

    // Duplicate email rejected with 409
    const dupAdminRes = await apiRequest('/api/admin/users', {
      method: 'POST',
      token,
      body: {
        email: 'editor@renesacomputer.com',
        role: 'Admin',
        password: 'AnotherPassword2026!',
      },
    });
    assert.equal(dupAdminRes.status, 409);

    // Log in with newly created admin
    const editorLogin = await apiRequest('/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'editor@renesacomputer.com', password: 'EditorPassword2026!' },
    });
    assert.equal(editorLogin.status, 200);

    // Update new admin email, role, and password
    const updateAdminRes = await apiRequest(`/api/admin/users/${editorId}`, {
      method: 'PUT',
      token,
      body: {
        email: 'moderator@renesacomputer.com',
        role: 'Moderator',
        password: 'NewModeratorPass2026!',
      },
    });
    assert.equal(updateAdminRes.status, 200);
    assert.equal(
      (updateAdminRes.body as { user: { email: string; role: string } }).user.email,
      'moderator@renesacomputer.com'
    );
    assert.equal(
      (updateAdminRes.body as { user: { email: string; role: string } }).user.role,
      'Moderator'
    );

    // Log in with updated email & password
    const modLogin = await apiRequest('/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'moderator@renesacomputer.com', password: 'NewModeratorPass2026!' },
    });
    assert.equal(modLogin.status, 200);

    // Delete secondary admin
    const deleteAdminRes = await apiRequest(`/api/admin/users/${editorId}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(deleteAdminRes.status, 200);

    // 9. Upload dynamic page image and update WhatsApp + image settings
    // 1x1 valid PNG bytes
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const uploadRes = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'services',
        mimeType: 'image/png',
        dataBase64: `data:image/png;base64,${tinyPngBase64}`,
      },
    });
    assert.equal(uploadRes.status, 201);
    const uploadedUrl = (uploadRes.body as { url: string }).url;
    assert.ok(uploadedUrl.startsWith('/uploads/services-'));

    const logoUploadRes = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'logo',
        mimeType: 'image/png',
        dataBase64: `data:image/png;base64,${tinyPngBase64}`,
      },
    });
    assert.equal(logoUploadRes.status, 201);
    const logoImageUrl = (logoUploadRes.body as { url: string }).url;
    assert.ok(logoImageUrl.startsWith('/uploads/logo-'));

    // Reject non-image payload disguised as PNG
    const badUpload = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'training',
        mimeType: 'image/png',
        dataBase64: Buffer.from('<?php echo 1; ?>').toString('base64'),
      },
    });
    assert.equal(badUpload.status, 400);

    // Save dynamic WhatsApp number & page images in site settings
    const currentSettings = (await apiRequest('/api/admin/settings', { token })).body as Record<string, string>;
    const updateSettingsRes = await apiRequest('/api/admin/settings', {
      method: 'PUT',
      token,
      body: {
        practiceName: currentSettings.practiceName,
        tagline: currentSettings.tagline,
        heroHeading: currentSettings.heroHeading,
        heroSummary: currentSettings.heroSummary,
        contactEmail: currentSettings.contactEmail,
        whatsappNumber: '+880 1811-223344',
        officeLocation: currentSettings.officeLocation,
        officeHours: currentSettings.officeHours,
        issuingAuthority: currentSettings.issuingAuthority,
        logoImageUrl,
        servicesImageUrl: uploadedUrl,
        trainingImageUrl: 'https://example.com/training-banner.jpg',
      },
    });
    assert.equal(updateSettingsRes.status, 200);

    const overviewAfter = await apiRequest('/api/public/overview');
    const updatedSettings = (overviewAfter.body as { settings: Record<string, string> }).settings;
    assert.equal(updatedSettings.whatsappNumber, '+880 1811-223344');
    assert.equal(updatedSettings.logoImageUrl, logoImageUrl);
    assert.equal(updatedSettings.servicesImageUrl, uploadedUrl);
    assert.equal(updatedSettings.trainingImageUrl, 'https://example.com/training-banner.jpg');

    const updateAboutRes = await apiRequest('/api/admin/about', {
      method: 'PUT',
      token,
      body: {
        aboutHeading: 'আমাদের কথা — হালনাগাদ',
        aboutContent: 'রেনেশ কম্পিউটার সম্পর্কে হালনাগাদ পরিচিতি।\n\nদ্বিতীয় অনুচ্ছেদটি অ্যাডমিন ড্যাশবোর্ড থেকে সংরক্ষিত হয়েছে।',
        aboutImageUrl: uploadedUrl,
      },
    });
    assert.equal(updateAboutRes.status, 200);

    const aboutImageUpload = await apiRequest('/api/admin/upload-image', {
      method: 'POST',
      token,
      body: {
        target: 'about',
        mimeType: 'image/png',
        dataBase64: tinyPngBase64,
      },
    });
    assert.equal(aboutImageUpload.status, 201);
    const aboutPhotoUrl = (aboutImageUpload.body as { url: string }).url;
    assert.ok(aboutPhotoUrl.startsWith('/uploads/about-'));

    const createTeamMemberRes = await apiRequest('/api/admin/about/team', {
      method: 'POST',
      token,
      body: {
        name: 'পরীক্ষা সদস্য',
        role: 'Founder',
        bio: 'প্রতিষ্ঠাতা হিসেবে দায়িত্ব পালন করেন।',
        imageUrl: aboutPhotoUrl,
        sortOrder: 1,
        isPublished: true,
      },
    });
    assert.equal(createTeamMemberRes.status, 201);
    const createdTeamMember = createTeamMemberRes.body as { id: number; name: string };

    const aboutBackupRes = await apiRequest('/api/admin/backups', { method: 'POST', token });
    assert.equal(aboutBackupRes.status, 201);
    const aboutBackup = await apiRequest(
      `/api/admin/backups/${(aboutBackupRes.body as { filename: string }).filename}`,
      { token }
    );
    assert.equal(
      (aboutBackup.body as { data: { aboutTeamMembers: Array<{ id: number }> } }).data.aboutTeamMembers[0].id,
      createdTeamMember.id
    );

    let publicAbout = await apiRequest('/api/public/about');
    let publicAboutData = publicAbout.body as {
      aboutHeading: string;
      aboutContent: string;
      aboutImageUrl: string;
      teamMembers: Array<{ id: number; name: string; role: string }>;
    };
    assert.equal(publicAboutData.aboutHeading, 'আমাদের কথা — হালনাগাদ');
    assert.equal(publicAboutData.aboutImageUrl, uploadedUrl);
    assert.equal(publicAboutData.teamMembers.length, 1);
    assert.equal(publicAboutData.teamMembers[0].name, createdTeamMember.name);

    const updateTeamMemberRes = await apiRequest(`/api/admin/about/team/${createdTeamMember.id}`, {
      method: 'PUT',
      token,
      body: {
        name: 'পরীক্ষা সদস্য',
        role: 'Founder & Director',
        bio: 'আপডেট করা পরিচিতি।',
        imageUrl: aboutPhotoUrl,
        sortOrder: 2,
        isPublished: false,
      },
    });
    assert.equal(updateTeamMemberRes.status, 200);
    publicAbout = await apiRequest('/api/public/about');
    publicAboutData = publicAbout.body as typeof publicAboutData;
    assert.equal(publicAboutData.teamMembers.length, 0);

    const adminTeamRes = await apiRequest('/api/admin/about/team', { token });
    assert.equal((adminTeamRes.body as Array<{ isPublished: boolean }>)[0].isPublished, false);

    const deleteTeamMemberRes = await apiRequest(`/api/admin/about/team/${createdTeamMember.id}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(deleteTeamMemberRes.status, 200);

    publicAbout = await apiRequest('/api/public/about');
    publicAboutData = publicAbout.body as typeof publicAboutData;
    assert.equal(publicAboutData.teamMembers.length, 0);
    assert.equal(
      publicAboutData.aboutContent,
      'রেনেশ কম্পিউটার সম্পর্কে হালনাগাদ পরিচিতি।\n\nদ্বিতীয় অনুচ্ছেদটি অ্যাডমিন ড্যাশবোর্ড থেকে সংরক্ষিত হয়েছে।'
    );

    // 9b. Tool access users CRUD & separate authentication lock
    const initialToolAuth = await apiRequest('/api/tools/auth/status');
    assert.equal(initialToolAuth.status, 200);
    assert.deepEqual(initialToolAuth.body, { authenticated: false, username: null });

    const createToolUserRes = await apiRequest('/api/admin/tool-users', {
      method: 'POST',
      token,
      body: {
        username: 'staff01',
        password: 'tool-password-1',
        isActive: true,
        notes: 'Front desk operator',
      },
    });
    assert.equal(createToolUserRes.status, 201);
    const toolUserId = (createToolUserRes.body as { id: number }).id;

    // Duplicate username should be rejected with 409
    const dupToolUserRes = await apiRequest('/api/admin/tool-users', {
      method: 'POST',
      token,
      body: {
        username: 'staff01',
        password: 'other-password',
        isActive: true,
        notes: '',
      },
    });
    assert.equal(dupToolUserRes.status, 409);

    // Wrong password rejected
    const badToolLogin = await apiRequest('/api/tools/auth/login', {
      method: 'POST',
      body: { username: 'staff01', password: 'wrong' },
    });
    assert.equal(badToolLogin.status, 401);

    // Valid login succeeds
    const goodToolLogin = await apiRequest('/api/tools/auth/login', {
      method: 'POST',
      body: { username: 'staff01', password: 'tool-password-1' },
    });
    assert.equal(goodToolLogin.status, 200);
    const toolToken = (goodToolLogin.body as { token: string }).token;
    assert.equal((goodToolLogin.body as { username: string }).username, 'staff01');

    // Status reflects authenticated tool user
    const activeToolAuth = await apiRequest('/api/tools/auth/status', { token: toolToken });
    assert.equal(activeToolAuth.status, 200);
    assert.deepEqual(activeToolAuth.body, { authenticated: true, username: 'staff01' });

    // Tool user token must NOT grant access to admin endpoints
    const toolAsAdmin = await apiRequest('/api/admin/dashboard', { token: toolToken });
    assert.equal(toolAsAdmin.status, 401);

    // Disabling user immediately invalidates session and blocks login
    const disableRes = await apiRequest(`/api/admin/tool-users/${toolUserId}`, {
      method: 'PUT',
      token,
      body: {
        username: 'staff01',
        isActive: false,
        notes: 'Suspended',
      },
    });
    assert.equal(disableRes.status, 200);

    const disabledStatus = await apiRequest('/api/tools/auth/status', { token: toolToken });
    assert.deepEqual(disabledStatus.body, { authenticated: false, username: null });

    const disabledLogin = await apiRequest('/api/tools/auth/login', {
      method: 'POST',
      body: { username: 'staff01', password: 'tool-password-1' },
    });
    assert.equal(disabledLogin.status, 403);

    // Re-enable with new password, login, logout, and delete
    const resetRes = await apiRequest(`/api/admin/tool-users/${toolUserId}`, {
      method: 'PUT',
      token,
      body: {
        username: 'staff01',
        password: 'tool-password-2',
        isActive: true,
        notes: 'Reactivated',
      },
    });
    assert.equal(resetRes.status, 200);

    const newToolLogin = await apiRequest('/api/tools/auth/login', {
      method: 'POST',
      body: { username: 'staff01', password: 'tool-password-2' },
    });
    assert.equal(newToolLogin.status, 200);
    const newToolToken = (newToolLogin.body as { token: string }).token;

    const toolLogout = await apiRequest('/api/tools/auth/logout', { method: 'POST', token: newToolToken });
    assert.equal(toolLogout.status, 200);

    const afterToolLogout = await apiRequest('/api/tools/auth/status', { token: newToolToken });
    assert.deepEqual(afterToolLogout.body, { authenticated: false, username: null });

    const deleteToolUserRes = await apiRequest(`/api/admin/tool-users/${toolUserId}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(deleteToolUserRes.status, 200);

    // 10. Logout revokes Bearer token
    const logoutRes = await apiRequest('/api/admin/auth/logout', { method: 'POST', token });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await apiRequest('/api/admin/dashboard', { token });
    assert.equal(afterLogout.status, 401);
  });
});
