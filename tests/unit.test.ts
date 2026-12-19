/**
 * Independent unit tests for validation, security primitives, certificate status
 * resolution, and SQL indexing invariants.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDatabase, resolveEffectiveCertificateStatus } from '../src/server/database.ts';
import {
  createTokenManager,
  hashPassword,
  verifyEnvPasscode,
  verifyPassword,
} from '../src/server/security.ts';
import {
  adminCreateSchema,
  adminUpdateSchema,
  certificateInputSchema,
  isSafeBackupFilename,
  isValidCertificateCodeFormat,
  normalizeCertificateCode,
  parsePositiveIntId,
  serviceInputSchema,
  toolInputSchema,
  topicInputSchema,
} from '../src/server/validation.ts';

describe('Validation & Input Sanitization Unit Tests', () => {
  it('normalizes and validates certificate codes while rejecting SQL injection payloads', () => {
    assert.equal(normalizeCertificateCode('  cert-2026-001 '), 'CERT-2026-001');
    assert.equal(isValidCertificateCodeFormat('CERT-2026-001'), true);
    assert.equal(isValidCertificateCodeFormat("CERT-1' OR '1'='1"), false);
    assert.equal(isValidCertificateCodeFormat('CERT; DROP TABLE certificates;--'), false);
    assert.equal(isValidCertificateCodeFormat('../etc/passwd'), false);
  });

  it('parses strictly positive integer IDs and rejects malformed values', () => {
    assert.equal(parsePositiveIntId('42'), 42);
    assert.equal(parsePositiveIntId('0'), null);
    assert.equal(parsePositiveIntId('-5'), null);
    assert.equal(parsePositiveIntId('1; DROP TABLE services'), null);
    assert.equal(parsePositiveIntId('3.14'), null);
  });

  it('enforces strict timestamp filename pattern for backup downloads (path traversal protection)', () => {
    assert.equal(isSafeBackupFilename('backup-2026-12-02T20-30-00-123Z.json'), true);
    assert.equal(isSafeBackupFilename('../package.json'), false);
    assert.equal(isSafeBackupFilename('backup-2026-12-02T20-30-00-123Z.json/../../.env'), false);
    assert.equal(isSafeBackupFilename('arbitrary.json'), false);
  });

  it('validates service, topic, and certificate payloads via Zod', () => {
    const svc = serviceInputSchema.safeParse({
      title: 'Architecture Review',
      category: 'Systems',
      engagementModel: 'Audit',
      typicalDuration: '2 Weeks',
      summary: 'Detailed architecture assessment for mission-critical APIs.',
      deliverables: ['Architecture memo'],
    });
    assert.equal(svc.success, true);

    const badTopic = topicInputSchema.safeParse({
      courseCode: 'INVALID CODE WITH SPACES',
      title: 'Test',
      category: 'Security',
      level: 'Advanced',
      duration: '2 Days',
      format: 'Seminar',
      audience: 'Engineers',
      summary: 'A sufficiently detailed training topic description.',
      syllabus: ['Module 1'],
    });
    assert.equal(badTopic.success, false);

    const badCert = certificateInputSchema.safeParse({
      certificateCode: 'CERT-2026-999',
      recipientName: 'Jane Doe',
      recipientEmail: 'not-an-email',
      programTitle: 'Security Seminar',
      issueDate: '2026-01-10',
      instructorName: 'Dr. Alden',
      issuingAuthority: 'Renesh Computer',
    });
    assert.equal(badCert.success, false);

    const goodAdmin = adminCreateSchema.safeParse({
      email: 'editor@renesacomputer.com',
      role: 'Editor',
      password: 'StrongPassword2026!',
    });
    assert.equal(goodAdmin.success, true);

    const badAdminRole = adminCreateSchema.safeParse({
      email: 'editor@renesacomputer.com',
      role: 'InvalidRole',
      password: 'StrongPassword2026!',
    });
    assert.equal(badAdminRole.success, false);

    const updateWithoutPass = adminUpdateSchema.safeParse({
      email: 'updated@renesacomputer.com',
      role: 'Moderator',
      password: '',
    });
    assert.equal(updateWithoutPass.success, true);

    const updateShortPass = adminUpdateSchema.safeParse({
      email: 'updated@renesacomputer.com',
      role: 'Moderator',
      password: '123',
    });
    assert.equal(updateShortPass.success, false);
  });

  it('requires safe external URLs for externally hosted tools', () => {
    const externalWithoutUrl = toolInputSchema.safeParse({
      slug: 'external-tool',
      title: 'External Tool',
      category: 'Utilities',
      toolType: 'external',
    });
    assert.equal(externalWithoutUrl.success, false);

    const externalWithUrl = toolInputSchema.safeParse({
      slug: 'external-tool',
      title: 'External Tool',
      category: 'Utilities',
      toolType: 'external',
      externalUrl: 'https://example.com/tool',
    });
    assert.equal(externalWithUrl.success, true);
  });
});

describe('Security Primitives Unit Tests', () => {
  it('hashes passwords with unique salts and verifies in constant time', () => {
    const hashA = hashPassword('CorrectHorseBattery99!');
    const hashB = hashPassword('CorrectHorseBattery99!');
    assert.notEqual(hashA, hashB, 'Identical passwords must produce distinct salted hashes');
    assert.equal(verifyPassword('CorrectHorseBattery99!', hashA), true);
    assert.equal(verifyPassword('WrongPassword', hashA), false);
    assert.equal(verifyPassword('CorrectHorseBattery99!', 'malformed-hash'), false);
  });

  it('verifies environment passcodes using timing-safe hash equality', () => {
    assert.equal(verifyEnvPasscode('secret-pass-123', 'secret-pass-123'), true);
    assert.equal(verifyEnvPasscode('secret-pass-124', 'secret-pass-123'), false);
  });

  it('signs, verifies, rejects tampered tokens, and supports logout revocation', () => {
    const mgr = createTokenManager('unit-test-signing-key-at-least-32-chars');
    const { token } = mgr.sign('admin:1', 'admin@renesacomputer.example');

    const claims = mgr.verify(token);
    assert.ok(claims);
    assert.equal(claims.email, 'admin@renesacomputer.example');

    // Tampered token must fail verification
    const tampered = `${token.slice(0, -2)}xx`;
    assert.equal(mgr.verify(tampered), null);

    // Revoked token must fail verification
    mgr.revoke(token);
    assert.equal(mgr.verify(token), null);
  });
});

describe('Certificate Effective Status & SQL Index Unit Tests', () => {
  it('evaluates valid, expired-by-date, and revoked certificate states accurately', () => {
    assert.equal(resolveEffectiveCertificateStatus('valid', '2030-01-01', '2026-12-02'), 'valid');
    assert.equal(resolveEffectiveCertificateStatus('valid', null, '2026-12-02'), 'valid');
    assert.equal(resolveEffectiveCertificateStatus('valid', '2025-01-01', '2026-12-02'), 'expired');
    assert.equal(resolveEffectiveCertificateStatus('revoked', '2030-01-01', '2026-12-02'), 'revoked');
  });

  it('provisions all required relational SQL indexes on initialization', () => {
    const db = createDatabase(':memory:');
    try {
      const indexes = db.listIndexes();
      assert.ok(indexes.includes('idx_certificates_code'));
      assert.ok(indexes.includes('idx_certificates_status'));
      assert.ok(indexes.includes('idx_certificates_topic_id'));
      assert.ok(indexes.includes('idx_services_published_order'));
      assert.ok(indexes.includes('idx_topics_published_cat_level'));
      assert.ok(indexes.includes('idx_verification_logs_code_time'));
    } finally {
      db.close();
    }
  });
});
